# tianji-ziwei-skill

[![CI](https://github.com/xuejinwei97/tianji-ziwei-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/xuejinwei97/tianji-ziwei-skill/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)](./tsconfig.json)

[中文文档](./README.md) | [Online Interactive App](https://tianji-ziwei-a26.pages.dev) | [2027 Yearly Reading](https://tianji-ziwei-a26.pages.dev/2027/) | [Yangzhai 64 Hexagrams](https://tianji-ziwei-a26.pages.dev/yangzhai/) | [Compatibility Chart](https://tianji-ziwei-a26.pages.dev/hepan/) | [Ziwei Encyclopedia](https://tianji-ziwei-a26.pages.dev/baike/) | [llms.txt](https://tianji-ziwei-a26.pages.dev/llms.txt)

A deterministic, strict-TypeScript **3-Layer Ziwei Doushu (紫微斗数) chart engine** and **Tianji Yangzhai (《天纪》阳宅) 64-hexagram lookup** CLI, SDK, **Zero-Dependency STDIO MCP Server**, **Native DeepSeek Harness (DSH / Cordis) Plugin**, and cross-agent Skill (compatible with **DeepSeek Harness, Claude Desktop, Claude Code, Cursor, Windsurf, Cline, Codex, Antigravity, and OpenClaw**).

## Why Use This Skill?

LLMs frequently hallucinate Ziwei Doushu charts and Yangzhai hexagrams when computing mentally. `tianji-ziwei-skill` replaces guesswork with deterministic JSON:

- **Orthodox Lunar New Year Boundary (`yearDivide: 'normal'`, `horoscopeDivide: 'normal'`)**: Switches years on Lunar Jan 1 (正月初一), not Lichun (立春).
- **Calibrated 《紫微斗数全书》 Brightness Table**: Covers all 14 major stars plus 文昌, 文曲, 火星, 铃星, 擎羊, and 陀罗.
- **Strict Early-Zi (`0`, 00:00–00:59) vs Late-Zi (`12`, 23:00–23:59)**: Cleanly separates same-day early-Zi and next-day late-Zi (`dayDivide: 'forward'`).
- **China 1986–1991 Historical DST Detector**: Emits explicit `calendarWarnings` whenever a birth date falls inside Mainland China's historical DST windows.
- **Lossless 3-Layer Overlay**: Outputs all 12 palaces across **Natal × Decadal × Yearly** layers for any target year(s) (e.g. `2026,2027`), including empty-palace borrowed stars (`borrowedStars`) and multi-layer sihua `overlapHotspots`.
- **Deterministic 8×8 = 64 Yangzhai Hexagram Matrix**: Maps family role (upper trigram) × direction (lower trigram) to the exact King Wen hexagram, `isProperPosition`, and Ziwei earthly branch cross-reference (`正南=午宫`, etc.).

## Quickstart

```bash
# Install as an Agent Skill via skills.sh (Claude Code / Codex / Cursor / Antigravity / OpenClaw)
npx skills add xuejinwei97/tianji-ziwei-skill

# Or clone & build the CLI / TypeScript SDK
git clone https://github.com/xuejinwei97/tianji-ziwei-skill.git
cd tianji-ziwei-skill
npm install && npm run build

# 3-layer Ziwei chart for 2026 & 2027
node dist/cli.js chart --date 1997-01-21 --hour 6 --gender female --year 2026,2027

# Yangzhai 64-hexagram lookup
node dist/cli.js yangzhai --role 二女 --direction 正南
```

## MCP Server (Claude Desktop / Cursor / Windsurf / Cline)

Includes a **zero-extra-dependency STDIO MCP Server** (JSON-RPC 2.0, protocol `2024-11-05`) exposing 2 local deterministic read-only tools:

- `ziwei_chart`: Lossless 3-layer Ziwei Doushu overlay (`date`, `hour` or `clockHour`, `gender`, `years`, optional `calendar: "solar" | "lunar"`) with Lunar New Year rollover, Early/Late Zi separation, China 1986–1991 DST warnings, calibrated brightness, borrowed stars, and overlap hotspots.
- `yangzhai_hexagram`: Deterministic 《天纪》 Yangzhai 64-hexagram lookup (`role`, `direction`) with proper-position status and Ziwei earthly-branch cross-reference.

### Option A: Zero-Login via GitHub `npx`

```json
{
  "mcpServers": {
    "tianji-ziwei": {
      "command": "npx",
      "args": ["-y", "-p", "github:xuejinwei97/tianji-ziwei-skill", "tianji-ziwei-mcp"]
    }
  }
}
```

### Option B: Local Build (`node dist/mcp.js`)

```json
{
  "mcpServers": {
    "tianji-ziwei": {
      "command": "node",
      "args": ["/absolute/path/to/tianji-ziwei-skill/dist/mcp.js"]
    }
  }
}
```

## DeepSeek Harness (DSH / Cordis) Native Plugin

Declares `dsh.bundle.patch` ([`cordis.patch.yml`](./cordis.patch.yml)) and ships a zero-extra-runtime-dependency Cordis plugin adapter (`src/dsh-plugin.ts`, exported at `tianji-ziwei-skill/dsh-plugin`) that registers `ziwei_chart`, `yangzhai_hexagram`, and the bundled `SKILL.md` directly into DSH:

```bash
dsh plugin --profile web add "github:xuejinwei97/tianji-ziwei-skill"
```

Restart `dsh --profile web` after installation, or mount it programmatically in any Cordis host:

```ts
import { apply } from 'tianji-ziwei-skill/dsh-plugin';

apply(ctx, { compactOutput: true, registerSkill: true });
```

## Agent Skill Integration

Install into your agent skills directory so Claude Code, Codex, Cursor, Antigravity, or OpenClaw automatically loads [`SKILL.md`](./SKILL.md):

```bash
git clone https://github.com/xuejinwei97/tianji-ziwei-skill.git ~/.agents/skills/tianji-ziwei
cd ~/.agents/skills/tianji-ziwei && npm install && npm run build
```

## Live Web App & References

- **Online Interactive Web App**: https://tianji-ziwei-a26.pages.dev
- **2027 Ding-Wei (丁未) Yearly Reading**: https://tianji-ziwei-a26.pages.dev/2027/
- **Tianji Yangzhai 64-Hexagram Lookup**: https://tianji-ziwei-a26.pages.dev/yangzhai/
- **2027 Dual-Chart Compatibility**: https://tianji-ziwei-a26.pages.dev/hepan/
- **Ziwei Star & Pattern Encyclopedia**: https://tianji-ziwei-a26.pages.dev/baike/
- **Machine-Readable Reference (`llms.txt`)**: https://tianji-ziwei-a26.pages.dev/llms.txt

## Contact

- **Official Email**: [jinwei.xue1112@gmail.com](mailto:jinwei.xue1112@gmail.com)
- **GitHub Issues**: https://github.com/xuejinwei97/tianji-ziwei-skill/issues

## License

[MIT](./LICENSE) © 2026 xuejinwei97
