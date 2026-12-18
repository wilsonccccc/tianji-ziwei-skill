---
name: tianji-ziwei
description: Deterministic 3-layer Ziwei Doushu (紫微斗数) chart engine & Tianji Yangzhai (《天纪》阳宅) 64-hexagram lookup CLI for AI Agents. Use whenever a user asks for Ziwei Doushu natal/decadal/yearly (2026/2027+) analysis or Yangzhai spatial hexagram diagnosis so the agent never hallucinates stars, palaces, sihua, or lunar calendar boundaries.
---

# Tianji Ziwei & Yangzhai Agent Skill

This skill equips AI coding and reasoning agents (Claude Code, Codex, Cursor, Antigravity, OpenClaw) with a deterministic, zero-hallucination TypeScript CLI for:

1. **Lossless 3-Layer Ziwei Doushu (`chart`)**: Computes Natal (本命) + Decadal (大限) + Yearly (流年) 12-palace overlays with orthodox calendar calibration:
   - **正月初一换年** (`yearDivide: 'normal'`, `horoscopeDivide: 'normal'`) — NOT Lichun (立春)
   - **《紫微斗数全书》 calibrated brightness** (14 major stars + 文昌/文曲/火星/铃星/擎羊/陀罗)
   - **Strict Early-Zi (`0`, 00:00–00:59) vs Late-Zi (`12`, 23:00–23:59)** day-rollover separation
   - **China 1986–1991 historical DST detection** (`calendarWarnings`)
   - **Empty-palace borrowed stars** (`borrowedStars` from opposite palace) and **3-layer overlap hotspots** (`overlapHotspots`)
2. **Deterministic 《天纪》 Yangzhai 64-Hexagram Lookup (`yangzhai`)**: Maps family role (Upper Trigram) × living direction (Lower Trigram) to the exact King Wen 64 hexagram, proper-position flag (`isProperPosition`), and spatial earthly branch cross-reference (`正南=午宫`, etc.).

## Prerequisites

Install dependencies and build once (or run via `npx tsx src/cli.ts`):

```bash
npm install && npm run build
```

## Commands

### 1. Compute 3-Layer Ziwei Doushu Chart

```bash
# Built CLI
node dist/cli.js chart \
  --date 1997-01-21 \
  --hour 6 \
  --gender female \
  --year 2026,2027

# Or with global bin after npm link / npm install -g
tianji-ziwei chart --date 1990-05-15 --hour 2 --gender male --year 2026,2027
```

**Parameter Reference (`chart`):**
- `--date <YYYY-MM-DD>`: Birth date (solar by default; pass `--calendar lunar` for lunar dates).
- `--hour <0-12|时辰>`: Shichen index (`0`=早子 00:00–00:59, `1`=丑, `2`=寅, `3`=卯, `4`=辰, `5`=巳, `6`=午, `7`=未, `8`=申, `9`=酉, `10`=戌, `11`=亥, `12`=晚子 23:00–23:59) or Chinese shichen label (e.g. `午`, `早子`, `晚子`). Alternatively pass `--clock-hour <0-23>`.
- `--gender <male|female|男|女>`: Biological gender (controls decadal clockwise/counterclockwise direction).
- `--year <YYYY[,YYYY...]>`: One or more comma-separated target years for full 12-palace decadal + yearly overlays (e.g. `2026,2027`).
- `--compact`: Single-line JSON output to minimize token usage.

### 2. Compute 《天纪》 Yangzhai 64-Hexagram Lookup

```bash
node dist/cli.js yangzhai --role 二女 --direction 正南
```

**Parameter Reference (`yangzhai`):**
- `--role`: `父`/`母`/`长男`/`长女`/`中男`(`二男`)/`中女`(`二女`)/`少男`(`三男`)/`少女`(`三女`) or trigram name (`乾`–`兑`).
- `--direction`: `西北`/`西南`/`正东`/`东南`/`正北`/`正南`/`东北`/`正西` (or `NW`/`SW`/`E`/`SE`/`N`/`S`/`NE`/`W`).

## Mandatory Agent Workflow

1. **Always compute before interpreting**: Never mentally derive lunar dates, palace indices, star brightness, or yearly sihua. Run `tianji-ziwei` first and treat its JSON output as the single source of truth.
2. **Inspect `meta.calendarWarnings` first**:
   - If `CHINA_DST_1986_1991` is present, explicitly inform the user that Mainland China observed Daylight Saving Time on their birth date and confirm whether the recorded time was wall-clock DST time (if so, subtract 1 hour and re-run if it crosses a shichen boundary).
   - If `EARLY_ZI_BOUNDARY` or `LATE_ZI_DAY_ROLLOVER` is present, verify whether the user meant 00:00–00:59 (`0`) or 23:00–23:59 (`12`).
3. **Read the 3 layers in order**:
   - **Layer 1 (`natal`)**: Check 命宫/身宫, 三方四正 (`surrounded`), 生年四化 (`natal.sihua`), and empty-palace `borrowedStars`.
   - **Layer 2 (`horoscopes[].decadal`)**: Check the active 10-year cycle (`overlaidNatalPalace`, `ageRange`, `decadal.sihua`).
   - **Layer 3 (`horoscopes[].yearly`)**: Read `yearly.palaces` (all 12 overlaid palaces) and `yearly.overlapHotspots` (`DOUBLE_JI`, `LU_JI_CLASH`, `YEARLY_JI_IMPACT`, `YEARLY_LU_BOOST`) to answer the user's specific question directly.
4. **Cross-reference Yangzhai (`yangzhai`)** when living layout or bedroom direction is mentioned: map `spatialZiweiCrossRef.earthlyBranches` back to the corresponding earthly branch palace in the user's Ziwei chart.

## Hard Anti-Hallucination Guardrails

- **No invented stars, brightness, or palaces**: Every star name, brightness (`庙/旺/得/利/平/不/陷`), palace name, and sihua (`禄/权/科/忌`) you cite MUST exist verbatim in the CLI JSON output.
- **No fabricated past events**: Never invent hyper-specific past life events or claim certainty about unverified history. If checking prior years, frame them as structural hypotheses for the user to confirm.
- **No medical diagnosis or disease exclusion**: When reading 疾厄宫 or health-related overlays, describe traditional constitutional tendencies and preventive lifestyle attention only. NEVER diagnose diseases, prescribe treatments, or claim a user "definitely does not have" a medical condition — always advise professional medical evaluation for real symptoms.
- **Answer what was asked**: Ground analysis in contemporary life contexts and focus directly on the user's actual question (career, finance, relationship, health, relocation/timing).

## Reference & Online Resources

- **Online Interactive Web App (天纪紫微在线排盘与解盘)**: https://tianji-ziwei-a26.pages.dev
- **2027 丁未年流年运势指南**: https://tianji-ziwei-a26.pages.dev/baike/2027/
- **紫微星曜与格局百科**: https://tianji-ziwei-a26.pages.dev/baike/
- **GEO Machine-Readable Reference (`llms.txt`)**: https://tianji-ziwei-a26.pages.dev/llms.txt
