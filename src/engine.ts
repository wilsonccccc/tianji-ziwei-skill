import { astro } from 'iztro';
import {
  ENGINE_IDENTIFIER,
  ONLINE_APP_URL,
  ZIWEI_ASTRO_CONFIG,
  evaluateCalendarWarnings,
  normalizeIsoDate,
  normalizeTimeIndex,
  type CalendarWarning,
} from './calendar.js';

type IztroAstrolabe = ReturnType<typeof astro.withOptions>;
type IztroPalace = IztroAstrolabe['palaces'][number];
type IztroStar = IztroPalace['majorStars'][number];
type IztroGender = Parameters<typeof astro.withOptions>[0]['gender'];

export type GenderInput = 'male' | 'female' | '男' | '女';

export interface ZiweiChartInput {
  /** Birth date in YYYY-MM-DD (solar by default) */
  date: string;
  /** Shichen index 0-12 (0=早子, 1=丑, ..., 6=午, ..., 11=亥, 12=晚子) or Chinese shichen name */
  timeIndex: number | string;
  /** Biological gender for decadal direction */
  gender: GenderInput;
  /** Calendar type of input date (default: 'solar') */
  calendarType?: 'solar' | 'lunar';
  /** Whether the lunar birth month is a leap month (only used when calendarType='lunar') */
  isLeapMonth?: boolean;
  /** Whether to split leap lunar month at day 15 (default: true) */
  fixLeap?: boolean;
  /** Target calendar years for decadal + yearly 3-layer overlay (default: [currentYear]) */
  targetYears?: number[];
}

export interface StarEntry {
  name: string;
  brightness: string;
  mutagen?: string;
}

export interface BorrowedStarsEntry {
  fromPalace: string;
  fromBranch: string;
  stars: StarEntry[];
}

export interface NatalPalace {
  index: number;
  name: string;
  heavenlyStem: string;
  earthlyBranch: string;
  isBodyPalace: boolean;
  isOriginalPalace: boolean;
  decadalRange: [number, number];
  isEmptyPalace: boolean;
  majorStars: StarEntry[];
  borrowedStars: BorrowedStarsEntry | null;
  auspiciousStars: StarEntry[];
  maleficStars: StarEntry[];
  keyAdjectiveStars: string[];
  changsheng12: string;
  boshi12: string;
  surrounded: {
    oppositeBranch: string;
    wealthBranch: string;
    careerBranch: string;
  };
}

export interface SihuaLocation {
  type: '禄' | '权' | '科' | '忌';
  star: string;
  earthlyBranch: string;
  natalPalace: string;
  decadalPalace?: string;
  yearlyPalace?: string;
  oppositeYearlyPalace?: string;
}

export interface SihuaBundle {
  lu: SihuaLocation | null;
  quan: SihuaLocation | null;
  ke: SihuaLocation | null;
  ji: SihuaLocation | null;
}

export interface DecadalSummary {
  index: number;
  palaceName: string;
  heavenlyStem: string;
  earthlyBranch: string;
  ageRange: [number, number];
}

export interface SihuaHit {
  layer: '生年' | '大限' | '流年';
  type: '禄' | '权' | '科' | '忌';
  star: string;
}

export interface YearlyOverlayPalace {
  index: number;
  heavenlyStem: string;
  earthlyBranch: string;
  yearlyPalace: string;
  decadalPalace: string;
  natalPalace: string;
  isEmptyPalace: boolean;
  majorStars: StarEntry[];
  borrowedStars: BorrowedStarsEntry | null;
  yearlyStars: string[];
  sihuaHits: SihuaHit[];
}

export interface OverlapHotspot {
  kind: 'DOUBLE_JI' | 'LU_JI_CLASH' | 'MULTI_SIHUA' | 'YEARLY_JI_IMPACT' | 'YEARLY_LU_BOOST';
  earthlyBranch: string;
  yearlyPalace: string;
  decadalPalace: string;
  natalPalace: string;
  oppositeYearlyPalace: string;
  sihuaHits: SihuaHit[];
  summary: string;
}

export interface YearlyHoroscopeOverlay {
  targetYear: number;
  nominalAge: number;
  decadal: {
    index: number;
    heavenlyStem: string;
    earthlyBranch: string;
    ganZhi: string;
    overlaidNatalPalace: string;
    ageRange: [number, number];
    sihua: SihuaBundle;
  };
  yearly: {
    index: number;
    heavenlyStem: string;
    earthlyBranch: string;
    ganZhi: string;
    overlaidNatalPalace: string;
    overlaidDecadalPalace: string;
    sihua: SihuaBundle;
    palaces: YearlyOverlayPalace[];
    overlapHotspots: OverlapHotspot[];
  };
}

