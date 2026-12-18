import { describe, expect, it } from 'vitest';
import {
  HEXAGRAM_MATRIX,
  ONLINE_APP_URL,
  QUANSHU_BRIGHTNESS,
  TRIGRAM_TABLE,
  clockHourToTimeIndex,
  computeZiweiChart,
  detectChinaDstWindow,
  lookupYangzhaiHexagram,
  normalizeTimeIndex,
  type TrigramName,
} from '../src/index.js';

describe('Calendar rules & normalization', () => {
  it('enforces 正月初一换年 (yearDivide: normal) between 立春 and Lunar New Year (1999-02-11)', () => {
    // 1999 立春 was Feb 4, 1999; 1999 正月初一 was Feb 16, 1999.
    // Under orthodox Ziwei (正月初一换年), 1999-02-11 is still 戊寅年 (1998 Tiger), NOT 己卯年 (1999 Rabbit).
    const chart = computeZiweiChart({
      date: '1999-02-11',
      timeIndex: 6,
      gender: 'male',
      targetYears: [2026],
    });

    expect(chart.meta.calendarRules.yearDivide).toBe('normal');
    expect(chart.meta.calendarRules.horoscopeDivide).toBe('normal');
    expect(chart.meta.onlineUrl).toBe(ONLINE_APP_URL);
    expect(chart.natal.chineseDate.startsWith('戊寅')).toBe(true);
    expect(chart.natal.zodiac).toBe('虎');
    expect(chart.natal.lunarDate).toContain('一九九八年腊月廿六');
  });

  it('distinguishes Early-Zi (0) vs Late-Zi (12) on 1990-05-15 with distinct lunar dates & charts', () => {
    const earlyZi = computeZiweiChart({
      date: '1990-05-15',
      timeIndex: 0,
      gender: 'male',
      targetYears: [2026],
    });
    const lateZi = computeZiweiChart({
      date: '1990-05-15',
      timeIndex: 12,
      gender: 'male',
      targetYears: [2026],
    });

    expect(earlyZi.meta.input.timeIndex).toBe(0);
    expect(earlyZi.meta.input.shichenLabel).toBe('早子时');
    expect(lateZi.meta.input.timeIndex).toBe(12);
    expect(lateZi.meta.input.shichenLabel).toBe('晚子时');

    // Early-Zi stays on 1990-05-15 (农历四月廿一); Late-Zi rolls forward to 1990-05-16 (农历四月廿二)
    expect(earlyZi.natal.lunarDate).not.toBe(lateZi.natal.lunarDate);
    expect(earlyZi.natal.lunarDate).toContain('廿一');
    expect(lateZi.natal.lunarDate).toContain('廿二');

    // Because lunar day shifts from 21 to 22, Ziwei major star positions differ between Early-Zi and Late-Zi
    const earlyZiweiBranch = earlyZi.natal.palaces.find((p) =>
      p.majorStars.some((s) => s.name === '紫微'),
    )?.earthlyBranch;
    const lateZiweiBranch = lateZi.natal.palaces.find((p) =>
      p.majorStars.some((s) => s.name === '紫微'),
    )?.earthlyBranch;
    expect(earlyZiweiBranch).toBeTruthy();
    expect(lateZiweiBranch).toBeTruthy();
    expect(earlyZiweiBranch).not.toBe(lateZiweiBranch);

    // Boundary warnings are emitted for both
    expect(earlyZi.meta.calendarWarnings.some((w) => w.code === 'EARLY_ZI_BOUNDARY')).toBe(true);
    expect(lateZi.meta.calendarWarnings.some((w) => w.code === 'LATE_ZI_DAY_ROLLOVER')).toBe(true);
  });

  it('triggers explicit China 1986-1991 DST warning on 1990-05-15 and stays silent outside DST windows', () => {
    const dstWindow = detectChinaDstWindow('1990-05-15');
    expect(dstWindow).toEqual({ year: 1990, start: '1990-04-15', end: '1990-09-16' });

    const chartWithDst = computeZiweiChart({
      date: '1990-05-15',
      timeIndex: 2,
      gender: 'male',
      targetYears: [2026],
    });
    const dstWarning = chartWithDst.meta.calendarWarnings.find(
      (w) => w.code === 'CHINA_DST_1986_1991',
    );
    expect(dstWarning).toBeDefined();
    expect(dstWarning?.severity).toBe('warn');
    expect(dstWarning?.message).toContain('夏令时');

    expect(detectChinaDstWindow('1990-10-01')).toBeNull();
    expect(detectChinaDstWindow('1997-01-21')).toBeNull();

    const chartNoDst = computeZiweiChart({
      date: '1997-01-21',
      timeIndex: 6,
      gender: 'female',
      targetYears: [2026],
    });
    expect(
      chartNoDst.meta.calendarWarnings.some((w) => w.code === 'CHINA_DST_1986_1991'),
    ).toBe(false);
  });

  it('maps 24h clock hours and Chinese shichen labels accurately', () => {
    expect(clockHourToTimeIndex(0)).toBe(0);
    expect(clockHourToTimeIndex(1)).toBe(1);
    expect(clockHourToTimeIndex(4)).toBe(2);
    expect(clockHourToTimeIndex(12)).toBe(6);
    expect(clockHourToTimeIndex(23)).toBe(12);

    expect(normalizeTimeIndex('午').timeIndex).toBe(6);
    expect(normalizeTimeIndex('早子').timeIndex).toBe(0);
    expect(normalizeTimeIndex('晚子').timeIndex).toBe(12);
    expect(normalizeTimeIndex(2).label).toBe('寅时');
  });

  it('applies calibrated 《紫微斗数全书》 brightness table (e.g., 太阳午庙, 戌亥子丑陷)', () => {
    // Index order: [0:寅, 1:卯, 2:辰, 3:巳, 4:午, 5:未, 6:申, 7:酉, 8:戌, 9:亥, 10:子, 11:丑]
    expect(QUANSHU_BRIGHTNESS['太阳']?.[4]).toBe('庙');
    expect(QUANSHU_BRIGHTNESS['太阳']?.[8]).toBe('陷');
    expect(QUANSHU_BRIGHTNESS['太阳']?.[10]).toBe('陷');
    expect(QUANSHU_BRIGHTNESS['紫微']?.[0]).toBe('庙');
    expect(QUANSHU_BRIGHTNESS['太阴']?.[4]).toBe('陷');
  });
});

