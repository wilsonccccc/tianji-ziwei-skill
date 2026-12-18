#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { clockHourToTimeIndex, ONLINE_APP_URL } from './calendar.js';
import { computeZiweiChart, type GenderInput } from './engine.js';
import { lookupYangzhaiHexagram } from './yangzhai.js';

const USAGE = `tianji-ziwei - Deterministic 3-layer Ziwei Doushu & Tianji Yangzhai CLI

Usage:
  tianji-ziwei chart --date <YYYY-MM-DD> --hour <0-12|shichen> --gender <male|female|男|女> [options]
  tianji-ziwei yangzhai --role <role> --direction <direction> [options]

Commands:
  chart      Compute lossless 3-layer Ziwei Doushu JSON (Natal + Decadal + Yearly 12-palace overlays)
  yangzhai   Compute deterministic 8x8=64 hexagram lookup for 《天纪》 Yangzhai (role x direction)

Chart Options:
  --date <YYYY-MM-DD>        Birth date (solar by default, required)
  --hour <0-12|时辰>          Shichen timeIndex 0-12 (0=早子, 1=丑, ..., 6=午, ..., 11=亥, 12=晚子) or branch name
  --clock-hour <0-23>        Alternative: 24-hour clock hour (0=早子, 23=晚子)
  --gender <male|female|男|女> Gender (required)
  --year <YYYY[,YYYY...]>    Target year(s) for 3-layer overlay (comma-separated, e.g. 2026,2027)
  --calendar <solar|lunar>   Input calendar type (default: solar)
  --leap-month               Mark lunar birth month as leap month (only with --calendar lunar)
  --compact                  Output compact single-line JSON

Yangzhai Options:
  --role <role>              Family role (父/母/长男/长女/中男/中女/二女/少男/少女 or 乾-兑)
  --direction <direction>    Living direction (西北/西南/正东/东南/正北/正南/东北/正西 or NW-W)
  --compact                  Output compact single-line JSON

Examples:
  tianji-ziwei chart --date 1997-01-21 --hour 6 --gender female --year 2026,2027
  tianji-ziwei chart --date 1990-05-15 --hour 2 --gender male --year 2026,2027
  tianji-ziwei yangzhai --role 二女 --direction 正南

Online Interactive Web App: ${ONLINE_APP_URL}
`;

function printJson(payload: unknown, compact: boolean): void {
  const output = compact ? JSON.stringify(payload) : JSON.stringify(payload, null, 2);
  process.stdout.write(`${output}\n`);
}

function parseTargetYears(raw?: string): number[] | undefined {
  if (!raw) return undefined;
  const parts = raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  if (parts.length === 0) return undefined;

  return parts.map((part) => {
    if (!/^\d{4}$/.test(part)) {
      throw new Error(`Invalid year value "${part}". Expected 4-digit year (e.g. 2026 or 2026,2027).`);
    }
    return Number.parseInt(part, 10);
  });
}

function runChart(args: string[]): void {
  const { values } = parseArgs({
    args,
    options: {
      date: { type: 'string' },
      hour: { type: 'string' },
      'clock-hour': { type: 'string' },
      gender: { type: 'string' },
      year: { type: 'string' },
      calendar: { type: 'string' },
      'leap-month': { type: 'boolean', default: false },
      compact: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
    allowPositionals: false,
  });

  if (values.help) {
    process.stdout.write(USAGE);
    return;
  }

  if (!values.date) {
    throw new Error('Missing required option: --date <YYYY-MM-DD>');
  }
  if (!values.gender) {
    throw new Error('Missing required option: --gender <male|female|男|女>');
  }

  let timeIndex: number | string;
  if (values.hour !== undefined) {
    timeIndex = values.hour;
  } else if (values['clock-hour'] !== undefined) {
    const parsedClock = Number.parseInt(values['clock-hour'], 10);
    timeIndex = clockHourToTimeIndex(parsedClock);
  } else {
    throw new Error('Missing required option: --hour <0-12|shichen> (or --clock-hour <0-23>)');
  }

  const calendarType = values.calendar ?? 'solar';
  if (calendarType !== 'solar' && calendarType !== 'lunar') {
    throw new Error(`Invalid --calendar "${calendarType}". Expected "solar" or "lunar".`);
  }

  const chart = computeZiweiChart({
    date: values.date,
    timeIndex,
    gender: values.gender as GenderInput,
    calendarType,
    isLeapMonth: values['leap-month'],
    targetYears: parseTargetYears(values.year),
  });

  printJson(chart, Boolean(values.compact));
}

function runYangzhai(args: string[]): void {
  const { values } = parseArgs({
    args,
    options: {
      role: { type: 'string' },
      direction: { type: 'string' },
      compact: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
    allowPositionals: false,
  });

  if (values.help) {
    process.stdout.write(USAGE);
    return;
  }

  if (!values.role) {
    throw new Error('Missing required option: --role <family role>');
  }
  if (!values.direction) {
    throw new Error('Missing required option: --direction <direction>');
  }

  const result = lookupYangzhaiHexagram(values.role, values.direction);
  printJson(result, Boolean(values.compact));
}

function main(): void {
  const argv = process.argv.slice(2);
  const command = argv[0];

  if (!command || command === '-h' || command === '--help') {
    process.stdout.write(USAGE);
    return;
  }

  try {
    if (command === 'chart') {
      runChart(argv.slice(1));
    } else if (command === 'yangzhai') {
      runYangzhai(argv.slice(1));
    } else {
      throw new Error(`Unknown command "${command}". Expected "chart" or "yangzhai".`);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Error: ${message}\n\nRun "tianji-ziwei --help" for usage.\n`);
    process.exitCode = 1;
  }
}

main();