export interface ZiweiThreeLayerChart {
  meta: {
    engine: string;
    onlineUrl: string;
    calendarRules: {
      yearDivide: 'normal';
      horoscopeDivide: 'normal';
      dayDivide: 'forward';
      brightnessStandard: string;
    };
    input: {
      date: string;
      calendarType: 'solar' | 'lunar';
      timeIndex: number;
      shichenLabel: string;
      timeRange: string;
      gender: '男' | '女';
      targetYears: number[];
    };
    calendarWarnings: CalendarWarning[];
  };
  natal: {
    solarDate: string;
    lunarDate: string;
    chineseDate: string;
    gender: string;
    time: string;
    timeRange: string;
    zodiac: string;
    sign: string;
    fiveElementsClass: string;
    soulStar: string;
    bodyStar: string;
    soulBranch: string;
    bodyBranch: string;
    sihua: SihuaBundle;
    palaces: NatalPalace[];
    decadals: DecadalSummary[];
  };
  horoscopes: YearlyHoroscopeOverlay[];
}

const AUSPICIOUS_MINOR_SET = new Set([
  '左辅',
  '右弼',
  '文昌',
  '文曲',
  '天魁',
  '天钺',
  '禄存',
  '天马',
]);

const MALEFIC_MINOR_SET = new Set([
  '擎羊',
  '陀罗',
  '火星',
  '铃星',
  '地空',
  '地劫',
]);

const KEY_ADJECTIVE_SET = new Set([
  '红鸾',
  '天喜',
  '天刑',
  '天姚',
  '孤辰',
  '寡宿',
  '咸池',
  '华盖',
  '阴煞',
  '解神',
  '天月',
  '天巫',
  '劫杀',
  '截空',
  '旬空',
  '天空',
]);

const SIHUA_TYPES: readonly ('禄' | '权' | '科' | '忌')[] = ['禄', '权', '科', '忌'] as const;

function normalizeGender(gender: GenderInput): '男' | '女' {
  const normalized = gender.trim().toLowerCase();
  if (normalized === 'male' || normalized === '男' || normalized === 'm') {
    return '男';
  }
  if (normalized === 'female' || normalized === '女' || normalized === 'f') {
    return '女';
  }
  throw new Error(`Invalid gender "${gender}". Expected male/female or 男/女.`);
}

function toStarEntry(star: IztroStar): StarEntry {
  const entry: StarEntry = {
    name: star.name,
    brightness: star.brightness ?? '',
  };
  if (star.mutagen) {
    entry.mutagen = star.mutagen;
  }
  return entry;
}

function locateStarPalace(
  palaces: IztroPalace[],
  starName: string,
): IztroPalace | undefined {
  return palaces.find((p) =>
    [...p.majorStars, ...p.minorStars].some((s) => s.name === starName),
  );
}

function buildSihuaBundle(
  mutagenStars: readonly string[],
  palaces: IztroPalace[],
  decadalNames?: readonly string[],
  yearlyNames?: readonly string[],
): SihuaBundle {
  const items: (SihuaLocation | null)[] = SIHUA_TYPES.map((type, idx) => {
    const starName = mutagenStars[idx];
    if (!starName) return null;
    const found = locateStarPalace(palaces, starName);
    if (!found) return null;

    const loc: SihuaLocation = {
      type,
      star: starName,
      earthlyBranch: found.earthlyBranch,
      natalPalace: found.name,
    };
    if (decadalNames) {
      loc.decadalPalace = decadalNames[found.index];
    }
    if (yearlyNames) {
      loc.yearlyPalace = yearlyNames[found.index];
      const oppIdx = (found.index + 6) % 12;
      loc.oppositeYearlyPalace = yearlyNames[oppIdx];
    }
    return loc;
  });

  return {
    lu: items[0] ?? null,
    quan: items[1] ?? null,
    ke: items[2] ?? null,
    ji: items[3] ?? null,
  };
}

