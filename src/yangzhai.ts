import { ENGINE_IDENTIFIER, ONLINE_APP_URL } from './calendar.js';

export type TrigramName = '乾' | '坤' | '震' | '巽' | '坎' | '离' | '艮' | '兑';

export interface TrigramMeta {
  trigram: TrigramName;
  symbol: string;
  nature: string;
  element: string;
  canonicalRole: string;
  canonicalDirection: string;
  earthlyBranches: readonly string[];
  primaryBranch: string;
}

export const TRIGRAM_TABLE: Readonly<Record<TrigramName, TrigramMeta>> = {
  乾: {
    trigram: '乾',
    symbol: '☰',
    nature: '天',
    element: '金',
    canonicalRole: '父',
    canonicalDirection: '西北',
    earthlyBranches: ['戌', '亥'],
    primaryBranch: '戌亥',
  },
  坤: {
    trigram: '坤',
    symbol: '☷',
    nature: '地',
    element: '土',
    canonicalRole: '母',
    canonicalDirection: '西南',
    earthlyBranches: ['未', '申'],
    primaryBranch: '未申',
  },
  震: {
    trigram: '震',
    symbol: '☳',
    nature: '雷',
    element: '木',
    canonicalRole: '长男',
    canonicalDirection: '正东',
    earthlyBranches: ['卯'],
    primaryBranch: '卯',
  },
  巽: {
    trigram: '巽',
    symbol: '☴',
    nature: '风',
    element: '木',
    canonicalRole: '长女',
    canonicalDirection: '东南',
    earthlyBranches: ['辰', '巳'],
    primaryBranch: '辰巳',
  },
  坎: {
    trigram: '坎',
    symbol: '☵',
    nature: '水',
    element: '水',
    canonicalRole: '中男',
    canonicalDirection: '正北',
    earthlyBranches: ['子'],
    primaryBranch: '子',
  },
  离: {
    trigram: '离',
    symbol: '☲',
    nature: '火',
    element: '火',
    canonicalRole: '中女',
    canonicalDirection: '正南',
    earthlyBranches: ['午'],
    primaryBranch: '午',
  },
  艮: {
    trigram: '艮',
    symbol: '☶',
    nature: '山',
    element: '土',
    canonicalRole: '少男',
    canonicalDirection: '东北',
    earthlyBranches: ['丑', '寅'],
    primaryBranch: '丑寅',
  },
  兑: {
    trigram: '兑',
    symbol: '☱',
    nature: '泽',
    element: '金',
    canonicalRole: '少女',
    canonicalDirection: '正西',
    earthlyBranches: ['酉'],
    primaryBranch: '酉',
  },
} as const;

export interface HexagramDefinition {
  number: number;
  name: string;
  shortName: string;
  upper: TrigramName;
  lower: TrigramName;
}

/**
 * Standard 8×8 = 64 King Wen Hexagram lookup matrix.
 * Keyed by [upperTrigram (外卦/人物角色)][lowerTrigram (内卦/所居方位)].
 */
export const HEXAGRAM_MATRIX: Readonly<
  Record<TrigramName, Readonly<Record<TrigramName, HexagramDefinition>>>
