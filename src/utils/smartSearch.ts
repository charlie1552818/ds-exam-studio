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
}

export function expandSearchQuery(rawQuery: string): ExpandedQuery {
  const raw = rawQuery.trim().toLowerCase();
  if (!raw) return { raw: '', terms: [], expandedAliases: [] };

  const terms = new Set<string>([raw]);
  const aliases = new Set<string>();

  const addAlias = (val: string) => {
    const low = val.toLowerCase();
    terms.add(low);
    if (low !== raw) aliases.add(val);
  };

  if (SYNONYM_MAP[raw]) {
    SYNONYM_MAP[raw].forEach(addAlias);
  }
  if (PINYIN_INITIALS[raw]) {
    PINYIN_INITIALS[raw].forEach(addAlias);
  }

  // Fuzzy ASCII typo tolerance (e.g. dijksta -> dijkstra, kruskl -> kruskal, hufman -> huffman)
  if (/^[a-z]{4,}$/.test(raw)) {
    for (const candidate of FUZZY_ASCII_TERMS) {
      if (candidate !== raw && editDistanceAtMostOne(raw, candidate)) {
        addAlias(candidate);
        if (SYNONYM_MAP[candidate]) {
          SYNONYM_MAP[candidate].forEach(addAlias);
        }
      }
    }
  }

  return {
    raw,
    terms: Array.from(terms),
    expandedAliases: Array.from(aliases),
  };
}

export function scoreSmartText(haystack: string, expanded: ExpandedQuery): number {
  if (expanded.terms.length === 0) return 2;
  const low = haystack.toLowerCase();
  if (expanded.raw && low.includes(expanded.raw)) return 2;
  for (const t of expanded.terms) {
    if (low.includes(t)) return 1;
  }
  return 0;
}

export function matchesSmartText(haystack: string, expanded: ExpandedQuery): boolean {
  return scoreSmartText(haystack, expanded) > 0;
}

export function pickHighlightTerm(haystack: string, expanded: ExpandedQuery): string | undefined {
  if (expanded.terms.length === 0) return undefined;
  const low = haystack.toLowerCase();
  for (const t of expanded.terms) {
    if (low.includes(t)) return t;
  }
  return expanded.raw || undefined;
}