describe('3-layer Ziwei Doushu overlay engine', () => {
  it('computes full 2026 (丙午) & 2027 (丁未) 12-palace overlays for 1997-01-21 午女', () => {
    const chart = computeZiweiChart({
      date: '1997-01-21',
      timeIndex: 6,
      gender: 'female',
      targetYears: [2026, 2027],
    });

    // 1997-01-21 is before 1997 Lunar New Year (Feb 7, 1997), so natal year is 丙子年 (鼠)
    expect(chart.natal.chineseDate.startsWith('丙子')).toBe(true);
    expect(chart.natal.palaces).toHaveLength(12);
    expect(chart.natal.decadals).toHaveLength(12);
    expect(chart.natal.sihua.lu?.star).toBe('天同');
    expect(chart.natal.sihua.ji?.star).toBe('廉贞');

    // 紫微在寅 layout has calibrated 紫微庙 in 寅 and 太阳陷 in 亥
    const yinPalace = chart.natal.palaces.find((p) => p.earthlyBranch === '寅');
    const haiPalace = chart.natal.palaces.find((p) => p.earthlyBranch === '亥');
    expect(yinPalace?.majorStars.find((s) => s.name === '紫微')?.brightness).toBe('庙');
    expect(haiPalace?.majorStars.find((s) => s.name === '太阳')?.brightness).toBe('陷');

    expect(chart.horoscopes).toHaveLength(2);
    const [h2026, h2027] = chart.horoscopes;
    expect(h2026?.targetYear).toBe(2026);
    expect(h2026?.yearly.ganZhi).toBe('丙午');
    expect(h2026?.yearly.palaces).toHaveLength(12);
    expect(h2026?.yearly.sihua.lu?.star).toBe('天同');
    expect(h2026?.yearly.sihua.ji?.star).toBe('廉贞');

    expect(h2027?.targetYear).toBe(2027);
    expect(h2027?.yearly.ganZhi).toBe('丁未');
    expect(h2027?.yearly.palaces).toHaveLength(12);
    expect(h2027?.yearly.sihua.lu?.star).toBe('太阴');
    expect(h2027?.yearly.sihua.ji?.star).toBe('巨门');

    // Every yearly palace name appears uniquely across the 12 overlaid palaces
    for (const h of chart.horoscopes) {
      const yearlyNames = new Set(h.yearly.palaces.map((p) => p.yearlyPalace));
      const natalNames = new Set(h.yearly.palaces.map((p) => p.natalPalace));
      const decadalNames = new Set(h.yearly.palaces.map((p) => p.decadalPalace));
      expect(yearlyNames.size).toBe(12);
      expect(natalNames.size).toBe(12);
      expect(decadalNames.size).toBe(12);
      expect(h.yearly.overlapHotspots.length).toBeGreaterThan(0);
    }
  });

  it('computes full 2026 & 2027 12-palace overlays for 1990-05-15 寅男', () => {
    const chart = computeZiweiChart({
      date: '1990-05-15',
      timeIndex: 2,
      gender: 'male',
      targetYears: [2026, 2027],
    });

    expect(chart.natal.chineseDate.startsWith('庚午')).toBe(true);
    expect(chart.natal.palaces).toHaveLength(12);
    expect(chart.natal.sihua.lu?.star).toBe('太阳');
    expect(chart.natal.sihua.ji?.star).toBe('天同');

    // Empty palaces (命宫 in 卯, 夫妻 in 丑) must borrow opposite palace major stars
    const emptyPalaces = chart.natal.palaces.filter((p) => p.isEmptyPalace);
    expect(emptyPalaces.length).toBe(2);
    const mingPalace = chart.natal.palaces.find((p) => p.name === '命宫');
    expect(mingPalace?.isEmptyPalace).toBe(true);
    expect(mingPalace?.borrowedStars?.fromPalace).toBe('迁移');
    expect(mingPalace?.borrowedStars?.stars.map((s) => s.name)).toEqual(['天机', '巨门']);

    expect(chart.horoscopes).toHaveLength(2);
    const [h2026, h2027] = chart.horoscopes;
    expect(h2026?.yearly.ganZhi).toBe('丙午');
    expect(h2026?.yearly.palaces).toHaveLength(12);
    expect(h2026?.decadal.ageRange[0]).toBeLessThanOrEqual(h2026?.nominalAge ?? 0);
    expect(h2026?.decadal.ageRange[1]).toBeGreaterThanOrEqual(h2026?.nominalAge ?? 0);

    expect(h2027?.yearly.ganZhi).toBe('丁未');
    expect(h2027?.yearly.palaces).toHaveLength(12);
    expect(h2027?.yearly.overlapHotspots.length).toBeGreaterThan(0);
  });
});