> = {
  乾: {
    乾: { number: 1, name: '乾为天', shortName: '乾', upper: '乾', lower: '乾' },
    兑: { number: 10, name: '天泽履', shortName: '履', upper: '乾', lower: '兑' },
    离: { number: 13, name: '天火同人', shortName: '同人', upper: '乾', lower: '离' },
    震: { number: 25, name: '天雷无妄', shortName: '无妄', upper: '乾', lower: '震' },
    巽: { number: 44, name: '天风姤', shortName: '姤', upper: '乾', lower: '巽' },
    坎: { number: 6, name: '天水讼', shortName: '讼', upper: '乾', lower: '坎' },
    艮: { number: 33, name: '天山遁', shortName: '遁', upper: '乾', lower: '艮' },
    坤: { number: 12, name: '天地否', shortName: '否', upper: '乾', lower: '坤' },
  },
  兑: {
    乾: { number: 43, name: '泽天夬', shortName: '夬', upper: '兑', lower: '乾' },
    兑: { number: 58, name: '兑为泽', shortName: '兑', upper: '兑', lower: '兑' },
    离: { number: 49, name: '泽火革', shortName: '革', upper: '兑', lower: '离' },
    震: { number: 17, name: '泽雷随', shortName: '随', upper: '兑', lower: '震' },
    巽: { number: 28, name: '泽风大过', shortName: '大过', upper: '兑', lower: '巽' },
    坎: { number: 47, name: '泽水困', shortName: '困', upper: '兑', lower: '坎' },
    艮: { number: 31, name: '泽山咸', shortName: '咸', upper: '兑', lower: '艮' },
    坤: { number: 45, name: '泽地萃', shortName: '萃', upper: '兑', lower: '坤' },
  },
  离: {
    乾: { number: 14, name: '火天大有', shortName: '大有', upper: '离', lower: '乾' },
    兑: { number: 38, name: '火泽睽', shortName: '睽', upper: '离', lower: '兑' },
    离: { number: 30, name: '离为火', shortName: '离', upper: '离', lower: '离' },
    震: { number: 21, name: '火雷噬嗑', shortName: '噬嗑', upper: '离', lower: '震' },
    巽: { number: 50, name: '火风鼎', shortName: '鼎', upper: '离', lower: '巽' },
    坎: { number: 64, name: '火水未济', shortName: '未济', upper: '离', lower: '坎' },
    艮: { number: 56, name: '火山旅', shortName: '旅', upper: '离', lower: '艮' },
    坤: { number: 35, name: '火地晋', shortName: '晋', upper: '离', lower: '坤' },
  },
  震: {
    乾: { number: 34, name: '雷天大壮', shortName: '大壮', upper: '震', lower: '乾' },
    兑: { number: 54, name: '雷泽归妹', shortName: '归妹', upper: '震', lower: '兑' },
    离: { number: 55, name: '雷火丰', shortName: '丰', upper: '震', lower: '离' },
    震: { number: 51, name: '震为雷', shortName: '震', upper: '震', lower: '震' },
    巽: { number: 32, name: '雷风恒', shortName: '恒', upper: '震', lower: '巽' },
    坎: { number: 40, name: '雷水解', shortName: '解', upper: '震', lower: '坎' },
    艮: { number: 62, name: '雷山小过', shortName: '小过', upper: '震', lower: '艮' },
    坤: { number: 16, name: '雷地豫', shortName: '豫', upper: '震', lower: '坤' },
  },
  巽: {
    乾: { number: 9, name: '风天小畜', shortName: '小畜', upper: '巽', lower: '乾' },
    兑: { number: 61, name: '风泽中孚', shortName: '中孚', upper: '巽', lower: '兑' },
    离: { number: 37, name: '风火家人', shortName: '家人', upper: '巽', lower: '离' },
    震: { number: 42, name: '风雷益', shortName: '益', upper: '巽', lower: '震' },
    巽: { number: 57, name: '巽为风', shortName: '巽', upper: '巽', lower: '巽' },
    坎: { number: 59, name: '风水涣', shortName: '涣', upper: '巽', lower: '坎' },
    艮: { number: 53, name: '风山渐', shortName: '渐', upper: '巽', lower: '艮' },
    坤: { number: 20, name: '风地观', shortName: '观', upper: '巽', lower: '坤' },
  },
  坎: {
    乾: { number: 5, name: '水天需', shortName: '需', upper: '坎', lower: '乾' },
    兑: { number: 60, name: '水泽节', shortName: '节', upper: '坎', lower: '兑' },
    离: { number: 63, name: '水火既济', shortName: '既济', upper: '坎', lower: '离' },
    震: { number: 3, name: '水雷屯', shortName: '屯', upper: '坎', lower: '震' },
    巽: { number: 48, name: '水风井', shortName: '井', upper: '坎', lower: '巽' },
    坎: { number: 29, name: '坎为水', shortName: '坎', upper: '坎', lower: '坎' },
    艮: { number: 39, name: '水山蹇', shortName: '蹇', upper: '坎', lower: '艮' },
    坤: { number: 8, name: '水地比', shortName: '比', upper: '坎', lower: '坤' },
  },
  艮: {
    乾: { number: 26, name: '山天大畜', shortName: '大畜', upper: '艮', lower: '乾' },
    兑: { number: 41, name: '山泽损', shortName: '损', upper: '艮', lower: '兑' },
    离: { number: 22, name: '山火贲', shortName: '贲', upper: '艮', lower: '离' },
    震: { number: 27, name: '山雷颐', shortName: '颐', upper: '艮', lower: '震' },
    巽: { number: 18, name: '山风蛊', shortName: '蛊', upper: '艮', lower: '巽' },
    坎: { number: 4, name: '山水蒙', shortName: '蒙', upper: '艮', lower: '坎' },
    艮: { number: 52, name: '艮为山', shortName: '艮', upper: '艮', lower: '艮' },
    坤: { number: 23, name: '山地剥', shortName: '剥', upper: '艮', lower: '坤' },
  },
  坤: {
    乾: { number: 11, name: '地天泰', shortName: '泰', upper: '坤', lower: '乾' },
    兑: { number: 19, name: '地泽临', shortName: '临', upper: '坤', lower: '兑' },
    离: { number: 36, name: '地火明夷', shortName: '明夷', upper: '坤', lower: '离' },
    震: { number: 24, name: '地雷复', shortName: '复', upper: '坤', lower: '震' },
    巽: { number: 46, name: '地风升', shortName: '升', upper: '坤', lower: '巽' },
    坎: { number: 7, name: '地水师', shortName: '师', upper: '坤', lower: '坎' },
    艮: { number: 15, name: '地山谦', shortName: '谦', upper: '坤', lower: '艮' },
    坤: { number: 2, name: '坤为地', shortName: '坤', upper: '坤', lower: '坤' },
  },
} as const;

