# tianji-ziwei-skill

[![CI](https://github.com/xuejinwei97/tianji-ziwei-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/xuejinwei97/tianji-ziwei-skill/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)](./tsconfig.json)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-339933.svg)](./package.json)
[![Listed in Awesome MCP Servers](https://sagargupta.online/awesome-mcp-servers/badge.svg)](https://github.com/Sagargupta16/awesome-mcp-servers)
[![Glama MCP Server](https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill/badges/score.svg)](https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-xuejinwei97-tianji-ziwei-skill-f6c096cb/badge.svg)](https://www.tensorblock.co/mcp/servers/github-xuejinwei97-tianji-ziwei-skill-f6c096cb)

[![Tianji Ziwei Daily Pillar](https://ai-al-www.u4232816.nyat.app:49906/api/badge/daily.svg)](https://tianji-ziwei-a26.pages.dev/embed/)

[English README](./README.en.md) | [在线排盘](https://tianji-ziwei-a26.pages.dev) | [繁體中文](https://tianji-ziwei-a26.pages.dev/zh-tw/) | [English](https://tianji-ziwei-a26.pages.dev/en/) | [动态 SVG 徽章](https://tianji-ziwei-a26.pages.dev/embed/) | [星曜百科](https://tianji-ziwei-a26.pages.dev/baike/) | [llms.txt](https://tianji-ziwei-a26.pages.dev/llms.txt)

面向 AI Agent 与开发者的**确定性紫微斗数三层叠宫排盘 + 《天纪》阳宅 64 卦起卦** TypeScript CLI、SDK、**443 端口零安装远程 Streamable HTTP MCP Server**、**零依赖 STDIO MCP Server**、**原生 DeepSeek Harness（DSH / Cordis）插件**与跨平台 Agent Skill（原生兼容 **Claude / Cursor / Windsurf / Cherry Studio / Open WebUI / DeepSeek Harness / Cline / Codex / Antigravity / OpenClaw**）。

---

## Zero-Install Remote MCP (Streamable HTTP, Port 443)

无需安装 Node.js、无需克隆仓库、免 API Key、免登录，直接填入公共 HTTPS Streamable HTTP 端点即可接入（零 LLM 纯确定性计算，暴露 `analyze_ziwei_chart`、`analyze_yangzhai_hexagram`、`get_2027_annual_focus` 三个只读工具）：

- **Remote MCP Endpoint**: `https://tianji-ziwei-a26.pages.dev/mcp`
- **Transport**: Streamable HTTP (`POST`, HTTPS Port 443, No Auth Required)
- **Official MCP Registry**: `io.github.xuejinwei97/tianji-ziwei-skill`

### Claude / Cursor / Windsurf / Cherry Studio / Open WebUI 配置示例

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

> 兼容 Claude Code（`claude mcp add --transport http tianji-ziwei https://tianji-ziwei-a26.pages.dev/mcp`）、Cursor / Windsurf（`url` 字段直接填 `https://tianji-ziwei-a26.pages.dev/mcp`）、Cherry Studio 与 Open WebUI。

---

## Glama MCP Server

本项目已收录于 [Glama MCP Server 目录](https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill)（远程连接器：[Glama MCP Connector](https://glama.ai/mcp/connectors/io.github.xuejinwei97/tianji-ziwei-skill)），无需本地安装即可先试后用：

<a href="https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill/badge" alt="Tianji Ziwei MCP server" />
</a>

访问 [Glama MCP Server 详情页](https://glama.ai/mcp/servers/xuejinwei97/tianji-ziwei-skill)，你可以：

- 在线浏览本服务暴露的全部工具定义与输入参数，并查看实时质量评分（Quality Score）；
- 通过 [MCP Inspector](https://glama.ai/mcp/inspector) 在浏览器中直接在线调试和体验本 MCP 服务。

---

## 为什么 AI 直接排盘总是产生幻觉？

大语言模型直接心算紫微斗数或阳宅卦象时，最常见的 5 类致命错误：

1. **历法换年错位**：把八字的「立春换年」套用到紫微斗数，导致正月初一前出生者整盘年份、生肖、生年四化全错。本项目强制锁定 **`yearDivide: 'normal'` / `horoscopeDivide: 'normal'`（正月初一换年）**。
2. **早子 / 晚子混淆**：23:00–23:59（晚子时）与 00:00–00:59（早子时）混为一谈。本项目严格区分 `timeIndex=0`（早子）与 `timeIndex=12`（晚子，依 `dayDivide: 'forward'` 次日入盘）。
3. **1986–1991 中国夏令时盲区**：中国大陆曾在 1986–1991 年夏季实行夏令时，钟表时间比北京时间快 1 小时，极易导致时辰错一宫。本项目内置完整官方夏令时窗口检测，自动输出显式 `calendarWarnings`。
4. **星曜庙旺平陷未校订**：部分通用排盘库默认亮度表与古籍存在偏差（如太阳午宫日丽中天未标庙、紫微寅宫与太阴午宫亮度差异）。本项目内置 **《紫微斗数全书》校订亮度表**（十四主星 + 文昌/文曲/火星/铃星/擎羊/陀罗）。
5. **只看本命、漏算三层叠宫**：流年断事不能只看单层，必须看「本命 × 大限 × 流年」十二宫逐宫叠合、空宫借对宫主星以及双忌/禄忌交战热点。本项目一次性输出无损三层叠宫 JSON 与 `overlapHotspots`。

---

## 快速开始（Quickstart）

### 1. 一键安装 Skill 或本地构建

```bash
# 通过 skills.sh 一键安装到 Claude Code / Codex / Cursor / Antigravity / OpenClaw
npx skills add xuejinwei97/tianji-ziwei-skill

# 或本地克隆构建 CLI / SDK
git clone https://github.com/xuejinwei97/tianji-ziwei-skill.git
cd tianji-ziwei-skill
npm install
npm run build
```

### 2. CLI 排盘（三层叠宫 JSON）

```bash
# 1997-01-21 午时(6) 女命，同时输出 2026(丙午) 与 2027(丁未) 三层十二宫叠宫
node dist/cli.js chart --date 1997-01-21 --hour 6 --gender female --year 2026,2027

# 1990-05-15 寅时(2) 男命（自动触发 1990 年中国夏令时预警）
node dist/cli.js chart --date 1990-05-15 --hour 2 --gender male --year 2026,2027

# 支持 24 小时制（--clock-hour）与紧凑 JSON（--compact）
node dist/cli.js chart --date 1990-05-15 --clock-hour 23 --gender male --year 2026 --compact
```

时辰索引 `--hour` 对照表：

| `--hour` | `0` | `1` | `2` | `3` | `4` | `5` | `6` | `7` | `8` | `9` | `10` | `11` | `12` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 时辰 | 早子 | 丑 | 寅 | 卯 | 辰 | 巳 | 午 | 未 | 申 | 酉 | 戌 | 亥 | 晚子 |
| 时段 | 00:00~00:59 | 01~03 | 03~05 | 05~07 | 07~09 | 09~11 | 11~13 | 13~15 | 15~17 | 17~19 | 19~21 | 21~23 | 23:00~23:59 |

### 3. CLI 阳宅 64 卦起卦（《天纪》后天八卦名位法）

```bash
# 角色为上卦（外卦），所居方位为下卦（内卦）
node dist/cli.js yangzhai --role 二女 --direction 正南
```

输出示例：

```json
{
  "meta": {
    "engine": "tianji-ziwei-skill@1.3.0",
    "onlineUrl": "https://tianji-ziwei-a26.pages.dev",
    "method": "后天八卦名位起卦（角色为上卦/外卦，方位为下卦/内卦）"
  },
  "input": { "role": "二女", "direction": "正南" },
  "hexagram": {
    "number": 30,
    "name": "离为火",
    "shortName": "离",
    "formula": "上离（火/中女）下离（火/正南）= 第30卦 离为火"
  },
  "isProperPosition": true,
  "positionStatus": "归位（各安其位）",
  "spatialZiweiCrossRef": {
    "earthlyBranches": ["午"],
    "primaryBranch": "午",
    "branchPalaceLabel": "正南=午宫"
  }
}
```

---

## MCP Server (Claude Desktop / Cursor / Windsurf / Cline)

内置**零额外依赖 STDIO MCP Server**（JSON-RPC 2.0，协议版本 `2024-11-05`），直接暴露 2 个纯本地确定性只读工具：

- `ziwei_chart`：计算无损三层叠宫 JSON（本命 × 大限 × 流年），内置正月初一换年、早晚子区分、1986–1991 中国夏令时预警、《全书》校订亮度、空宫借星与四化叠宫热点。
- `yangzhai_hexagram`：计算《天纪》阳宅 8×8=64 卦（角色为上卦 × 方位为下卦）、归位状态与紫微地支宫位映射。

### 方式一：免登录通过 GitHub `npx` 直接接入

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

### 方式二：本地构建后使用 `node dist/mcp.js`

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

---

## DeepSeek Harness（DSH / Cordis）原生插件

本包声明了标准 `dsh.bundle.patch`（[`cordis.patch.yml`](./cordis.patch.yml)）并内置零额外运行时依赖的 Cordis 插件适配器（`src/dsh-plugin.ts`，导出路径 `tianji-ziwei-skill/dsh-plugin`），安装后可直接向 DSH 注入 `ziwei_chart` 与 `yangzhai_hexagram` 原生工具以及 `SKILL.md`：

```bash
dsh plugin --profile web add "github:xuejinwei97/tianji-ziwei-skill"
```

重启 `dsh --profile web` 即可生效；也可在自定义 Cordis 宿主中以编程方式挂载：

```ts
import { apply } from 'tianji-ziwei-skill/dsh-plugin';

apply(ctx, { compactOutput: true, registerSkill: true });
```

---

## 作为 Agent Skill 接入（Claude Code / Codex / Cursor / Antigravity / OpenClaw）

本仓库根目录内置标准 [`SKILL.md`](./SKILL.md)，支持任意遵循 Agent Skills 规范的工具直接加载：

```bash
# 例如安装到通用 Agent Skills 目录
git clone https://github.com/xuejinwei97/tianji-ziwei-skill.git ~/.agents/skills/tianji-ziwei
cd ~/.agents/skills/tianji-ziwei && npm install && npm run build
```

或作为 TypeScript SDK 在你自己的 Agent / MCP / 工作流中直接调用：

```ts
import { computeZiweiChart, lookupYangzhaiHexagram } from 'tianji-ziwei-skill';

const chart = computeZiweiChart({
  date: '1997-01-21',
  timeIndex: 6, // 午时
  gender: 'female',
  targetYears: [2026, 2027],
});

const yangzhai = lookupYangzhaiHexagram('二女', '正南');
console.log(chart.horoscopes[1]?.yearly.overlapHotspots);
console.log(yangzhai.hexagram.name, yangzhai.isProperPosition);
```

---

## Embed Dynamic Daily Pillar Badge in Your GitHub Profile README

实时展示当日干支、节气与当令五行的确定性动态 SVG 挂件——零 API Key、免费免注册、自动按日更新，支持 `lang`（`zh-cn` / `zh-tw` / `en`）与 `theme`（`dark` / `light`）参数。交互式预览与定制生成器：[tianji-ziwei-a26.pages.dev/embed/](https://tianji-ziwei-a26.pages.dev/embed/)。

一键复制 Markdown 到你的 GitHub Profile README、博客或 Notion：

```markdown
<!-- Default (Simplified Chinese, Dark theme) -->
[![Tianji Ziwei Daily Pillar](https://ai-al-www.u4232816.nyat.app:49906/api/badge/daily.svg)](https://tianji-ziwei-a26.pages.dev/embed/)

<!-- English / Light theme example -->
[![Tianji Ziwei Daily Pillar](https://ai-al-www.u4232816.nyat.app:49906/api/badge/daily.svg?lang=en&theme=light)](https://tianji-ziwei-a26.pages.dev/embed/)
```

---

## 在线免费工具与多语言入口

如果你不想在本地运行命令行，可直接打开以下免费在线工具与知识库：

| 语言 / 类别 | 免费工具入口 | 链接 |
| --- | --- | --- |
| **简体中文** | 在线紫微排盘与深度解盘 | https://tianji-ziwei-a26.pages.dev |
| **简体中文** | 2027 丁未年紫微运势签速测 | https://tianji-ziwei-a26.pages.dev/2027/ |
| **简体中文** | 《天纪》阳宅 64 卦方位自测 | https://tianji-ziwei-a26.pages.dev/yangzhai/ |
| **简体中文** | 2027 紫微双人合盘速测 | https://tianji-ziwei-a26.pages.dev/hepan/ |
| **简体中文** | 紫微星曜与格局百科 | https://tianji-ziwei-a26.pages.dev/baike/ |
| **繁體中文 (Traditional Chinese)** | 天紀紫微線上免費排盤 | https://tianji-ziwei-a26.pages.dev/zh-tw/ |
| **繁體中文 (Traditional Chinese)** | 2027 丁未年流年運勢速測 | https://tianji-ziwei-a26.pages.dev/zh-tw/2027/ |
| **繁體中文 (Traditional Chinese)** | 《天紀》陽宅 64 卦方位自測 | https://tianji-ziwei-a26.pages.dev/zh-tw/yangzhai/ |
| **繁體中文 (Traditional Chinese)** | 2027 紫微雙人合盤速測 | https://tianji-ziwei-a26.pages.dev/zh-tw/hepan/ |
| **English** | Zi Wei Dou Shu Interactive Chart & AI Reading | https://tianji-ziwei-a26.pages.dev/en/ |
| **English** | 2027 Fire-Sheep (Ding-Wei) Yearly Forecast | https://tianji-ziwei-a26.pages.dev/en/2027/ |
| **English** | Feng Shui / Yangzhai 64-Hexagram Lookup | https://tianji-ziwei-a26.pages.dev/en/fengshui/ |
| **Developer & GEO** | Dynamic Daily Pillar SVG Badge Generator | https://tianji-ziwei-a26.pages.dev/embed/ |
| **Developer & GEO** | Machine-Readable Reference (`llms.txt`) | https://tianji-ziwei-a26.pages.dev/llms.txt |

---

## 联系与反馈（Contact）

- **官方联系邮箱**：[jinwei.xue1112@gmail.com](mailto:jinwei.xue1112@gmail.com)
- **GitHub Issues**：https://github.com/xuejinwei97/tianji-ziwei-skill/issues

---

## 开发与测试

```bash
npm run typecheck   # 严格 TypeScript (strict: true) 类型检查
npm run build       # 编译生成 dist/ 与类型声明
npm test            # 运行 Vitest 测试套件（历法/早晚子/夏令时/三层叠宫/64卦全覆盖）
```

## License

[MIT](./LICENSE) © 2026 xuejinwei97
