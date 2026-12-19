import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { clockHourToTimeIndex } from './calendar.js';
import { computeZiweiChart, type GenderInput, type ZiweiThreeLayerChart } from './engine.js';
import { MCP_TOOLS, type McpToolDefinition } from './mcp.js';
import { lookupYangzhaiHexagram, type YangzhaiLookupResult } from './yangzhai.js';

export const DSH_PLUGIN_NAME = 'tianji-ziwei' as const;
export const DSH_SKILL_NAME = 'tianji-ziwei' as const;

/**
 * Cordis / DeepSeek Harness plugin metadata.
 * Loaded automatically when installed via:
 *   dsh plugin --profile web add "github:xuejinwei97/tianji-ziwei-skill"
 */
export const name = DSH_PLUGIN_NAME;
export const inject = ['tools'] as const;

export interface DshPluginConfig {
  /** Render compact single-line JSON text to minimize token usage (default: true). */
  compactOutput?: boolean;
  /** Register the bundled SKILL.md into DSH's runtime skill registry when available (default: true). */
  registerSkill?: boolean;
  /** Optional default target years used when a ziwei_chart call omits `years`. */
  defaultYears?: readonly number[];
}

export interface DshToolTextPart {
  type: 'text';
  text: string;
}

export interface DshToolOutput<TValue = unknown> {
  schema: Record<string, unknown>;
  render: (args: Record<string, unknown>, value: TValue) => DshToolTextPart[];
}

export interface DshToolExecutionContext {
  signal?: AbortSignal;
}

export interface DshToolErrorResult {
  error: string;
}

export interface DshToolDefinition<TValue = unknown> {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  timeoutMs: number;
  isConcurrencySafe: () => boolean;
  output: DshToolOutput<TValue>;
  execute: (
    args: Record<string, unknown> | undefined,
    exec?: DshToolExecutionContext,
  ) => Promise<TValue>;
}

export type DshDisposer = () => void;

export interface DshToolsService {
  register: (tool: DshToolDefinition<unknown>) => DshDisposer | void;
}

export interface DshSkillRegistration {
  name: string;
  description: string;
  source: 'bundled';
  content: string;
  path: string;
  resourceBase: {
    kind: 'directory';
    path: string;
  };
}

export interface DshSkillsService {
  register: (skill: DshSkillRegistration) => DshDisposer | void;
}

export interface DshContext {
  tools: DshToolsService;
  skills?: DshSkillsService;
  effect?: (callback: () => DshDisposer | void) => DshDisposer | void;
  inject?: (deps: readonly string[], callback: (scope: DshContext) => void) => DshDisposer | void;
}

export interface DshPluginHandle {
  readonly name: typeof DSH_PLUGIN_NAME;
  readonly tools: readonly [
    DshToolDefinition<ZiweiThreeLayerChart | DshToolErrorResult>,
    DshToolDefinition<YangzhaiLookupResult | DshToolErrorResult>,
  ];
  readonly skillRegistered: boolean;
  readonly dispose: () => void;
}

const SKILL_FILE_URL = new URL('../SKILL.md', import.meta.url);
const SKILL_DIR_URL = new URL('../', import.meta.url);

function requireMcpTool(index: number): McpToolDefinition {
  const tool = MCP_TOOLS[index];
  if (!tool) {
    throw new Error(`Internal error: MCP_TOOLS[${index}] definition is missing.`);
  }
  return tool;
}

const ZIWEI_MCP_DEF = requireMcpTool(0);
const YANGZHAI_MCP_DEF = requireMcpTool(1);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeDefaultYears(raw: unknown): number[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const years: number[] = [];
  for (const entry of raw) {
    const num = typeof entry === 'number' ? entry : Number(entry);
    if (Number.isInteger(num) && num >= 1900 && num <= 2100) {
      years.push(num);
    }
  }
  return years.length > 0 ? years : undefined;
}

function parseYearsInput(raw: unknown): number[] | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'number') {
    if (!Number.isInteger(raw)) {
      throw new Error(`Invalid year value "${raw}". Expected an integer year.`);
    }
    return [raw];
  }
  if (typeof raw === 'string') {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (parts.length === 0) return undefined;
    return parts.map((part) => {
      if (!/^\d{4}$/.test(part)) {
        throw new Error(`Invalid year value "${part}". Expected 4-digit year.`);
      }
      return Number.parseInt(part, 10);
    });
  }
  if (Array.isArray(raw)) {
    const parsed: number[] = [];
    for (const item of raw) {
      if (typeof item === 'number' && Number.isInteger(item)) {
        parsed.push(item);
      } else if (typeof item === 'string' && /^\d{4}$/.test(item.trim())) {
        parsed.push(Number.parseInt(item.trim(), 10));
      } else {
        throw new Error(`Invalid year element "${String(item)}". Expected 4-digit integer year.`);
      }
    }
    return parsed.length > 0 ? parsed : undefined;
  }
  throw new Error('Invalid "years" argument. Expected an array of 4-digit integer years.');
}

