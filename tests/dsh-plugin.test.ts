import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DSH_PLUGIN_NAME,
  DSH_SKILL_NAME,
  ENGINE_VERSION,
  apply,
  createDshTools,
  dshPlugin,
  inject,
  name,
  parseSkillMarkdown,
  type DshContext,
  type DshSkillRegistration,
  type DshToolDefinition,
  type DshToolErrorResult,
  type YangzhaiLookupResult,
  type ZiweiThreeLayerChart,
} from '../src/index.js';
import defaultPlugin from '../src/dsh-plugin.js';

function createMockContext(options?: {
  withDirectSkills?: boolean;
  withScopedSkills?: boolean;
}): {
  ctx: DshContext;
  registeredTools: Map<string, DshToolDefinition<unknown>>;
  registeredSkills: Map<string, DshSkillRegistration>;
  triggerUnload: () => void;
} {
  const registeredTools = new Map<string, DshToolDefinition<unknown>>();
  const registeredSkills = new Map<string, DshSkillRegistration>();
  const cleanups: Array<() => void> = [];

  const skillsService = {
    register(skill: DshSkillRegistration) {
      registeredSkills.set(skill.name, skill);
      return () => {
        registeredSkills.delete(skill.name);
      };
    },
  };

  const ctx: DshContext = {
    tools: {
      register(tool) {
        registeredTools.set(tool.name, tool);
        return () => {
          registeredTools.delete(tool.name);
        };
      },
    },
    effect(callback) {
      const cleanup = callback();
      if (typeof cleanup === 'function') {
        cleanups.push(cleanup);
      }
    },
  };

  if (options?.withDirectSkills) {
    ctx.skills = skillsService;
  }

  if (options?.withScopedSkills) {
    ctx.inject = (deps, callback) => {
      if (deps.includes('skills')) {
        callback({ ...ctx, skills: skillsService });
      }
    };
  }

  return {
    ctx,
    registeredTools,
    registeredSkills,
    triggerUnload: () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    },
  };
}

