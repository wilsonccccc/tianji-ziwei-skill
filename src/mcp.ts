#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { ENGINE_VERSION, clockHourToTimeIndex } from './calendar.js';
import { computeZiweiChart, type GenderInput } from './engine.js';
import { lookupYangzhaiHexagram } from './yangzhai.js';

export const MCP_PROTOCOL_VERSION = '2024-11-05';

export const MCP_SERVER_INFO = {
  name: 'tianji-ziwei-mcp',
  version: ENGINE_VERSION,
} as const;

export type JsonRpcId = string | number | null;

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: JsonRpcId;
  method: string;
  params?: unknown;
}

export interface JsonRpcSuccessResponse {
  jsonrpc: '2.0';
  id: JsonRpcId;
  result: unknown;
}

export interface JsonRpcErrorObject {
  code: number;
  message: string;
  data?: unknown;
}

export interface JsonRpcErrorResponse {
  jsonrpc: '2.0';
  id: JsonRpcId;
  error: JsonRpcErrorObject;
}

export type JsonRpcResponse = JsonRpcSuccessResponse | JsonRpcErrorResponse;

export interface McpToolAnnotations {
  readOnlyHint: boolean;
  destructiveHint: boolean;
  idempotentHint: boolean;
  openWorldHint: boolean;
}

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: McpToolAnnotations;
}

export interface McpToolCallResult {
  content: Array<{ type: 'text'; text: string }>;
  isError: boolean;
}