function renderToolValue(value: unknown, compactOutput: boolean): DshToolTextPart[] {
  if (isRecord(value) && typeof value['error'] === 'string') {
    return [{ type: 'text', text: `Error: ${value['error']}` }];
  }
  return [
    {
      type: 'text',
      text: compactOutput ? JSON.stringify(value) : JSON.stringify(value, null, 2),
    },
  ];
}

/**
 * Split SKILL.md into `{ description, body }` with YAML frontmatter removed,
 * matching DSH's runtime `ctx.skills.register()` contract.
 */
export function parseSkillMarkdown(raw: string): { description: string; body: string } {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match || match[1] === undefined) {
    throw new Error('SKILL.md is missing a YAML frontmatter block.');
  }
  const descMatch = match[1].match(/^description:\s*(.+)$/m);
  const rawDescription = descMatch?.[1]?.trim();
  if (!rawDescription) {
    throw new Error('SKILL.md frontmatter is missing a description field.');
  }
  const description = rawDescription.replace(/^['"]|['"]$/g, '').trim();
  const body = normalized.slice(match[0].length).trim();
  if (body.length === 0) {
    throw new Error('SKILL.md body is empty.');
  }
  return { description, body };
}

/**
 * Create the 2 deterministic DSH tool definitions (`ziwei_chart` and `yangzhai_hexagram`).
 * Pure factory function with zero side effects or external network calls.
 */
export function createDshTools(
  config?: DshPluginConfig,
): readonly [
  DshToolDefinition<ZiweiThreeLayerChart | DshToolErrorResult>,
  DshToolDefinition<YangzhaiLookupResult | DshToolErrorResult>,
] {
  const compactOutput = config?.compactOutput !== false;
  const defaultYears = normalizeDefaultYears(config?.defaultYears);

  const ziweiChartTool: DshToolDefinition<ZiweiThreeLayerChart | DshToolErrorResult> = {
    name: ZIWEI_MCP_DEF.name,
    description: ZIWEI_MCP_DEF.description,
    parameters: ZIWEI_MCP_DEF.inputSchema,
    timeoutMs: 10_000,
    isConcurrencySafe: () => true,
    output: {
      schema: {
        type: 'object',
        additionalProperties: true,
        properties: {
          meta: { type: 'object' },
          input: { type: 'object' },
          natal: { type: 'object' },
          horoscopes: { type: 'array', items: { type: 'object' } },
          error: { type: 'string' },
        },
      },
      render: (_args, value) => renderToolValue(value, compactOutput),
    },
    async execute(args, exec) {
      if (exec?.signal?.aborted) {
        return { error: 'cancelled' };
      }
      try {
        const input = isRecord(args) ? args : {};
        const date = input['date'];
        if (typeof date !== 'string' || date.trim().length === 0) {
          return { error: 'Missing required string argument: "date" (YYYY-MM-DD).' };
        }

        const gender = input['gender'];
        if (typeof gender !== 'string' || gender.trim().length === 0) {
          return { error: 'Missing required string argument: "gender" (male/female or 男/女).' };
        }

        const rawHour = input['hour'];
        const rawClockHour = input['clockHour'];
        let timeIndex: number | string;
        if (rawHour !== undefined && rawHour !== null) {
          if (typeof rawHour !== 'number' && typeof rawHour !== 'string') {
            return {
              error: 'Invalid "hour" argument. Expected integer 0-12 or Chinese shichen string.',
            };
          }
          timeIndex = rawHour;
        } else if (rawClockHour !== undefined && rawClockHour !== null) {
          if (typeof rawClockHour !== 'number' || !Number.isInteger(rawClockHour)) {
            return { error: 'Invalid "clockHour" argument. Expected integer 0-23.' };
          }
          timeIndex = clockHourToTimeIndex(rawClockHour);
        } else {
          return {
            error:
              'Missing required argument: provide either "hour" (0-12/shichen) or "clockHour" (0-23).',
          };
        }

        const rawCalendar = input['calendar'];
        let calendarType: 'solar' | 'lunar' = 'solar';
        if (rawCalendar !== undefined && rawCalendar !== null) {
          if (rawCalendar !== 'solar' && rawCalendar !== 'lunar') {
            return {
              error: `Invalid "calendar" value "${String(rawCalendar)}". Expected "solar" or "lunar".`,
            };
          }
          calendarType = rawCalendar;
        }

        const rawIsLeapMonth = input['isLeapMonth'];
        if (rawIsLeapMonth !== undefined && typeof rawIsLeapMonth !== 'boolean') {
          return { error: 'Invalid "isLeapMonth" argument. Expected boolean.' };
        }

        const rawFixLeap = input['fixLeap'];
        if (rawFixLeap !== undefined && typeof rawFixLeap !== 'boolean') {
          return { error: 'Invalid "fixLeap" argument. Expected boolean.' };
        }

        const targetYears = parseYearsInput(input['years']) ?? defaultYears;

        return computeZiweiChart({
          date,
          timeIndex,
          gender: gender as GenderInput,
          calendarType,
          isLeapMonth: rawIsLeapMonth ?? false,
          fixLeap: rawFixLeap ?? true,
          targetYears,
        });
      } catch (err) {
        return { error: err instanceof Error ? err.message : String(err) };
      }
    },
  };

  const yangzhaiHexagramTool: DshToolDefinition<YangzhaiLookupResult | DshToolErrorResult> = {
    name: YANGZHAI_MCP_DEF.name,
    description: YANGZHAI_MCP_DEF.description,
    parameters: YANGZHAI_MCP_DEF.inputSchema,
    timeoutMs: 10_000,
    isConcurrencySafe: () => true,
    output: {
      schema: {
        type: 'object',
        additionalProperties: true,
        properties: {
          meta: { type: 'object' },
          input: { type: 'object' },
          roleTrigram: { type: 'object' },
          directionTrigram: { type: 'object' },
          hexagram: { type: 'object' },
          isProperPosition: { type: 'boolean' },
          positionStatus: { type: 'string' },
          spatialZiweiCrossRef: { type: 'object' },
          error: { type: 'string' },
        },
      },
      render: (_args, value) => renderToolValue(value, compactOutput),
    },
    async execute(args, exec) {
      if (exec?.signal?.aborted) {
        return { error: 'cancelled' };
      }
      try {
        const input = isRecord(args) ? args : {};
        const role = input['role'];
        if (typeof role !== 'string' || role.trim().length === 0) {
          return { error: 'Missing required string argument: "role".' };
        }
        const direction = input['direction'];
        if (typeof direction !== 'string' || direction.trim().length === 0) {
          return { error: 'Missing required string argument: "direction".' };
        }
        return lookupYangzhaiHexagram(role, direction);
      } catch (err) {
        return { error: err instanceof Error ? err.message : String(err) };
      }
    },
  };

  return [ziweiChartTool, yangzhaiHexagramTool];
}

function buildDshSkillRegistration(): DshSkillRegistration | null {
  try {
    const skillPath = fileURLToPath(SKILL_FILE_URL);
    const skillDir = fileURLToPath(SKILL_DIR_URL);
    const raw = readFileSync(skillPath, 'utf8');
    const parsed = parseSkillMarkdown(raw);
    const preamble = [
      '## DeepSeek Harness (DSH) Native Tools',
      '',
      'This plugin registers native deterministic tools `ziwei_chart` and `yangzhai_hexagram` directly into DeepSeek Harness. Prefer calling these native tools directly instead of running shell commands.',
    ].join('\n');

    return {
      name: DSH_SKILL_NAME,
      description: parsed.description,
      source: 'bundled',
      content: `${preamble}\n\n${parsed.body}`,
      path: skillPath,
      resourceBase: {
        kind: 'directory',
        path: skillDir,
      },
    };
  } catch {
    return null;
  }
}

/**
 * Cordis / DeepSeek Harness plugin entry point.
 * Registers `ziwei_chart` and `yangzhai_hexagram` into `ctx.tools` and
 * optionally registers the bundled `SKILL.md` into `ctx.skills` when available.
 */
export function apply(ctx: DshContext, config?: DshPluginConfig): DshPluginHandle {
  const disposers: DshDisposer[] = [];
  let disposed = false;

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    while (disposers.length > 0) {
      const fn = disposers.pop();
      try {
        fn?.();
      } catch {
        // Ignore teardown errors during plugin unload.
      }
    }
  };

  const tools = createDshTools(config);

  for (const tool of tools) {
    const disposer = ctx.tools.register(tool as DshToolDefinition<unknown>);
    if (typeof disposer === 'function') {
      disposers.push(disposer);
    }
  }

  let skillRegistered = false;
  if (config?.registerSkill !== false) {
    const registration = buildDshSkillRegistration();
    if (registration) {
      const registerOnScope = (skillsService: DshSkillsService): void => {
        const disposer = skillsService.register(registration);
        if (typeof disposer === 'function') {
          disposers.push(disposer);
        }
        skillRegistered = true;
      };

      if (ctx.skills && typeof ctx.skills.register === 'function') {
        registerOnScope(ctx.skills);
      } else if (typeof ctx.inject === 'function') {
        const injectDisposer = ctx.inject(['skills'], (scope) => {
          if (scope.skills && typeof scope.skills.register === 'function') {
            registerOnScope(scope.skills);
          }
        });
        if (typeof injectDisposer === 'function') {
          disposers.push(injectDisposer);
        }
      }
    }
  }

  if (typeof ctx.effect === 'function') {
    ctx.effect(() => dispose);
  }

  return {
    name: DSH_PLUGIN_NAME,
    tools,
    skillRegistered,
    dispose,
  };
}

export const dshPlugin = {
  name,
  inject,
  apply,
} as const;

export default dshPlugin;
