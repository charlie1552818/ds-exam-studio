const SYNONYM_MAP: Record<string, string[]> = {
  快排: ['快速排序', 'quicksort', '枢轴'],
  插排: ['直接插入排序', '插入排序'],
  堆排: ['堆排序', '大根堆', '小根堆'],
  归并: ['归并排序', '二路归并'],
  冒泡: ['冒泡排序', '起泡排序'],
  希尔: ['希尔排序', '缩小增量'],
  选排: ['简单选择排序', '选择排序'],
  基数: ['基数排序'],
  bst: ['二叉排序树', '二叉搜索树'],
  avl: ['平衡二叉树', '平衡因子'],
  mst: ['最小生成树', 'prim', 'kruskal'],
  dfs: ['深度优先', '深度优先搜索'],
  bfs: ['广度优先', '广度优先搜索'],
  aoe: ['关键路径', '关键活动'],
  aov: ['拓扑排序', '拓扑序列'],
  kmp: ['模式匹配', 'next数组', '克努特'],
  bf: ['朴素模式匹配', '暴力匹配'],
  赫夫曼: ['哈夫曼', '最优二叉树', 'wpl'],
  哈夫曼: ['赫夫曼', '最优二叉树', 'wpl'],
  huffman: ['哈夫曼', 'wpl'],
  循环队: ['循环队列'],
  链队: ['链队列'],
  链栈: ['链式栈'],
  散列: ['哈希', 'hash', '装填因子'],
  哈希: ['散列', 'hash', '除留余数'],
  二分: ['折半查找', '判定树'],
  折半: ['折半查找', '二分'],
  约瑟夫: ['约瑟夫环', '循环单链表'],
  三元组: ['稀疏矩阵', '快速转置'],
  快速转置: ['cpot', '三元组'],
  线索: ['线索二叉树', 'ltag', 'rtag'],
  拓扑: ['拓扑排序', 'aov'],
  最短路: ['dijkstra', '最短路径'],
  迪杰斯特拉: ['dijkstra', '最短路径'],
  普里姆: ['prim', '最小生成树'],
  克鲁斯卡尔: ['kruskal', '最小生成树'],
  卡特兰: ['卡特兰数', '出栈序列'],
  时间复杂度: ['复杂度', '大o', '语句频度'],
  空间复杂度: ['辅助空间'],
};

/** Short 2-char Chinese shorthand queries where expanded terms should rank first and raw substring must be standalone */
const SHORT_SHORTHAND_KEYS = new Set([
  '快排',
  '插排',
  '堆排',
  '选排',
  '归并',
  '冒泡',
  '希尔',
  '基数',
  '二分',
]);

/** Patterns where a short Chinese alias appears inside an unrelated compound word (e.g., 加快排序 ≠ 快排) */
const FALSE_COMPOUND_GUARD: Record<string, RegExp> = {
  快排: /(?:加|更|最|极|飞|轻|较)快排|快排序/,
  插排: /(?:电源|插座|多孔)插排/,
  堆排: /(?:土|沙|石)堆排/,
  选排: /(?:挑|筛|任)选排/,
  二分: /一分为二|十二分|二十分|二分之一/,
};

const PINYIN_INITIALS: Record<string, string[]> = {
  kp: ['快速排序'],
  kspy: ['快速排序'],
  kspx: ['快速排序'],
  cp: ['直接插入排序'],
  dp: ['堆排序'],
  gb: ['归并排序'],
  mp: ['冒泡排序'],
  xe: ['希尔排序'],
  hfm: ['哈夫曼'],
  ecs: ['二叉树'],
  wqecs: ['完全二叉树'],
  xsecs: ['线索二叉树'],
  zbc: ['折半查找'],
  zbcz: ['折半查找'],
  gjlj: ['关键路径'],
  zxscs: ['最小生成树'],
  sxb: ['顺序表'],
  dlb: ['单链表'],
  sxlb: ['双向链表'],
  xhdl: ['循环队列'],
  gyl: ['广义表'],
  ljjz: ['邻接矩阵'],
  ljb: ['邻接表'],
  tpsx: ['拓扑排序'],
  sjfzd: ['时间复杂度'],
  xsjz: ['稀疏矩阵'],
  kszz: ['快速转置'],
  zdlj: ['最短路径'],
  slyz: ['三元组'],
  hxb: ['哈希表', '散列表'],
  slb: ['散列表', '哈希表'],
  z: ['栈'],
  dl: ['队列'],
};

const FUZZY_ASCII_TERMS = [
  'dijkstra',
  'kruskal',
  'prim',
  'huffman',
  'kmp',
  'bst',
  'avl',
  'mst',
  'aoe',
  'aov',
  'dfs',
  'bfs',
  'next',
  'cpot',
  'head',
  'tail',
  'front',
  'rear',
  'hash',
  'wpl',
  'asl',
  'adt',
  'lifo',
  'fifo',
];

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let diffs = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      diffs += 1;
      if (diffs > 1) return false;
      if (a.length > b.length) i += 1;
      else if (b.length > a.length) j += 1;
      else {
        i += 1;
        j += 1;
      }
    }
  }
  return diffs + (a.length - i) + (b.length - j) <= 1;
}

