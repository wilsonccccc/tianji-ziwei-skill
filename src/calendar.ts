import type { astro } from 'iztro';

type AstroWithOptionsParam = Parameters<typeof astro.withOptions>[0];
export type ZiweiAstroConfig = NonNullable<AstroWithOptionsParam['config']>;
export type ZiweiBrightnessTable = NonNullable<ZiweiAstroConfig['brightness']>;

export const ENGINE_VERSION = '1.1.0';
export const ENGINE_IDENTIFIER = `tianji-ziwei-skill@${ENGINE_VERSION}`;
export const ONLINE_APP_URL = 'https://tianji-ziwei-a26.pages.dev';

/**
 * Calibrated star brightness table based on 《紫微斗数全书》 (Classic Canon).
 *
 * Branch index order matches iztro's internal convention starting from 寅:
 * [0:寅, 1:卯, 2:辰, 3:巳, 4:午, 5:未, 6:申, 7:酉, 8:戌, 9:亥, 10:子, 11:丑]
 *
 * Key calibrations vs default software tables:
 * - 太阳 in 午 is 庙 (日丽中天); 戌/亥/子/丑 are 陷
 * - 紫微 in 寅 is 庙; 酉 is 平
 * - 太阴 in 午 is 陷; 亥/子/丑 are 庙
 * - 巨门 in 丑 is 陷
 * - 擎羊 only enters 子/午/卯/酉 (陷) and 辰/戌/丑/未 (庙)
 * - 陀罗 only enters 寅/申/巳/亥 (陷) and 辰/戌/丑/未 (庙)
 */
export const QUANSHU_BRIGHTNESS: ZiweiBrightnessTable = {
  // 14 Major Stars (十四主星)
  紫微: ['庙', '旺', '得', '旺', '庙', '庙', '旺', '平', '得', '旺', '平', '庙'],
  天机: ['得', '旺', '利', '平', '庙', '陷', '得', '旺', '利', '平', '庙', '陷'],
  太阳: ['旺', '庙', '旺', '旺', '庙', '得', '得', '平', '陷', '陷', '陷', '陷'],
  武曲: ['得', '利', '庙', '平', '旺', '庙', '得', '利', '庙', '平', '旺', '庙'],
  天同: ['利', '平', '平', '庙', '陷', '不', '旺', '平', '平', '庙', '旺', '不'],
  廉贞: ['庙', '平', '利', '陷', '平', '利', '庙', '平', '利', '陷', '平', '利'],
  天府: ['庙', '得', '庙', '得', '旺', '庙', '得', '旺', '庙', '得', '庙', '庙'],
  太阴: ['旺', '陷', '陷', '陷', '陷', '不', '利', '旺', '旺', '庙', '庙', '庙'],
  贪狼: ['平', '利', '庙', '陷', '旺', '庙', '平', '利', '庙', '陷', '旺', '庙'],
  巨门: ['庙', '庙', '陷', '旺', '旺', '不', '庙', '庙', '陷', '旺', '旺', '陷'],
  天相: ['庙', '陷', '得', '得', '庙', '得', '庙', '陷', '得', '得', '庙', '庙'],
  天梁: ['庙', '庙', '旺', '陷', '庙', '旺', '陷', '得', '旺', '陷', '庙', '旺'],
  七杀: ['庙', '旺', '庙', '平', '旺', '庙', '庙', '旺', '庙', '平', '旺', '庙'],
  破军: ['得', '陷', '旺', '平', '庙', '旺', '得', '陷', '旺', '平', '庙', '旺'],
  // 6 Key Minor / Malefic Stars with Brightness (文昌/文曲/火星/铃星/擎羊/陀罗)
  文昌: ['陷', '利', '得', '庙', '陷', '利', '得', '庙', '陷', '利', '得', '庙'],
  文曲: ['平', '旺', '得', '庙', '陷', '旺', '得', '庙', '陷', '旺', '得', '庙'],
  火星: ['庙', '利', '陷', '得', '庙', '利', '陷', '得', '庙', '利', '陷', '得'],
  铃星: ['庙', '利', '陷', '得', '庙', '利', '陷', '得', '庙', '利', '陷', '得'],
  擎羊: ['', '陷', '庙', '', '陷', '庙', '', '陷', '庙', '', '陷', '庙'],
  陀罗: ['陷', '', '庙', '陷', '', '庙', '陷', '', '庙', '陷', '', '庙'],
};