describe('Tianji Yangzhai 64-hexagram lookup', () => {
  it('resolves 二女 + 正南 -> 离为火 (归位, 午宫)', () => {
    const res = lookupYangzhaiHexagram('二女', '正南');
    expect(res.meta.onlineUrl).toBe(ONLINE_APP_URL);
    expect(res.roleTrigram.trigram).toBe('离');
    expect(res.directionTrigram.trigram).toBe('离');
    expect(res.hexagram.number).toBe(30);
    expect(res.hexagram.name).toBe('离为火');
    expect(res.isProperPosition).toBe(true);
    expect(res.spatialZiweiCrossRef.earthlyBranches).toEqual(['午']);
    expect(res.spatialZiweiCrossRef.primaryBranch).toBe('午');
  });

  it('resolves classic 《天纪》 non-proper combinations accurately', () => {
    const tai = lookupYangzhaiHexagram('母', '西北');
    expect(tai.hexagram.name).toBe('地天泰');
    expect(tai.hexagram.number).toBe(11);
    expect(tai.isProperPosition).toBe(false);
    expect(tai.spatialZiweiCrossRef.earthlyBranches).toEqual(['戌', '亥']);

    const pi = lookupYangzhaiHexagram('父', '西南');
    expect(pi.hexagram.name).toBe('天地否');
    expect(pi.hexagram.number).toBe(12);
    expect(pi.isProperPosition).toBe(false);

    const xiaoxu = lookupYangzhaiHexagram('长女', '西北');
    expect(xiaoxu.hexagram.name).toBe('风天小畜');
    expect(xiaoxu.hexagram.number).toBe(9);
    expect(xiaoxu.isProperPosition).toBe(false);

    const ge = lookupYangzhaiHexagram('少女', '正南');
    expect(ge.hexagram.name).toBe('泽火革');
    expect(ge.hexagram.number).toBe(49);
    expect(ge.isProperPosition).toBe(false);
    expect(ge.spatialZiweiCrossRef.primaryBranch).toBe('午');

    const jie = lookupYangzhaiHexagram('长男', '正北');
    expect(jie.hexagram.name).toBe('雷水解');
    expect(jie.hexagram.number).toBe(40);
    expect(jie.spatialZiweiCrossRef.primaryBranch).toBe('子');
  });

  it('contains all 64 unique King Wen hexagrams (1..64) across the 8x8 matrix', () => {
    const trigrams = Object.keys(TRIGRAM_TABLE) as TrigramName[];
    expect(trigrams).toHaveLength(8);

    const seenNumbers = new Set<number>();
    let properCount = 0;

    for (const upper of trigrams) {
      for (const lower of trigrams) {
        const hex = HEXAGRAM_MATRIX[upper][lower];
        seenNumbers.add(hex.number);
        const res = lookupYangzhaiHexagram(upper, lower);
        expect(res.hexagram.name).toBe(hex.name);
        if (res.isProperPosition) properCount += 1;
      }
    }

    expect(seenNumbers.size).toBe(64);
    for (let n = 1; n <= 64; n += 1) {
      expect(seenNumbers.has(n)).toBe(true);
    }
    expect(properCount).toBe(8);
  });
});