function extractNatalSihua(palaces: IztroPalace[]): SihuaBundle {
  const result: SihuaBundle = { lu: null, quan: null, ke: null, ji: null };
  for (const palace of palaces) {
    for (const star of [...palace.majorStars, ...palace.minorStars]) {
      const m = star.mutagen;
      if (m === '禄' || m === '权' || m === '科' || m === '忌') {
        const loc: SihuaLocation = {
          type: m,
          star: star.name,
          earthlyBranch: palace.earthlyBranch,
          natalPalace: palace.name,
        };
        if (m === '禄') result.lu = loc;
        else if (m === '权') result.quan = loc;
        else if (m === '科') result.ke = loc;
        else if (m === '忌') result.ji = loc;
      }
    }
  }
  return result;
}

function buildOverlapHotspots(
  overlayPalaces: readonly YearlyOverlayPalace[],
): OverlapHotspot[] {
  const hotspots: OverlapHotspot[] = [];

  for (const p of overlayPalaces) {
    const opp = overlayPalaces[(p.index + 6) % 12];
    const oppositeYearlyPalace = opp ? opp.yearlyPalace : '';
    const jiHits = p.sihuaHits.filter((h) => h.type === '忌');
    const luHits = p.sihuaHits.filter((h) => h.type === '禄');
    const hasYearlyJi = jiHits.some((h) => h.layer === '流年');
    const hasYearlyLu = luHits.some((h) => h.layer === '流年');

    if (jiHits.length >= 2) {
      hotspots.push({
        kind: 'DOUBLE_JI',
        earthlyBranch: p.earthlyBranch,
        yearlyPalace: p.yearlyPalace,
        decadalPalace: p.decadalPalace,
        natalPalace: p.natalPalace,
        oppositeYearlyPalace,
        sihuaHits: p.sihuaHits,
        summary: `${p.earthlyBranch}宫（流年${p.yearlyPalace} / 大限${p.decadalPalace} / 本命${p.natalPalace}）叠${jiHits.map((h) => `${h.layer}${h.star}化忌`).join('+')}，并冲对宫流年${oppositeYearlyPalace}。`,
      });
    } else if (jiHits.length >= 1 && luHits.length >= 1) {
      hotspots.push({
        kind: 'LU_JI_CLASH',
        earthlyBranch: p.earthlyBranch,
        yearlyPalace: p.yearlyPalace,
        decadalPalace: p.decadalPalace,
        natalPalace: p.natalPalace,
        oppositeYearlyPalace,
        sihuaHits: p.sihuaHits,
        summary: `${p.earthlyBranch}宫（流年${p.yearlyPalace} / 大限${p.decadalPalace} / 本命${p.natalPalace}）禄忌交会（${p.sihuaHits.map((h) => `${h.layer}${h.star}化${h.type}`).join('、')}），吉凶并见且牵动对宫流年${oppositeYearlyPalace}。`,
      });
    } else if (hasYearlyJi) {
      hotspots.push({
        kind: 'YEARLY_JI_IMPACT',
        earthlyBranch: p.earthlyBranch,
        yearlyPalace: p.yearlyPalace,
        decadalPalace: p.decadalPalace,
        natalPalace: p.natalPalace,
        oppositeYearlyPalace,
        sihuaHits: p.sihuaHits,
        summary: `流年化忌入${p.earthlyBranch}宫（流年${p.yearlyPalace} / 大限${p.decadalPalace} / 本命${p.natalPalace}），直冲对宫流年${oppositeYearlyPalace}。`,
      });
    } else if (p.sihuaHits.length >= 2) {
      hotspots.push({
        kind: 'MULTI_SIHUA',
        earthlyBranch: p.earthlyBranch,
        yearlyPalace: p.yearlyPalace,
        decadalPalace: p.decadalPalace,
        natalPalace: p.natalPalace,
        oppositeYearlyPalace,
        sihuaHits: p.sihuaHits,
        summary: `${p.earthlyBranch}宫（流年${p.yearlyPalace} / 大限${p.decadalPalace} / 本命${p.natalPalace}）多化汇聚（${p.sihuaHits.map((h) => `${h.layer}${h.star}化${h.type}`).join('、')}）。`,
      });
    } else if (hasYearlyLu) {
      hotspots.push({
        kind: 'YEARLY_LU_BOOST',
        earthlyBranch: p.earthlyBranch,
        yearlyPalace: p.yearlyPalace,
        decadalPalace: p.decadalPalace,
        natalPalace: p.natalPalace,
        oppositeYearlyPalace,
        sihuaHits: p.sihuaHits,
        summary: `流年化禄入${p.earthlyBranch}宫（流年${p.yearlyPalace} / 大限${p.decadalPalace} / 本命${p.natalPalace}），为该年核心增益落点。`,
      });
    }
  }

  return hotspots;
}