/**
 * Standard orthodox Ziwei Doushu configuration for iztro.
 * - yearDivide: 'normal' (正月初一换年, NOT 立春)
 * - horoscopeDivide: 'normal' (流年按正月初一分界)
 * - dayDivide: 'forward' (晚子时 23:00-23:59 进日算次日早子)
 * - brightness: 《紫微斗数全书》 calibrated table
 */
export const ZIWEI_ASTRO_CONFIG: ZiweiAstroConfig = {
  language: 'zh-CN',
  yearDivide: 'normal',
  horoscopeDivide: 'normal',
  ageDivide: 'normal',
  dayDivide: 'forward',
  algorithm: 'default',
  brightness: QUANSHU_BRIGHTNESS,
};

export interface ShichenInfo {
  timeIndex: number;
  label: string;
  earthlyBranch: string;
  timeRange: string;
  isEarlyZi: boolean;
  isLateZi: boolean;
}

export const SHICHEN_TABLE: readonly ShichenInfo[] = [
  { timeIndex: 0, label: '早子时', earthlyBranch: '子', timeRange: '00:00~00:59', isEarlyZi: true, isLateZi: false },
  { timeIndex: 1, label: '丑时', earthlyBranch: '丑', timeRange: '01:00~02:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 2, label: '寅时', earthlyBranch: '寅', timeRange: '03:00~04:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 3, label: '卯时', earthlyBranch: '卯', timeRange: '05:00~06:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 4, label: '辰时', earthlyBranch: '辰', timeRange: '07:00~08:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 5, label: '巳时', earthlyBranch: '巳', timeRange: '09:00~10:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 6, label: '午时', earthlyBranch: '午', timeRange: '11:00~12:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 7, label: '未时', earthlyBranch: '未', timeRange: '13:00~14:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 8, label: '申时', earthlyBranch: '申', timeRange: '15:00~16:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 9, label: '酉时', earthlyBranch: '酉', timeRange: '17:00~18:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 10, label: '戌时', earthlyBranch: '戌', timeRange: '19:00~20:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 11, label: '亥时', earthlyBranch: '亥', timeRange: '21:00~22:59', isEarlyZi: false, isLateZi: false },
  { timeIndex: 12, label: '晚子时', earthlyBranch: '子', timeRange: '23:00~23:59', isEarlyZi: false, isLateZi: true },
] as const;

const SHICHEN_ALIASES: Record<string, number> = {
  '0': 0,
  早子: 0,
  早子时: 0,
  子: 0,
  子时: 0,
  '1': 1,
  丑: 1,
  丑时: 1,
  '2': 2,
  寅: 2,
  寅时: 2,
  '3': 3,
  卯: 3,
  卯时: 3,
  '4': 4,
  辰: 4,
  辰时: 4,
  '5': 5,
  巳: 5,
  巳时: 5,
  '6': 6,
  午: 6,
  午时: 6,
  '7': 7,
  未: 7,
  未时: 7,
  '8': 8,
  申: 8,
  申时: 8,
  '9': 9,
  酉: 9,
  酉时: 9,
  '10': 10,
  戌: 10,
  戌时: 10,
  '11': 11,
  亥: 11,
  亥时: 11,
  '12': 12,
  晚子: 12,
  晚子时: 12,
  夜子: 12,
  夜子时: 12,
};

/**
 * Convert a 24-hour clock hour (0-23) into iztro timeIndex (0-12).
 * 00:00-00:59 -> 0 (早子时), 23:00-23:59 -> 12 (晚子时).
 */
export function clockHourToTimeIndex(clockHour: number): number {
  if (!Number.isInteger(clockHour) || clockHour < 0 || clockHour > 23) {
    throw new Error(`Invalid 24-hour clock value "${clockHour}". Expected an integer 0-23.`);
  }
  if (clockHour === 0) return 0;
  if (clockHour === 23) return 12;
  return Math.floor((clockHour + 1) / 2);
}

/**
 * Normalize numeric timeIndex (0-12) or Chinese shichen label (e.g., "午", "早子", "晚子")
 * into a validated ShichenInfo object.
 */
