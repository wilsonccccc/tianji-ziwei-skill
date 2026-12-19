# tianji-ziwei-skill

[![CI](https://github.com/xuejinwei97/tianji-ziwei-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/xuejinwei97/tianji-ziwei-skill/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)](./tsconfig.json)
[![Listed in Awesome MCP Servers](https://sagargupta.online/awesome-mcp-servers/badge.svg)](https://github.com/Sagargupta16/awesome-mcp-servers)
[![Glama MCP Server](https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill/badges/score.svg)](https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-xuejinwei97-tianji-ziwei-skill-f6c096cb/badge.svg)](https://www.tensorblock.co/mcp/servers/github-xuejinwei97-tianji-ziwei-skill-f6c096cb)

[![Tianji Ziwei Daily Pillar](https://ai-al-www.u4232816.nyat.app:49906/api/badge/daily.svg?lang=en)](https://tianji-ziwei-a26.pages.dev/embed/)

[中文文档](./README.md) | [English Web App](https://tianji-ziwei-a26.pages.dev/en/) | [繁體中文](https://tianji-ziwei-a26.pages.dev/zh-tw/) | [Daily SVG Badge](https://tianji-ziwei-a26.pages.dev/embed/) | [Ziwei Encyclopedia](https://tianji-ziwei-a26.pages.dev/baike/) | [llms.txt](https://tianji-ziwei-a26.pages.dev/llms.txt)

A deterministic, strict-TypeScript **3-Layer Ziwei Doushu (紫微斗数) chart engine** and **Tianji Yangzhai (《天纪》阳宅) 64-hexagram lookup** CLI, SDK, **Zero-Install Remote Streamable HTTP MCP Server (Port 443)**, **Zero-Dependency STDIO MCP Server**, **Native DeepSeek Harness (DSH / Cordis) Plugin**, and cross-agent Skill (compatible with **Claude, Cursor, Windsurf, Cherry Studio, Open WebUI, DeepSeek Harness, Cline, Codex, Antigravity, and OpenClaw**).

## Zero-Install Remote MCP (Streamable HTTP, Port 443)

Connect immediately with zero local installation, no API key, and no authentication required. Hosted over HTTPS port 443 using the MCP Streamable HTTP transport (zero-LLM deterministic computation exposing `analyze_ziwei_chart`, `analyze_yangzhai_hexagram`, and `get_2027_annual_focus`):

- **Remote MCP Endpoint**: `https://tianji-ziwei-a26.pages.dev/mcp`
- **Transport**: Streamable HTTP (`POST`, HTTPS Port 443, Public / No Auth)
- **Official MCP Registry**: `io.github.xuejinwei97/tianji-ziwei-skill`

### Claude / Cursor / Windsurf / Cherry Studio / Open WebUI

```json
{
  "mcpServers": {
    "tianji-ziwei": {
      "type": "streamable-http",
      "url": "https://tianji-ziwei-a26.pages.dev/mcp"
    }
  }
}
```

Or via Claude Code CLI:

```bash
claude mcp add --transport http tianji-ziwei https://tianji-ziwei-a26.pages.dev/mcp
```

## Glama MCP Server

`tianji-ziwei-skill` is listed on the [Glama MCP Server directory](https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill) (and as a hosted [Glama MCP Connector](https://glama.ai/mcp/connectors/io.github.xuejinwei97/tianji-ziwei-skill)), so you can explore and try it before installing:

<a href="https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill/badge" alt="Tianji Ziwei MCP server" />
</a>

Visit the [Glama MCP Server listing](https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill) to:

- browse the server's tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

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

## Embed Dynamic Daily Pillar Badge in Your GitHub Profile README

Display the live daily Chinese Heavenly Stem & Earthly Branch pillar, solar term, and dominant Five Element as a deterministic SVG widget—no API key required, updated daily, with `?lang=zh-cn|zh-tw|en` and `?theme=dark|light`. Interactive configurator: [tianji-ziwei-a26.pages.dev/embed/](https://tianji-ziwei-a26.pages.dev/embed/).

```markdown
<!-- English, Dark theme -->
[![Tianji Ziwei Daily Pillar](https://ai-al-www.u4232816.nyat.app:49906/api/badge/daily.svg?lang=en)](https://tianji-ziwei-a26.pages.dev/embed/)

<!-- Default (Simplified Chinese, Dark theme) -->
[![Tianji Ziwei Daily Pillar](https://ai-al-www.u4232816.nyat.app:49906/api/badge/daily.svg)](https://tianji-ziwei-a26.pages.dev/embed/)
```

## Live Web Tools & Multilingual Portals

| Language / Category | Tool | URL |
| --- | --- | --- |
| **English** | Zi Wei Dou Shu Interactive Chart & Reading | https://tianji-ziwei-a26.pages.dev/en/ |
| **English** | 2027 Ding-Wei Yearly Forecast | https://tianji-ziwei-a26.pages.dev/en/2027/ |
| **English** | Feng Shui / Yangzhai 64-Hexagram Lookup | https://tianji-ziwei-a26.pages.dev/en/fengshui/ |
| **Traditional Chinese (繁體中文)** | 線上免費紫微排盤 | https://tianji-ziwei-a26.pages.dev/zh-tw/ |
| **Traditional Chinese (繁體中文)** | 2027 丁未年流年運勢速測 | https://tianji-ziwei-a26.pages.dev/zh-tw/2027/ |
| **Traditional Chinese (繁體中文)** | 《天紀》陽宅 64 卦方位自測 | https://tianji-ziwei-a26.pages.dev/zh-tw/yangzhai/ |
| **Traditional Chinese (繁體中文)** | 2027 紫微雙人合盤速測 | https://tianji-ziwei-a26.pages.dev/zh-tw/hepan/ |
| **Simplified Chinese (简体中文)** | 在线交互排盘与解盘 | https://tianji-ziwei-a26.pages.dev |
| **Simplified Chinese (简体中文)** | 2027 丁未年紫微运势签速测 | https://tianji-ziwei-a26.pages.dev/2027/ |
| **Simplified Chinese (简体中文)** | 《天纪》阳宅 64 卦方位自测 | https://tianji-ziwei-a26.pages.dev/yangzhai/ |
| **Simplified Chinese (简体中文)** | 2027 紫微双人合盘速测 | https://tianji-ziwei-a26.pages.dev/hepan/ |
| **Simplified Chinese (简体中文)** | 紫微星曜与格局百科 | https://tianji-ziwei-a26.pages.dev/baike/ |
| **Developer & GEO** | Dynamic Daily Pillar SVG Badge Generator | https://tianji-ziwei-a26.pages.dev/embed/ |
| **Developer & GEO** | Machine-Readable Reference (`llms.txt`) | https://tianji-ziwei-a26.pages.dev/llms.txt |

## Contact

- **Official Email**: [jinwei.xue1112@gmail.com](mailto:jinwei.xue1112@gmail.com)
- **GitHub Issues**: https://github.com/xuejinwei97/tianji-ziwei-skill/issues

## License

[MIT](./LICENSE) © 2026 xuejinwei97