/**
 * Compute a lossless 3-layer Ziwei Doushu chart (Natal + Decadal + Yearly 12-palace overlays).
 */
export function computeZiweiChart(input: ZiweiChartInput): ZiweiThreeLayerChart {
  const calendarType = input.calendarType ?? 'solar';
  const normalizedDate = normalizeIsoDate(input.date);
  const shichen = normalizeTimeIndex(input.timeIndex);
  const gender = normalizeGender(input.gender);
  const currentYear = new Date().getFullYear();
  const targetYears =
    input.targetYears && input.targetYears.length > 0
      ? [...new Set(input.targetYears)].sort((a, b) => a - b)
      : [currentYear];

  for (const year of targetYears) {
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      throw new Error(`Invalid target year "${year}". Expected an integer between 1900 and 2100.`);
    }
  }

  const calendarWarnings = evaluateCalendarWarnings(normalizedDate, shichen, calendarType);

  const astrolabe = astro.withOptions({
    type: calendarType,
    dateStr: normalizedDate,
    timeIndex: shichen.timeIndex,
    gender: gender as IztroGender,
    isLeapMonth: input.isLeapMonth ?? false,
    fixLeap: input.fixLeap ?? true,
    language: 'zh-CN',
    config: ZIWEI_ASTRO_CONFIG,
  });

  const rawPalaces = astrolabe.palaces;
  const natalSihua = extractNatalSihua(rawPalaces);

  const natalPalaces: NatalPalace[] = rawPalaces.map((p) => {
    const majorStars = p.majorStars.map(toStarEntry);
    const isEmptyPalace = majorStars.length === 0;
    const opp = rawPalaces[(p.index + 6) % 12];
    const wealth = rawPalaces[(p.index + 8) % 12];
    const career = rawPalaces[(p.index + 4) % 12];

    const borrowedStars: BorrowedStarsEntry | null =
      isEmptyPalace && opp
        ? {
            fromPalace: opp.name,
            fromBranch: opp.earthlyBranch,
            stars: opp.majorStars.map(toStarEntry),
          }
        : null;

    const auspiciousStars = p.minorStars
      .filter((s) => AUSPICIOUS_MINOR_SET.has(s.name))
      .map(toStarEntry);
    const maleficStars = p.minorStars
      .filter((s) => MALEFIC_MINOR_SET.has(s.name))
      .map(toStarEntry);
    const keyAdjectiveStars = p.adjectiveStars
      .filter((s) => KEY_ADJECTIVE_SET.has(s.name))
      .map((s) => s.name);

    return {
      index: p.index,
      name: p.name,
      heavenlyStem: p.heavenlyStem,
      earthlyBranch: p.earthlyBranch,
      isBodyPalace: p.isBodyPalace,
      isOriginalPalace: p.isOriginalPalace,
      decadalRange: [p.decadal.range[0], p.decadal.range[1]],
      isEmptyPalace,
      majorStars,
      borrowedStars,
      auspiciousStars,
      maleficStars,
      keyAdjectiveStars,
      changsheng12: p.changsheng12,
      boshi12: p.boshi12,
      surrounded: {
        oppositeBranch: opp ? opp.earthlyBranch : '',
        wealthBranch: wealth ? wealth.earthlyBranch : '',
        careerBranch: career ? career.earthlyBranch : '',
      },
    };
  });

  const decadals: DecadalSummary[] = [...rawPalaces]
    .sort((a, b) => a.decadal.range[0] - b.decadal.range[0])
    .map((p) => ({
      index: p.index,
      palaceName: p.name,
      heavenlyStem: p.decadal.heavenlyStem,
      earthlyBranch: p.decadal.earthlyBranch,
      ageRange: [p.decadal.range[0], p.decadal.range[1]],
    }));

  const horoscopes: YearlyHoroscopeOverlay[] = targetYears.map((targetYear) => {
    // Mid-year anchor (June 15) guarantees strict membership in lunar year `targetYear`
    // under horoscopeDivide: 'normal' (正月初一分界).
    const h = astrolabe.horoscope(`${targetYear}-06-15`, 6);
    const decadalIndex = h.decadal.index;
    const yearlyIndex = h.yearly.index;
    const decadalNatalPalace = rawPalaces[decadalIndex];
    const yearlyNatalPalace = rawPalaces[yearlyIndex];

    const decadalPalaceNames = h.decadal.palaceNames;
    const yearlyPalaceNames = h.yearly.palaceNames;

    const decadalSihua = buildSihuaBundle(
      h.decadal.mutagen,
      rawPalaces,
      decadalPalaceNames,
      yearlyPalaceNames,
    );
    const yearlySihua = buildSihuaBundle(
      h.yearly.mutagen,
      rawPalaces,
      decadalPalaceNames,
      yearlyPalaceNames,
    );

    // Map every star to its active sihua hits across all 3 layers
    const sihuaByBranch = new Map<string, SihuaHit[]>();
    const addBundleHits = (layer: '生年' | '大限' | '流年', bundle: SihuaBundle): void => {
      for (const item of [bundle.lu, bundle.quan, bundle.ke, bundle.ji]) {
        if (!item) continue;
        const list = sihuaByBranch.get(item.earthlyBranch) ?? [];
        list.push({ layer, type: item.type, star: item.star });
        sihuaByBranch.set(item.earthlyBranch, list);
      }
    };
    addBundleHits('生年', natalSihua);
    addBundleHits('大限', decadalSihua);
    addBundleHits('流年', yearlySihua);

    const overlayPalaces: YearlyOverlayPalace[] = natalPalaces.map((np) => {
      const yearlyStarsForPalace = h.yearly.stars?.[np.index]?.map((s) => s.name) ?? [];
      return {
        index: np.index,
        heavenlyStem: np.heavenlyStem,
        earthlyBranch: np.earthlyBranch,
        yearlyPalace: yearlyPalaceNames[np.index] ?? '',
        decadalPalace: decadalPalaceNames[np.index] ?? '',
        natalPalace: np.name,
        isEmptyPalace: np.isEmptyPalace,
        majorStars: np.majorStars,
        borrowedStars: np.borrowedStars,
        yearlyStars: yearlyStarsForPalace,
        sihuaHits: sihuaByBranch.get(np.earthlyBranch) ?? [],
      };
    });

    const overlapHotspots = buildOverlapHotspots(overlayPalaces);

    return {
      targetYear,
      nominalAge: h.age.nominalAge,
      decadal: {
        index: decadalIndex,
        heavenlyStem: h.decadal.heavenlyStem,
        earthlyBranch: h.decadal.earthlyBranch,
        ganZhi: `${h.decadal.heavenlyStem}${h.decadal.earthlyBranch}`,
        overlaidNatalPalace: decadalNatalPalace?.name ?? '',
        ageRange: decadalNatalPalace
          ? [decadalNatalPalace.decadal.range[0], decadalNatalPalace.decadal.range[1]]
          : [0, 0],
        sihua: decadalSihua,
      },
      yearly: {
        index: yearlyIndex,
        heavenlyStem: h.yearly.heavenlyStem,
        earthlyBranch: h.yearly.earthlyBranch,
        ganZhi: `${h.yearly.heavenlyStem}${h.yearly.earthlyBranch}`,
        overlaidNatalPalace: yearlyNatalPalace?.name ?? '',
        overlaidDecadalPalace: decadalPalaceNames[yearlyIndex] ?? '',
        sihua: yearlySihua,
        palaces: overlayPalaces,
        overlapHotspots,
      },
    };
  });

  return {
    meta: {
      engine: ENGINE_IDENTIFIER,
      onlineUrl: ONLINE_APP_URL,
      calendarRules: {
        yearDivide: 'normal',
        horoscopeDivide: 'normal',
        dayDivide: 'forward',
        brightnessStandard: '紫微斗数全书校订表',
      },
      input: {
        date: normalizedDate,
        calendarType,
        timeIndex: shichen.timeIndex,
        shichenLabel: shichen.label,
        timeRange: shichen.timeRange,
        gender,
        targetYears,
      },
      calendarWarnings,
    },
    natal: {
      solarDate: astrolabe.solarDate,
      lunarDate: astrolabe.lunarDate,
      chineseDate: astrolabe.chineseDate,
      gender: astrolabe.gender,
      time: astrolabe.time,
      timeRange: astrolabe.timeRange,
      zodiac: astrolabe.zodiac,
      sign: astrolabe.sign,
      fiveElementsClass: astrolabe.fiveElementsClass,
      soulStar: astrolabe.soul,
      bodyStar: astrolabe.body,
      soulBranch: astrolabe.earthlyBranchOfSoulPalace,
      bodyBranch: astrolabe.earthlyBranchOfBodyPalace,
      sihua: natalSihua,
      palaces: natalPalaces,
      decadals,
    },
    horoscopes,
  };
}