const ROLE_ALIASES: Record<string, TrigramName> = {
  // 乾 - 父
  父: '乾',
  父亲: '乾',
  爸爸: '乾',
  夫: '乾',
  丈夫: '乾',
  男主人: '乾',
  老父: '乾',
  乾: '乾',
  father: '乾',
  husband: '乾',
  // 坤 - 母
  母: '坤',
  母亲: '坤',
  妈妈: '坤',
  妻: '坤',
  妻子: '坤',
  女主人: '坤',
  老母: '坤',
  坤: '坤',
  mother: '坤',
  wife: '坤',
  // 震 - 长男
  长男: '震',
  长子: '震',
  大儿子: '震',
  大男: '震',
  震: '震',
  eldest_son: '震',
  'eldest-son': '震',
  // 巽 - 长女
  长女: '巽',
  大女儿: '巽',
  大女: '巽',
  巽: '巽',
  eldest_daughter: '巽',
  'eldest-daughter': '巽',
  // 坎 - 中男
  中男: '坎',
  次男: '坎',
  次子: '坎',
  二男: '坎',
  二子: '坎',
  二儿子: '坎',
  坎: '坎',
  middle_son: '坎',
  'middle-son': '坎',
  // 离 - 中女
  中女: '离',
  次女: '离',
  二女: '离',
  二女儿: '离',
  离: '离',
  middle_daughter: '离',
  'middle-daughter': '离',
  // 艮 - 少男
  少男: '艮',
  三男: '艮',
  三子: '艮',
  小儿子: '艮',
  幼子: '艮',
  艮: '艮',
  youngest_son: '艮',
  'youngest-son': '艮',
  // 兑 - 少女
  少女: '兑',
  三女: '兑',
  小女儿: '兑',
  幼女: '兑',
  兑: '兑',
  youngest_daughter: '兑',
  'youngest-daughter': '兑',
};

const DIRECTION_ALIASES: Record<string, TrigramName> = {
  // 乾 - 西北
  西北: '乾',
  西北方: '乾',
  nw: '乾',
  northwest: '乾',
  乾: '乾',
  乾宫: '乾',
  // 坤 - 西南
  西南: '坤',
  西南方: '坤',
  sw: '坤',
  southwest: '坤',
  坤: '坤',
  坤宫: '坤',
  // 震 - 正东
  正东: '震',
  东: '震',
  东方: '震',
  e: '震',
  east: '震',
  震: '震',
  震宫: '震',
  // 巽 - 东南
  东南: '巽',
  东南方: '巽',
  se: '巽',
  southeast: '巽',
  巽: '巽',
  巽宫: '巽',
  // 坎 - 正北
  正北: '坎',
  北: '坎',
  北方: '坎',
  n: '坎',
  north: '坎',
  坎: '坎',
  坎宫: '坎',
  // 离 - 正南
  正南: '离',
  南: '离',
  南方: '离',
  s: '离',
  south: '离',
  离: '离',
  离宫: '离',
  // 艮 - 东北
  东北: '艮',
  东北方: '艮',
  ne: '艮',
  northeast: '艮',
  艮: '艮',
  艮宫: '艮',
  // 兑 - 正西
  正西: '兑',
  西: '兑',
  西方: '兑',
  w: '兑',
  west: '兑',
  兑: '兑',
  兑宫: '兑',
};