export const MCP_TOOLS: readonly McpToolDefinition[] = [
  {
    name: 'ziwei_chart',
    description:
      'Compute a deterministic, lossless 3-layer Ziwei Doushu (紫微斗数) chart overlay (Natal × Decadal × Yearly 12 palaces). Enforces orthodox Lunar New Year rollover (正月初一换年), Early-Zi (0) vs Late-Zi (12) separation, Mainland China 1986–1991 historical DST warnings, calibrated 《紫微斗数全书》 brightness, empty-palace borrowed stars, and multi-layer sihua overlap hotspots.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['date', 'gender'],
      properties: {
        date: {
          type: 'string',
          description: 'Birth date in YYYY-MM-DD format (solar calendar by default).',
        },
        hour: {
          oneOf: [
            { type: 'integer', minimum: 0, maximum: 12 },
            { type: 'string' },
          ],
          description:
            'Shichen index 0-12 (0=早子 00:00-00:59, 1=丑, ..., 6=午, ..., 11=亥, 12=晚子 23:00-23:59) or Chinese shichen label (e.g. "午", "早子", "晚子"). Provide either hour or clockHour.',
        },
        clockHour: {
          type: 'integer',
          minimum: 0,
          maximum: 23,
          description:
            'Alternative 24-hour clock hour (0-23, where 0=早子 and 23=晚子). Used when hour is omitted.',
        },
        gender: {
          type: 'string',
          enum: ['male', 'female', '男', '女'],
          description: 'Biological gender for decadal direction (male/female or 男/女).',
        },
        years: {
          type: 'array',
          items: { type: 'integer', minimum: 1900, maximum: 2100 },
          description:
            'Target calendar year(s) for Decadal × Yearly 3-layer overlays (e.g. [2026, 2027]). Defaults to current year.',
        },
        calendar: {
          type: 'string',
          enum: ['solar', 'lunar'],
          default: 'solar',
          description: 'Calendar type of input date ("solar" or "lunar"). Defaults to "solar".',
        },
        isLeapMonth: {
          type: 'boolean',
          default: false,
          description: 'Mark lunar birth month as a leap month (only applies when calendar="lunar").',
        },
        fixLeap: {
          type: 'boolean',
          default: true,
          description: 'Whether to split leap lunar month at day 15 (default: true).',
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'yangzhai_hexagram',
    description:
      'Compute a deterministic 《天纪》 Yangzhai (阳宅) 8×8 = 64 King Wen hexagram lookup (Role as Upper/Outer Trigram × Living Direction as Lower/Inner Trigram), returning proper-position status (归位/非归位) and Ziwei earthly-branch palace cross-reference.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['role', 'direction'],
      properties: {
        role: {
          type: 'string',
          description:
            'Family role (父/母/长男/长女/中男/中女/二女/少男/少女, father/mother/eldest_son/middle_daughter/etc., or trigram 乾/坤/震/巽/坎/离/艮/兑).',
        },
        direction: {
          type: 'string',
          description:
            'Living direction (西北/西南/正东/东南/正北/正南/东北/正西, NW/SW/E/SE/N/S/NE/W, or trigram 乾-兑).',
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
] as const;

const JSON_RPC_PARSE_ERROR = -32700;
const JSON_RPC_INVALID_REQUEST = -32600;
const JSON_RPC_METHOD_NOT_FOUND = -32601;
const JSON_RPC_INVALID_PARAMS = -32602;
const JSON_RPC_INTERNAL_ERROR = -32603;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function makeError(id: JsonRpcId, code: number, message: string): JsonRpcErrorResponse {
  return {
    jsonrpc: '2.0',
    id,
    error: { code, message },
  };
}

function makeSuccess(id: JsonRpcId, result: unknown): JsonRpcSuccessResponse {
  return {
    jsonrpc: '2.0',
    id,
    result,
  };
}

function parseYearsArg(raw: unknown): number[] | undefined {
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

function executeZiweiChartTool(args: Record<string, unknown>): McpToolCallResult {
  const date = args['date'];
  if (typeof date !== 'string' || date.trim().length === 0) {
    throw new Error('Missing required string argument: "date" (YYYY-MM-DD).');
  }

  const gender = args['gender'];
  if (typeof gender !== 'string' || gender.trim().length === 0) {
    throw new Error('Missing required string argument: "gender" (male/female or 男/女).');
  }

  const rawHour = args['hour'];
  const rawClockHour = args['clockHour'];
  let timeIndex: number | string;
  if (rawHour !== undefined && rawHour !== null) {
    if (typeof rawHour !== 'number' && typeof rawHour !== 'string') {
      throw new Error('Invalid "hour" argument. Expected integer 0-12 or Chinese shichen string.');
    }
    timeIndex = rawHour;
  } else if (rawClockHour !== undefined && rawClockHour !== null) {
    if (typeof rawClockHour !== 'number' || !Number.isInteger(rawClockHour)) {
      throw new Error('Invalid "clockHour" argument. Expected integer 0-23.');
    }
    timeIndex = clockHourToTimeIndex(rawClockHour);
  } else {
    throw new Error('Missing required argument: provide either "hour" (0-12/shichen) or "clockHour" (0-23).');
  }

  const rawCalendar = args['calendar'];
  let calendarType: 'solar' | 'lunar' = 'solar';
  if (rawCalendar !== undefined && rawCalendar !== null) {
    if (rawCalendar !== 'solar' && rawCalendar !== 'lunar') {
      throw new Error(`Invalid "calendar" value "${String(rawCalendar)}". Expected "solar" or "lunar".`);
    }
    calendarType = rawCalendar;
  }

  const rawIsLeapMonth = args['isLeapMonth'];
  if (rawIsLeapMonth !== undefined && typeof rawIsLeapMonth !== 'boolean') {
    throw new Error('Invalid "isLeapMonth" argument. Expected boolean.');
  }

  const rawFixLeap = args['fixLeap'];
  if (rawFixLeap !== undefined && typeof rawFixLeap !== 'boolean') {
    throw new Error('Invalid "fixLeap" argument. Expected boolean.');
  }

  const targetYears = parseYearsArg(args['years']);

  const chart = computeZiweiChart({
    date,
    timeIndex,
    gender: gender as GenderInput,
    calendarType,
    isLeapMonth: rawIsLeapMonth ?? false,
    fixLeap: rawFixLeap ?? true,
    targetYears,
  });

  return {
    content: [{ type: 'text', text: JSON.stringify(chart, null, 2) }],
    isError: false,
  };
}

function executeYangzhaiHexagramTool(args: Record<string, unknown>): McpToolCallResult {
  const role = args['role'];
  if (typeof role !== 'string' || role.trim().length === 0) {
    throw new Error('Missing required string argument: "role".');
  }

  const direction = args['direction'];
  if (typeof direction !== 'string' || direction.trim().length === 0) {
    throw new Error('Missing required string argument: "direction".');
  }

  const result = lookupYangzhaiHexagram(role, direction);

  return {
    content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    isError: false,
  };
}

/**
 * Handle a single parsed JSON-RPC 2.0 MCP message.
 * Returns null for notifications (messages without an "id").
 */
export function handleJsonRpcMessage(message: unknown): JsonRpcResponse | null {
  if (!isRecord(message)) {
    return makeError(null, JSON_RPC_INVALID_REQUEST, 'Invalid Request: message must be a JSON object.');
  }

  const hasId = Object.prototype.hasOwnProperty.call(message, 'id');
  const rawId = message['id'];
  const id: JsonRpcId =
    typeof rawId === 'string' || typeof rawId === 'number' || rawId === null ? rawId : null;

  if (message['jsonrpc'] !== '2.0' || typeof message['method'] !== 'string') {
    if (!hasId) return null;
    return makeError(id, JSON_RPC_INVALID_REQUEST, 'Invalid Request: expected jsonrpc="2.0" and string method.');
  }

  const method = message['method'];
  const params = message['params'];

  // Notifications carry no id and must not receive a JSON-RPC response
  if (!hasId) {
    return null;
  }

  try {
    switch (method) {
      case 'initialize':
        return makeSuccess(id, {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: MCP_SERVER_INFO,
        });

      case 'ping':
        return makeSuccess(id, {});

      case 'tools/list':
        return makeSuccess(id, {
          tools: MCP_TOOLS,
        });

      case 'tools/call': {
        if (!isRecord(params) || typeof params['name'] !== 'string') {
          return makeError(id, JSON_RPC_INVALID_PARAMS, 'Invalid params: expected { name: string, arguments?: object }.');
        }

        const toolName = params['name'];
        const rawArgs = params['arguments'] ?? {};
        if (!isRecord(rawArgs)) {
          return makeError(id, JSON_RPC_INVALID_PARAMS, 'Invalid params: "arguments" must be a JSON object.');
        }

        if (toolName !== 'ziwei_chart' && toolName !== 'yangzhai_hexagram') {
          return makeError(id, JSON_RPC_INVALID_PARAMS, `Unknown tool: "${toolName}".`);
        }

        try {
          const toolResult =
            toolName === 'ziwei_chart'
              ? executeZiweiChartTool(rawArgs)
              : executeYangzhaiHexagramTool(rawArgs);
          return makeSuccess(id, toolResult);
        } catch (err: unknown) {
          const errMessage = err instanceof Error ? err.message : String(err);
          const errorResult: McpToolCallResult = {
            content: [{ type: 'text', text: `Error: ${errMessage}` }],
            isError: true,
          };
          return makeSuccess(id, errorResult);
        }
      }

      default:
        return makeError(id, JSON_RPC_METHOD_NOT_FOUND, `Method not found: "${method}".`);
    }
  } catch (err: unknown) {
    const errMessage = err instanceof Error ? err.message : String(err);
    return makeError(id, JSON_RPC_INTERNAL_ERROR, errMessage);
  }
}

/**
 * Parse a single newline-delimited JSON-RPC 2.0 line and return the response, if any.
 */
export function handleJsonRpcLine(line: string): JsonRpcResponse | null {
  const trimmed = line.trim();
  if (trimmed.length === 0) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return makeError(null, JSON_RPC_PARSE_ERROR, 'Parse error: invalid JSON.');
  }

  return handleJsonRpcMessage(parsed);
}

/**
 * Start the newline-delimited STDIO JSON-RPC 2.0 MCP server.
 */
export function startStdioMcpServer(
  input: NodeJS.ReadableStream = process.stdin,
  output: NodeJS.WritableStream = process.stdout,
): ReturnType<typeof createInterface> {
  const rl = createInterface({
    input,
    crlfDelay: Infinity,
    terminal: false,
  });

  rl.on('line', (line: string) => {
    const response = handleJsonRpcLine(line);
    if (response !== null) {
      output.write(`${JSON.stringify(response)}\n`);
    }
  });

  return rl;
}

function isDirectEntry(): boolean {
  const entryArg = process.argv[1];
  if (!entryArg) return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(entryArg);
  } catch {
    return false;
  }
}

if (isDirectEntry()) {
  startStdioMcpServer();
}