export function normalizeTimeIndex(input: number | string): ShichenInfo {
  let idx: number | undefined;
  if (typeof input === 'number') {
    if (Number.isInteger(input) && input >= 0 && input <= 12) {
      idx = input;
    }
  } else {
    const trimmed = input.trim();
    if (/^\d+$/.test(trimmed)) {
      const parsed = Number.parseInt(trimmed, 10);
      if (parsed >= 0 && parsed <= 12) {
        idx = parsed;
      }
    } else {
      idx = SHICHEN_ALIASES[trimmed];
    }
  }

  if (idx === undefined) {
    throw new Error(
      `Invalid shichen/timeIndex "${input}". Expected integer 0-12 (0=早子, 1=丑, ..., 6=午, ..., 11=亥, 12=晚子) or Chinese shichen name.`,
    );
  }

  const info = SHICHEN_TABLE[idx];
  if (!info) {
    throw new Error(`Shichen index out of range: ${idx}`);
  }
  return info;
}

export interface ChinaDstWindow {
  year: number;
  start: string;
  end: string;
}

/**
 * Official historical Daylight Saving Time windows in Mainland China (1986-1991).
 */
export const CHINA_DST_WINDOWS: readonly ChinaDstWindow[] = [
  { year: 1986, start: '1986-05-04', end: '1986-09-14' },
  { year: 1987, start: '1987-04-12', end: '1987-09-13' },
  { year: 1988, start: '1988-04-10', end: '1988-09-11' },
  { year: 1989, start: '1989-04-16', end: '1989-09-17' },
  { year: 1990, start: '1990-04-15', end: '1990-09-16' },
  { year: 1991, start: '1991-04-14', end: '1991-09-15' },
] as const;

export interface CalendarWarning {
  code: 'CHINA_DST_1986_1991' | 'EARLY_ZI_BOUNDARY' | 'LATE_ZI_DAY_ROLLOVER';
  severity: 'warn' | 'info';
  message: string;
  details?: Record<string, string | number | boolean>;
}

/**
 * Parse and validate an ISO solar date string (YYYY-MM-DD or YYYY-M-D).
 * Returns canonical zero-padded YYYY-MM-DD.
 */
export function normalizeIsoDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dateStr.trim());
  if (!match) {
    throw new Error(`Invalid date format "${dateStr}". Expected YYYY-MM-DD.`);
  }
  const year = Number.parseInt(match[1] ?? '', 10);
  const month = Number.parseInt(match[2] ?? '', 10);
  const day = Number.parseInt(match[3] ?? '', 10);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date "${dateStr}".`);
  }
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

/**
 * Check whether a solar birth date falls inside Mainland China's 1986-1991 DST period.
 */
export function detectChinaDstWindow(solarDate: string): ChinaDstWindow | null {
  const normalized = normalizeIsoDate(solarDate);
  for (const win of CHINA_DST_WINDOWS) {
    if (normalized >= win.start && normalized <= win.end) {
      return win;
    }
  }
  return null;
}

/**
 * Collect deterministic calendar warnings for birth date & shichen boundaries.
 */
export function evaluateCalendarWarnings(
  solarDate: string,
  shichen: ShichenInfo,
  calendarType: 'solar' | 'lunar' = 'solar',
): CalendarWarning[] {
  const warnings: CalendarWarning[] = [];

  if (calendarType === 'solar') {
    const dstWindow = detectChinaDstWindow(solarDate);
    if (dstWindow) {
      warnings.push({
        code: 'CHINA_DST_1986_1991',
        severity: 'warn',
        message: `出生公历日期 ${normalizeIsoDate(solarDate)} 落在中国大陆 ${dstWindow.year} 年夏令时期间（${dstWindow.start} 至 ${dstWindow.end}）。当时钟表时间比标准北京时间快 1 小时，若记录的是当时钟表时间，请减 1 小时后再核对时辰（可能跨时辰换盘）。`,
        details: {
          dstYear: dstWindow.year,
          dstStart: dstWindow.start,
          dstEnd: dstWindow.end,
        },
      });
    }
  }

  if (shichen.isEarlyZi) {
    warnings.push({
      code: 'EARLY_ZI_BOUNDARY',
      severity: 'info',
      message: '当前按早子时（00:00–00:59，当日日期）排盘；若实际出生在 23:00–23:59，请改用晚子时（timeIndex=12）。',
      details: { timeIndex: 0 },
    });
  } else if (shichen.isLateZi) {
    warnings.push({
      code: 'LATE_ZI_DAY_ROLLOVER',
      severity: 'info',
      message: '当前按晚子时（23:00–23:59）排盘，依紫微斗数通例（dayDivide=forward）按次日子时入盘，已与早子时（timeIndex=0）严格区分。',
      details: { timeIndex: 12 },
    });
  }

  return warnings;
}