export interface YangzhaiLookupResult {
  meta: {
    engine: string;
    onlineUrl: string;
    method: string;
  };
  input: {
    role: string;
    direction: string;
  };
  roleTrigram: {
    trigram: TrigramName;
    symbol: string;
    canonicalRole: string;
    nature: string;
    element: string;
    properDirection: string;
  };
  directionTrigram: {
    trigram: TrigramName;
    symbol: string;
    canonicalDirection: string;
    nature: string;
    element: string;
  };
  hexagram: {
    number: number;
    name: string;
    shortName: string;
    formula: string;
  };
  isProperPosition: boolean;
  positionStatus: '归位（各安其位）' | '非归位（跨宫成卦）';
  spatialZiweiCrossRef: {
    earthlyBranches: readonly string[];
    primaryBranch: string;
    branchPalaceLabel: string;
  };
}

export function resolveRoleTrigram(roleInput: string): TrigramName {
  const key = roleInput.trim().toLowerCase();
  const trigram = ROLE_ALIASES[key];
  if (!trigram) {
    throw new Error(
      `Unknown family role "${roleInput}". Supported roles: 父/母/长男/长女/中男(二男)/中女(二女)/少男(三男)/少女(三女) or 乾/坤/震/巽/坎/离/艮/兑.`,
    );
  }
  return trigram;
}

export function resolveDirectionTrigram(directionInput: string): TrigramName {
  const key = directionInput.trim().toLowerCase();
  const trigram = DIRECTION_ALIASES[key];
  if (!trigram) {
    throw new Error(
      `Unknown direction "${directionInput}". Supported directions: 西北/西南/正东/东南/正北/正南/东北/正西 (or NW/SW/E/SE/N/S/NE/W).`,
    );
  }
  return trigram;
}

/**
 * Deterministic 《天纪》/《易经》 Yangzhai 64-hexagram lookup:
 * Upper Trigram (外卦) = Family Role; Lower Trigram (内卦) = Living Direction.
 */
export function lookupYangzhaiHexagram(role: string, direction: string): YangzhaiLookupResult {
  const upper = resolveRoleTrigram(role);
  const lower = resolveDirectionTrigram(direction);

  const roleMeta = TRIGRAM_TABLE[upper];
  const dirMeta = TRIGRAM_TABLE[lower];
  const hexagram = HEXAGRAM_MATRIX[upper][lower];
  const isProperPosition = upper === lower;

  return {
    meta: {
      engine: ENGINE_IDENTIFIER,
      onlineUrl: ONLINE_APP_URL,
      method: '后天八卦名位起卦（角色为上卦/外卦，方位为下卦/内卦）',
    },
    input: {
      role: role.trim(),
      direction: direction.trim(),
    },
    roleTrigram: {
      trigram: roleMeta.trigram,
      symbol: roleMeta.symbol,
      canonicalRole: roleMeta.canonicalRole,
      nature: roleMeta.nature,
      element: roleMeta.element,
      properDirection: roleMeta.canonicalDirection,
    },
    directionTrigram: {
      trigram: dirMeta.trigram,
      symbol: dirMeta.symbol,
      canonicalDirection: dirMeta.canonicalDirection,
      nature: dirMeta.nature,
      element: dirMeta.element,
    },
    hexagram: {
      number: hexagram.number,
      name: hexagram.name,
      shortName: hexagram.shortName,
      formula: `上${roleMeta.trigram}（${roleMeta.nature}/${roleMeta.canonicalRole}）下${dirMeta.trigram}（${dirMeta.nature}/${dirMeta.canonicalDirection}）= 第${hexagram.number}卦 ${hexagram.name}`,
    },
    isProperPosition,
    positionStatus: isProperPosition ? '归位（各安其位）' : '非归位（跨宫成卦）',
    spatialZiweiCrossRef: {
      earthlyBranches: dirMeta.earthlyBranches,
      primaryBranch: dirMeta.primaryBranch,
      branchPalaceLabel: `${dirMeta.canonicalDirection}=${dirMeta.earthlyBranches.map((b) => `${b}宫`).join('/')}`,
    },
  };
}