export interface ExpandedQuery {
  raw: string;
  terms: string[];
  expandedAliases: string[];
  /** True when raw is a short shorthand (e.g. 快排) whose expanded terms should outrank raw */
  isShortAlias: boolean;
  /** True when user opted into 「仅搜原词」 */
  exactOnly: boolean;
  /** Potential aliases that would apply if exactOnly were off */
  availableAliases: string[];
}

export function expandSearchQuery(
  rawQuery: string,
  options?: { exactOnly?: boolean },
): ExpandedQuery {
  const raw = rawQuery.trim().toLowerCase();
  const exactOnly = Boolean(options?.exactOnly);
  if (!raw) {
    return {
      raw: '',
      terms: [],
      expandedAliases: [],
      isShortAlias: false,
      exactOnly,
      availableAliases: [],
    };
  }

  const available = new Set<string>();
  const addAvailable = (val: string) => {
    const low = val.toLowerCase();
    if (low !== raw) available.add(val);
  };

  if (SYNONYM_MAP[raw]) SYNONYM_MAP[raw].forEach(addAvailable);
  if (PINYIN_INITIALS[raw]) PINYIN_INITIALS[raw].forEach(addAvailable);
  if (/^[a-z]{4,}$/.test(raw)) {
    for (const candidate of FUZZY_ASCII_TERMS) {
      if (candidate !== raw && editDistanceAtMostOne(raw, candidate)) {
        addAvailable(candidate);
        if (SYNONYM_MAP[candidate]) SYNONYM_MAP[candidate].forEach(addAvailable);
      }
    }
  }

  const availableAliases = Array.from(available);
  const isShortAlias = !exactOnly && SHORT_SHORTHAND_KEYS.has(raw) && availableAliases.length > 0;

  if (exactOnly) {
    return {
      raw,
      terms: [raw],
      expandedAliases: [],
      isShortAlias: false,
      exactOnly: true,
      availableAliases,
    };
  }

  const terms: string[] = [];
  if (isShortAlias) {
    // For short aliases (e.g. 快排), prioritize full expanded terms first
    availableAliases.forEach((a) => terms.push(a.toLowerCase()));
    terms.push(raw);
  } else {
    terms.push(raw);
    availableAliases.forEach((a) => terms.push(a.toLowerCase()));
  }

  return {
    raw,
    terms: Array.from(new Set(terms)),
    expandedAliases: availableAliases,
    isShortAlias,
    exactOnly: false,
    availableAliases,
  };
}

function matchesStandaloneShort(lowHaystack: string, shortTerm: string): boolean {
  if (!lowHaystack.includes(shortTerm)) return false;
  const guard = FALSE_COMPOUND_GUARD[shortTerm];
  if (!guard) return true;
  // Remove false compound occurrences (like 加快排序) and check if any real occurrence remains
  const cleaned = lowHaystack.replace(new RegExp(guard.source, 'g'), ' ');
  return cleaned.includes(shortTerm);
}

/**
 * Returns relevance tier:
 * 3 = highest priority match (expanded canonical terms for short aliases, or exact raw for standard queries)
 * 2 = standalone short alias match
 * 1 = secondary synonym match
 * 0 = no match
 */
export function scoreSmartText(haystack: string, expanded: ExpandedQuery): number {
  if (expanded.terms.length === 0) return 3;
  const low = haystack.toLowerCase();

  if (expanded.exactOnly) {
    return low.includes(expanded.raw) ? 3 : 0;
  }

  if (expanded.isShortAlias) {
    // Check primary expanded term(s) first (e.g. 快速排序, quicksort)
    const primary = expanded.expandedAliases[0]?.toLowerCase();
    if (primary && low.includes(primary)) return 3;
    for (let i = 1; i < expanded.expandedAliases.length; i += 1) {
      if (low.includes(expanded.expandedAliases[i].toLowerCase())) return 2;
    }
    // Only match the raw 2-char shorthand as a standalone term (never 加快排序)
    if (matchesStandaloneShort(low, expanded.raw)) return 2;
    return 0;
  }

  // Standard query (e.g. KMP, BST, 哈夫曼): exact raw hit ranks #1
  if (expanded.raw && low.includes(expanded.raw)) return 3;
  for (const a of expanded.expandedAliases) {
    if (low.includes(a.toLowerCase())) return 1;
  }
  return 0;
}

export function matchesSmartText(haystack: string, expanded: ExpandedQuery): boolean {
  return scoreSmartText(haystack, expanded) > 0;
}

export function pickHighlightTerm(haystack: string, expanded: ExpandedQuery): string | undefined {
  if (expanded.terms.length === 0) return undefined;
  const low = haystack.toLowerCase();
  if (expanded.exactOnly) return low.includes(expanded.raw) ? expanded.raw : undefined;

  if (expanded.isShortAlias) {
    for (const a of expanded.expandedAliases) {
      const al = a.toLowerCase();
      if (low.includes(al)) return a;
    }
    if (matchesStandaloneShort(low, expanded.raw)) return expanded.raw;
    return undefined;
  }

  if (expanded.raw && low.includes(expanded.raw)) return expanded.raw;
  for (const a of expanded.expandedAliases) {
    if (low.includes(a.toLowerCase())) return a;
  }
  return undefined;
}