describe('DeepSeek Harness (@deepseek-ai/cordis) Native Plugin', () => {
  it('exports standard Cordis metadata and matches package.json / cordis.patch.yml bundle contract', () => {
    expect(name).toBe('tianji-ziwei');
    expect(DSH_PLUGIN_NAME).toBe('tianji-ziwei');
    expect(DSH_SKILL_NAME).toBe('tianji-ziwei');
    expect(inject).toEqual(['tools']);
    expect(dshPlugin.name).toBe('tianji-ziwei');
    expect(defaultPlugin.apply).toBe(apply);

    const pkgPath = resolve(process.cwd(), 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
      version: string;
      author: string;
      dsh?: { bundle?: { patch?: string } };
      exports?: Record<string, unknown>;
      files?: string[];
    };

    expect(pkg.version).toBe(ENGINE_VERSION);
    expect(pkg.author).toBe('xuejinwei97 <jinwei.xue1112@gmail.com>');
    expect(pkg.dsh?.bundle?.patch).toBe('./cordis.patch.yml');
    expect(pkg.exports?.['./dsh-plugin']).toBeDefined();
    expect(pkg.files).toContain('cordis.patch.yml');

    const patchYml = readFileSync(resolve(process.cwd(), 'cordis.patch.yml'), 'utf8');
    expect(patchYml).toContain('id: tianji-ziwei');
    expect(patchYml).toContain('name: tianji-ziwei-skill');
  });

  it('registers ziwei_chart, yangzhai_hexagram, and bundled SKILL.md and cleanly unloads via ctx.effect', () => {
    const { ctx, registeredTools, registeredSkills, triggerUnload } = createMockContext({
      withDirectSkills: true,
    });

    const handle = apply(ctx);
    expect(handle.name).toBe('tianji-ziwei');
    expect(handle.skillRegistered).toBe(true);
    expect([...registeredTools.keys()]).toEqual(['ziwei_chart', 'yangzhai_hexagram']);

    const skill = registeredSkills.get('tianji-ziwei');
    expect(skill).toBeDefined();
    expect(skill?.source).toBe('bundled');
    expect(skill?.description).toContain('Ziwei Doushu');
    expect(skill?.content).toContain('DeepSeek Harness (DSH) Native Tools');
    expect(skill?.content).not.toMatch(/^---\n/);

    triggerUnload();
    expect(registeredTools.size).toBe(0);
    expect(registeredSkills.size).toBe(0);
  });

  it('supports scoped ctx.inject(["skills"]) and registerSkill=false in headless profiles', () => {
    const scoped = createMockContext({ withScopedSkills: true });
    const scopedHandle = apply(scoped.ctx);
    expect(scopedHandle.skillRegistered).toBe(true);
    expect(scoped.registeredSkills.has('tianji-ziwei')).toBe(true);
    scopedHandle.dispose();
    expect(scoped.registeredTools.size).toBe(0);
    expect(scoped.registeredSkills.size).toBe(0);

    const headless = createMockContext();
    const headlessHandle = apply(headless.ctx, { registerSkill: false });
    expect(headlessHandle.skillRegistered).toBe(false);
    expect(headless.registeredSkills.size).toBe(0);
    expect(headless.registeredTools.size).toBe(2);
  });

  it('executes ziwei_chart deterministically with DST warnings, clockHour, defaultYears, and compact/pretty rendering', async () => {
    const [ziweiTool] = createDshTools({ compactOutput: true, defaultYears: [2026, 2027] });
    expect(ziweiTool.isConcurrencySafe()).toBe(true);

    const result = await ziweiTool.execute({
      date: '1990-05-15',
      clockHour: 4,
      gender: 'male',
    });

    expect('error' in result).toBe(false);
    const chart = result as ZiweiThreeLayerChart;
    expect(chart.meta.engine).toBe(`tianji-ziwei-skill@${ENGINE_VERSION}`);
    expect(chart.meta.calendarWarnings.some((w) => w.code === 'CHINA_DST_1986_1991')).toBe(true);
    expect(chart.horoscopes.map((h) => h.targetYear)).toEqual([2026, 2027]);

    const compactRendered = ziweiTool.output.render({}, chart);
    expect(compactRendered).toHaveLength(1);
    expect(compactRendered[0]?.text).not.toContain('\n');
    expect(JSON.parse(compactRendered[0]?.text ?? '{}').meta.engine).toBe(
      `tianji-ziwei-skill@${ENGINE_VERSION}`,
    );

    const [prettyTool] = createDshTools({ compactOutput: false });
    const prettyRendered = prettyTool.output.render({}, chart);
    expect(prettyRendered[0]?.text).toContain('\n  "meta":');
  });

  it('executes yangzhai_hexagram deterministically for Chinese and English inputs', async () => {
    const [, yangzhaiTool] = createDshTools();
    expect(yangzhaiTool.isConcurrencySafe()).toBe(true);

    const [cnResult, enResult] = await Promise.all([
      yangzhaiTool.execute({ role: '二女', direction: '正南' }),
      yangzhaiTool.execute({ role: 'father', direction: 'SW' }),
    ]);

    expect('error' in cnResult).toBe(false);
    expect('error' in enResult).toBe(false);

    const cn = cnResult as YangzhaiLookupResult;
    expect(cn.hexagram.number).toBe(30);
    expect(cn.hexagram.name).toBe('离为火');
    expect(cn.isProperPosition).toBe(true);
    expect(cn.spatialZiweiCrossRef.primaryBranch).toBe('午');

    const en = enResult as YangzhaiLookupResult;
    expect(en.hexagram.name).toBe('天地否');
    expect(en.isProperPosition).toBe(false);
  });

  it('returns structured error objects for invalid inputs and respects AbortSignal cancellation', async () => {
    const [ziweiTool, yangzhaiTool] = createDshTools();

    const missingHour = (await ziweiTool.execute({
      date: '1997-01-21',
      gender: 'female',
    })) as DshToolErrorResult;
    expect(missingHour.error).toContain('hour');
    expect(ziweiTool.output.render({}, missingHour)[0]?.text).toMatch(/^Error: /);

    const badRole = (await yangzhaiTool.execute({
      role: 'unknown-role',
      direction: '正南',
    })) as DshToolErrorResult;
    expect(badRole.error).toContain('Unknown family role');

    const controller = new AbortController();
    controller.abort();

    const abortedChart = (await ziweiTool.execute(
      { date: '1997-01-21', hour: 6, gender: 'female' },
      { signal: controller.signal },
    )) as DshToolErrorResult;
    expect(abortedChart).toEqual({ error: 'cancelled' });

    const abortedYangzhai = (await yangzhaiTool.execute(
      { role: '二女', direction: '正南' },
      { signal: controller.signal },
    )) as DshToolErrorResult;
    expect(abortedYangzhai).toEqual({ error: 'cancelled' });
  });

  it('parseSkillMarkdown strips frontmatter and rejects malformed markdown', () => {
    const parsed = parseSkillMarkdown('---\nname: demo\ndescription: "Hello world"\n---\n\n# Body\n');
    expect(parsed).toEqual({ description: 'Hello world', body: '# Body' });

    expect(() => parseSkillMarkdown('# No frontmatter')).toThrow(/frontmatter/);
    expect(() => parseSkillMarkdown('---\nname: demo\n---\n\n# Body')).toThrow(/description/);
    expect(() => parseSkillMarkdown('---\ndescription: ok\n---\n   ')).toThrow(/body is empty/);
  });
});
