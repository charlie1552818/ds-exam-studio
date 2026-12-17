import { ALL_FORMULAS } from './formulasTopicsData';

export type CramCategoryId =
  | 'instructor'
  | 'formulas'
  | 'units'
  | 'corollaries'
  | 'conclusions'
  | 'templates'
  | 'playbooks';

export type CramRoiTier = 'S' | 'A';

export interface CramTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface CramItem {
  id: string;
  category: CramCategoryId;
  roi: CramRoiTier;
  chapterId: string;
  chapterLabel: string;
  title: string;
  /** Shown clearly even in blind-recall mode as the active recall trigger */
  recallPrompt: string;
  /** Main answer/formula/conclusion body (masked in blind-recall mode until revealed) */
  coreAnswer: string;
  /** Punchy 1-line memorization hook / 口诀 */
  mnemonic: string;
  /** High-frequency exam trap warning */
  pitfall: string;
  /** Optional C code template block */
  code?: string;
  /** Optional structured conversion or comparison table */
  table?: CramTable;
  /** Cross-links into textbook / real exam / special topic */
  corpusId?: string;
  problemId?: string;
  topicId?: string;
  tags: string[];
}

export const CRAM_CATEGORY_META: Array<{
  id: CramCategoryId;
  label: string;
  shortLabel: string;
  tagline: string;
  roiHint: string;
}> = [
  {
    id: 'instructor',
    label: '2026 老师考情',
    shortLabel: '老师考情',
    tagline: '广工 2026 任课老师随堂亲口划重点：新大纲题型调整、过程分红线与明确不考/低频范围（12 条一手口径）',
    roiHint: '广工本校命题风向标',
  },
  {
    id: 'formulas',
    label: '必背公式',
    shortLabel: '公式',
    tagline: '全书 37 条结构·操作·算法核心公式与口诀，覆盖所有计算与填空',
    roiHint: '直接套用即得分',
  },
  {
    id: 'units',
    label: '单位与换算',
    shortLabel: '单位换算',
    tagline: '字节/2的幂/log2速算、0/1起始下标换算总表、结构体与共用体字节基准',
    roiHint: '堵住全部低级换算丢分',
  },
  {
    id: 'corollaries',
    label: '二级结论',
    shortLabel: '二级结论',
    tagline: '18 条考场 3 秒秒杀选择/填空的推导结论（奇偶定n1、降序禁区、确保连通等）',
    roiHint: '3 分钟推导变 3 秒秒杀',
  },
  {
    id: 'conclusions',
    label: '概念结论表',
    shortLabel: '结论表',
    tagline: '10 张易混概念与全维对照表（八大排序、图四存储、七大查找、选型铁律）',
    roiHint: '判断与单选满分压舱石',
  },
  {
    id: 'templates',
    label: 'C 代码模板',
    shortLabel: '代码模板',
    tagline: '12 套广工填空/算法设计必考 C 骨架（防断链、循环队、KMP、线索化、DFS/BFS、Dijkstra）',
    roiHint: '代码填空与大题保底分',
  },
  {
    id: 'playbooks',
    label: '大题满分套路',
    shortLabel: '答题套路',
    tagline: '10 套主观计算/画图/设计大题标准步骤与 10 秒验算清单（看到题干立刻条件反射）',
    roiHint: '50 分综合大题稳拿 45+',
  },
];

// Map chapterLabel from ALL_FORMULAS to chapterId + ROI tier + punchy mnemonic
const FORMULA_EXTRAS: Record<
  string,
  { chapterId: string; roi: CramRoiTier; mnemonic: string; topicId?: string }
> = {
  'f-seq-loc': {
    chapterId: 'ch2',
    roi: 'S',
    mnemonic: '1-based 减 1 再乘 L，0-based 直接下标乘 L；按位随机存取恒 O(1)',
  },
  'f-density': {
    chapterId: 'ch2',
    roi: 'A',
    mnemonic: '纯数据除以总空间：顺序表=1，链表<1，块越大密度越高',
  },
  'f-share-stack': {
    chapterId: 'ch3',
    roi: 'A',
    mnemonic: '两头往中间长，top0 + 1 == top1 相邻即满',
  },
  'f-cqueue': {
    chapterId: 'ch3',
    roi: 'S',
    mnemonic: '留一格：(rear+1)%M==front 判满，(rear-front+M)%M 求长绝不漏 +M',
    topicId: 'topic-cqueue-overflow',
  },
  'f-arr-2d': {
    chapterId: 'ch5',
    roi: 'S',
    mnemonic: '行优先乘总列数 n，列优先乘总行数 m；先减下界 c1/c2 再乘 L',
    topicId: 'topic-matrix-union',
  },
  'f-arr-3d': {
    chapterId: 'ch5',
    roi: 'A',
    mnemonic: '每一维偏移乘以它右边所有维度的长度乘积',
    topicId: 'topic-matrix-union',
  },
  'f-sym-tri': {
    chapterId: 'ch5',
    roi: 'S',
    mnemonic: '1-based 记 i(i-1)/2+j，0-based 记 i(i+1)/2+j；下三角多留末位存常量 c',
    topicId: 'topic-matrix-union',
  },
  'f-tridiag': {
    chapterId: 'ch5',
    roi: 'A',
    mnemonic: '总非零 3n-2；0-based 是 2i+j，1-based 减 2 得 2i+j-2',
    topicId: 'topic-matrix-union',
  },
  'f-tree-deg': {
    chapterId: 'ch6',
    roi: 'S',
    mnemonic: '点数=总度数+1 ⇒ 叶子 n0 = 1 + n2 + 2n3 + 3n4 + ...',
    topicId: 'topic-bt-props-unique',
  },
  'f-bt-5props': {
    chapterId: 'ch6',
    roi: 'S',
    mnemonic: '层 2^(i-1)、总 2^k-1、n0=n2+1、高 floor(log2 n)+1、父 i/2 左 2i 右 2i+1',
    topicId: 'topic-bt-props-unique',
  },
  'f-bt-null': {
    chapterId: 'ch6',
    roi: 'S',
    mnemonic: '二叉链表空链域永远 n+1，k 叉链表 (k-1)n+1（总数减 n-1 条有效边）',
    topicId: 'topic-bt-props-unique',
  },
  'f-huffman-wpl': {
    chapterId: 'ch6',
    roi: 'S',
    mnemonic: '总点数 2n-1，WPL=叶权×边数=所有分支结点和，树高=最长码长+1',
    topicId: 'topic-huffman',
  },
  'f-graph-basic': {
    chapterId: 'ch7',
    roi: 'S',
    mnemonic: '无向完全 n(n-1)/2、有向 n(n-1)；总度数=2e；确保连通 (n-1)(n-2)/2+1',
    topicId: 'topic-graph-storage-trav',
  },
  'f-hash-btree': {
    chapterId: 'ch8',
    roi: 'S',
    mnemonic: 'p 取 ≤m 最大素数；m 阶 B 树非根键数 [ceil(m/2)-1, m-1]，失败叶 N+1',
  },
  'f-seq-insdel': {
    chapterId: 'ch2',
    roi: 'S',
    mnemonic: '插多一格均移 n/2，删少一格均移 (n-1)/2（绝不对调！）',
  },
  'f-slist-ops': {
    chapterId: 'ch2',
    roi: 'S',
    mnemonic: '先连新结点后继 s->next=pre->next，再改前驱 pre->next=s 防断链',
  },
  'f-dlist-ops': {
    chapterId: 'ch2',
    roi: 'S',
    mnemonic: '双链前插四步，p->prior=s 必须最后写！删除直接跨过 p 两步完事',
  },
  'f-clist-rear': {
    chapterId: 'ch2',
    roi: 'A',
    mnemonic: '仅设 rear 时头尾插删皆 O(1)：头结点=rear->next，空=rear->next==rear',
  },
  'f-lqueue-del': {
    chapterId: 'ch3',
    roi: 'S',
    mnemonic: '链队删完最后一人必写 if(Q->rear==p) Q->rear=Q->front 防野指针',
    topicId: 'topic-cqueue-overflow',
  },
  'f-catalan': {
    chapterId: 'ch3',
    roi: 'S',
    mnemonic: '死背前 5 项：1, 2, 5, 14, 42！（同管出栈数与 n 结点二叉树形态数）',
  },
  'f-glist-ops': {
    chapterId: 'ch5',
    roi: 'S',
    mnemonic: '空表长 0 深 1；Head 去壳取首元，Tail 去首元必保留最外层括号',
    topicId: 'topic-matrix-union',
  },
  'f-bt-unique': {
    chapterId: 'ch6',
    roi: 'S',
    mnemonic: '无中序不唯一：先+中 ✓、后+中 ✓、层+中 ✓、先+后 ✕（除非正则树）',
    topicId: 'topic-bt-props-unique',
  },
  'f-tree-forest-trav': {
    chapterId: 'ch6',
    roi: 'S',
    mnemonic: '树先根=二叉先序，树后根=二叉中序（铁律！绝非二叉后序！）',
    topicId: 'topic-tree-forest-trav',
  },
  'f-thread-01': {
    chapterId: 'ch6',
    roi: 'S',
    mnemonic: '0 亲孩子 1 线索；中序后继 Rtag=0 走右最左下，前驱 Ltag=0 走左最右下',
    topicId: 'topic-bt-thread',
  },
  'f-avl-bf': {
    chapterId: 'ch8',
    roi: 'S',
    mnemonic: 'BF=hL-hR ∈ {-1,0,1}；高 h 最少点数死背：1, 2, 4, 7, 12, 20',
  },
  'f-bigo-order': {
    chapterId: 'ch1',
    roi: 'S',
    mnemonic: '口诀「常对幂指阶」：1 < log n < n < n log n < n² < n³ < 2ⁿ < n!',
  },
  'f-bf-kmp': {
    chapterId: 'ch4',
    roi: 'S',
    mnemonic: 'BF 至多 n-m+1 趟最坏 (n-m+1)m；KMP 主串不回溯单趟 O(n+m)',
    topicId: 'topic-kmp-bf',
  },
  'f-sparse-fast': {
    chapterId: 'ch5',
    roi: 'S',
    mnemonic: 'cpot[c]=cpot[c-1]+num[c-1]，落位即 cpot[col]++，时间由 O(nu·tu) 降至 O(nu+tu)',
    topicId: 'topic-matrix-union',
  },
  'f-dfs-bfs': {
    chapterId: 'ch7',
    roi: 'S',
    mnemonic: '矩阵 O(n²)、邻接表 O(n+e)；辅助空间全为 O(n)；BFS 入队前立刻置 visited=1',
    topicId: 'topic-graph-storage-trav',
  },
  'f-mst-prim-kruskal': {
    chapterId: 'ch7',
    roi: 'S',
    mnemonic: 'Prim 加点 O(n²) 稠密图；Kruskal 加边 O(e log e) 稀疏图 + 并查集判环',
    topicId: 'topic-mst-prim-kruskal',
  },
  'f-sp-dijkstra-floyd': {
    chapterId: 'ch7',
    roi: 'S',
    mnemonic: 'Dijkstra 非负权 O(n²) 要加 dist[k]；Floyd 允许负权 O(n³) 且 k 必在最外层',
    topicId: 'topic-sp-dijkstra-floyd',
  },
  'f-aov-topo': {
    chapterId: 'ch7',
    roi: 'S',
    mnemonic: '邻接表 O(n+e)、矩阵 O(n²)；最终输出顶点数 count < n ⇔ 存在有向回路',
    topicId: 'topic-aov-aoe',
  },
  'f-aoe-cp': {
    chapterId: 'ch7',
    roi: 'S',
    mnemonic: '正推 ve 取 max，逆推 vl 取 min，e=ve(i)，l=vl(j)-w，l-e=0 即关键活动',
    topicId: 'topic-aov-aoe',
  },
  'f-seq-bin-asl': {
    chapterId: 'ch8',
    roi: 'S',
    mnemonic: '顺序成 (n+1)/2 败 n+1；折半双前提「顺序存储+有序」，至多 floor(log2 n)+1 次',
  },
  'f-block-asl': {
    chapterId: 'ch8',
    roi: 'A',
    mnemonic: '块间有序块内无序；块长 s=√n 时 ASL 最小 = √n + 1',
  },
  'f-hash-asl': {
    chapterId: 'ch8',
    roi: 'S',
    mnemonic: '成功除以元素数 n，不成功除以哈希值域入口数 r（即 mod p 的 p！）',
  },
  'f-sort-all': {
    chapterId: 'ch9',
    roi: 'S',
    mnemonic: '不稳定口诀「快选希堆」；快归堆 O(n log n)，堆空间 O(1) 归并 O(n) 快排 O(log n)',
  },
};

const FORMULA_CRAM_ITEMS: CramItem[] = ALL_FORMULAS.map((f) => {
  const extra = FORMULA_EXTRAS[f.id] ?? {
    chapterId: 'all',
    roi: 'A' as CramRoiTier,
    mnemonic: f.explanation.slice(0, 46),
  };
  return {
    id: `cram-${f.id}`,
    category: 'formulas',
    roi: extra.roi,
    chapterId: extra.chapterId,
    chapterLabel: f.chapterLabel,
    title: f.name,
    recallPrompt: `请默写出「${f.name}」的标准表达式及适用条件：`,
    coreAnswer: `${f.formulaLatex}\n\n${f.explanation}`,
    mnemonic: extra.mnemonic,
    pitfall: f.pitfall,
    corpusId: f.corpusId,
    problemId: f.problemId,
    topicId: extra.topicId,
    tags: [f.chapterLabel, '核心公式'],
  };
});

// ==================== 2. 单位、量级与换算 (10 items) ====================
const UNIT_CONVERSION_ITEMS: CramItem[] = [
  {
    id: 'cram-unit-01-base-index',
    category: 'units',
    roi: 'S',
    chapterId: 'all',
    chapterLabel: '全书通用 · 下标换算',
    title: '0-based 与 1-based 下标六大公式一键换算总表',
    recallPrompt: '广工期末最爱在 0 起始与 1 起始之间切换！默写顺序表、三角矩阵、三对角、完全二叉树、KMP next、稀疏矩阵 cpot 的双口径换算：',
    coreAnswer:
      '做题前**第一眼先圈出数组起始下标**（`0..n-1` 还是 `1..n`）！以下 6 组公式在教材、PPT 与广工真卷中高频切换，直接按表互换零出错：',
    table: {
      caption: '全书 6 大易错公式 0-based ↔ 1-based 双口径对照',
      headers: ['考点', '1-based（从 1 开始）', '0-based（C 数组从 0 开始）', '互换规律'],
      rows: [
        ['顺序表地址', '$\\mathrm{Loc}(a_1)+(i-1)L$', '$\\mathrm{Loc}(a_0)+i\\cdot L$', '偏移下标差 1'],
        ['对称/下三角矩阵', '$k = \\frac{i(i-1)}{2}+j$', '$k = \\frac{i(i+1)}{2}+j$（末格 $\\frac{n(n+1)}{2}$）', '1-based 用 $i-1$，0-based 用 $i+1$'],
        ['三对角矩阵', '$k = 2i + j - 2$', '$k = 2i + j$', '0-based 去掉 $-2$'],
        ['完全二叉树父/左/右', '父 $\\lfloor i/2\\rfloor$ · 左 $2i$ · 右 $2i+1$', '父 $\\lfloor(i-1)/2\\rfloor$ · 左 $2i+1$ · 右 $2i+2$', '左孩 $+1$，右孩 $+2$'],
        ['KMP `next[]`', '`next[1]=0, next[2]=1`', '`next[0]=-1, next[1]=0`', '**0-based = 1-based 全体减 1**'],
        ['稀疏矩阵 `cpot[]`', '`cpot[1]=1`（教材/A卷654）', '`cpot[0]=0`（Ch5 PPT）', '首列起点差 1，递推式相同'],
      ],
    },
    mnemonic: '先圈起点再代式：KMP 整体减 1，三角 1减0加，完全树 0基全偏 1！',
    pitfall: 'A卷654 综1 下三角给的是 0-based `M[0..n(n+1)/2]`，若直接套教材 1-based 公式 $i(i-1)/2+j$ 直接算错整道大题！',
    corpusId: 'tb-05120',
    problemId: 'exam654-comp-1',
    topicId: 'topic-matrix-union',
    tags: ['0-based', '1-based', '下标换算', '必背'],
  },
  {
    id: 'cram-unit-02-pow2-log2',
    category: 'units',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第1/6/8章 · 数量级换算',
    title: '存储单位换算、$2^k$ 常用幂次与 $\\lfloor\\log_2 n\\rfloor+1$ 树高/折半速算表',
    recallPrompt: '默写 Byte/KB/MB/GB 进制、$2^0\\dots 2^{16}$ 关键幂次，以及 $n=100, 1000, 1024$ 时的完全二叉树高 / 折半最多比较次数：',
    coreAnswer:
      '- **存储单位（二进制 $2^{10}=1024$ 进制）**：$1\\text{ Byte} = 8\\text{ bit}$；$1\\text{ KB} = 2^{10} = 1024\\text{ B}$；$1\\text{ MB} = 2^{20}\\text{ B}$；$1\\text{ GB} = 2^{30}\\text{ B}$；$1\\text{ TB} = 2^{40}\\text{ B}$。\n- **树高 / 折半查找最多比较次数速算公式**：只要 $2^{h-1} \\le n \\le 2^h - 1$，立刻得出 $h = \\lfloor\\log_2 n\\rfloor + 1$！',
    table: {
      caption: '考场高频 2 的幂次与树高 / 折半次数瞬查表',
      headers: ['幂次 $2^k$', '精确值', '对应 $n$ 范围', '树高 / 折半最多次数 $\\lfloor\\log_2 n\\rfloor+1$'],
      rows: [
        ['$2^5,\\ 2^6,\\ 2^7$', '$32,\\ 64,\\ 128$', '$n = 100 \\in [64, 127]$', '**$7$ 层 / 最多 $7$ 次**'],
        ['$2^8,\\ 2^9$', '$256,\\ 512$', '$n = 500 \\in [256, 511]$', '**$9$ 层 / 最多 $9$ 次**'],
        ['$2^{10}$', '**$1024$**（1K）', '$n = 1000 \\in [512, 1023]$', '**$10$ 层 / 最多 $10$ 次**'],
        ['$2^{10}$ 整幂边界', '$1024$', '$n = 1024 = 2^{10}$', '**$11$ 层 / 最多 $11$ 次**（刚好进新一层！）'],
        ['$2^{11},\\ 2^{12}$', '$2048,\\ 4096$', '$n = 2024 \\in [1024, 2047]$', '**$11$ 层 / 最多 $11$ 次**'],
        ['$2^{15},\\ 2^{16}$', '$32768,\\ 65536$', '16 位无符号整型上限 $65535$', '$16$ 层 / $16$ 次'],
      ],
    },
    mnemonic: '夹在 2^(h-1) 与 2^h-1 之间就是 h 层；1000 刚好 10 层，1024 满进 11 层！',
    pitfall: '头号易错边界：$n=1024=2^{10}$ 不是 10 层而是 **11 层**（前 10 层满二叉树只有 $2^{10}-1=1023$ 个结点，第 1024 个独占第 11 层！）。',
    corpusId: 'tb-06024',
    tags: ['存储单位', '2的幂', '树高', '折半查找'],
  },
  {
    id: 'cram-unit-03-c-sizeof',
    category: 'units',
    roi: 'S',
    chapterId: 'ch5',
    chapterLabel: '第2/5章 · C 内存字节基准',
    title: 'C 语言基本类型字节数、`struct` 对齐与 `union` 共用体大小换算',
    recallPrompt: '算顺序表/数组地址偏移或广义表结点大小时，各 C 类型占多少字节？`struct` 与 `union` 怎么换算总字节数？',
    coreAnswer:
      '- **基本类型常见考场基准**：`char` $= 1\\text{ B}$，`short` $= 2\\text{ B}$，`int` / `float` $= 4\\text{ B}$，`double` $= 8\\text{ B}$；指针（如 `next`/`lchild`）在 32 位机占 **$4\\text{ B}$**、64 位机占 **$8\\text{ B}$**（若题干明确给出元素占 $L$ 字节则以题干为准）。\n- **`struct` 结构体**：各成员顺序排布，总大小 $=$ 各成员空间之和（若考虑内存对齐，须为最大成员对齐值的整数倍）。\n- **`union` 共用体**：所有成员**共享同一块起始地址**，总大小 $= \\max(\\text{各成员字节数})$！\n- **广义表头尾链表结点大小**：`tag` + `union { atom; struct { hp, tp }; }`，只占一个 `tag` 加两个分支中较大的那一个，绝不把 `atom` 和 `{hp, tp}` 相加！',
    mnemonic: 'struct 相加，union 取 max；算地址永远看题干给的 L 字节！',
    pitfall: '求二维数组字节地址时，题目常问「`A[i][j]` 的首地址」或「末尾字节地址」：若首地址为 $X$、每元素占 $L$ 字节，则该元素占用 $[X,\\ X+L-1]$，末尾字节地址要 $-1$！',
    corpusId: 'tb-05517',
    topicId: 'topic-matrix-union',
    tags: ['字节换算', 'sizeof', 'union', 'struct'],
  },
  {
    id: 'cram-unit-04-addr-hex',
    category: 'units',
    roi: 'S',
    chapterId: 'ch5',
    chapterLabel: '第5章 · 地址与进制换算',
    title: '元素个数 $\\leftrightarrow$ 字节偏移 $\\leftrightarrow$ 十六进制/十进制地址换算',
    recallPrompt: '数组题给基址 `1000` 或 `0x1000`，如何把元素差 $\\Delta k$ 准确换算成目标地址（且不丢单位）？',
    coreAnswer:
      '$$\\text{目标地址} = \\text{已知基址} + \\Delta k \\times L$$\n1. **统一先算元素差 $\\Delta k$**（如行优先 $\\Delta k = (i-c_1)n + (j-c_2)$），切忌中途就乘 $L$；\n2. **再乘单位元素字节数 $L$**（若题干说「每个元素占 2 个存储单元/字节」，$L=2$）；\n3. **反向推未知点**：已知 `LOC(A[p][q])` 求 `LOC(A[i][j])`，直接作差 $\\text{LOC}(i,j) = \\text{LOC}(p,q) + (\\Delta k_{ij} - \\Delta k_{pq})\\times L$，无需倒推基址 `LOC(0,0)`！\n4. **十六进制换算**：`10=A, 11=B, 12=C, 13=D, 14=E, 15=F`；十进制字节偏移 $\\Delta B$ 转十六进制除 16 取余，如 $20_{10} = 14_{16} \\Rightarrow \\texttt{0x1000} + 20 = \\texttt{0x1014}$。',
    mnemonic: '先算格数差 Δk，最后一步才乘 L；已知任意一点直接做差不用求 0,0！',
    pitfall: '经典陷阱：题干给的是 `LOC(A[0][0])=100`，却问「`A[5][6]` 存放在一维数组的第几个单元（下标）」——问下标**不乘 $L$**，问存储地址才**乘 $L$**！',
    corpusId: 'tb-05041',
    topicId: 'topic-matrix-union',
    tags: ['地址换算', '十六进制', '偏移量'],
  },
  {
    id: 'cram-unit-05-edge-level-height',
    category: 'units',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 边/点/层/高换算',
    title: '点数、边数、路径长度、层数与树高的 $\\pm 1$ 换算铁律',
    recallPrompt: '路径长度数的是「边」还是「点」？树高、深度、层数、森林边数之间如何精准 $\\pm 1$ 换算？',
    coreAnswer:
      '- **单棵树点数 $n$ ↔ 边数 $e$**：$e = n - 1$（每个非根结点恰有 1 条入边）。\n- **含 $t$ 棵树的森林 ↔ 边数 $e$**：$e = n - t$（故森林转二叉链表非空分支少，或无向图 $c$ 个连通分量生成森林恰有 $n - c$ 条边）。\n- **路径长度 $l$ ↔ 经过结点数**：路径长度 $=$ 经过的**分支（边）数** $=$ 经过结点数 $- 1$。\n- **哈夫曼编码位数 $l_i$ ↔ 叶子所在层数 ↔ 树高 $h$**（广工教材与 PPT 均约定**根在第 1 层**）：\n  - 叶子深度/层数 $= l_i + 1$\n  - **树高 $h = \\max(l_i) + 1$**（最长编码有 5 位 $\\Rightarrow$ 树高 $= 6$！）。',
    mnemonic: '路径数边，高度数点：树高 = 最长路径(码长) + 1；树边 = 点 - 1，森林边 = 点 - 树数！',
    pitfall: '算 WPL 时用**边数 $l_i$**（根到根为 0），算树高时用**层数**（根在第 1 层）；两者永远相差 1！',
    corpusId: 'tb-06943',
    problemId: 'exam654-comp-6',
    tags: ['路径长度', '树高换算', '森林边数'],
  },
  {
    id: 'cram-unit-06-huffman-freq',
    category: 'units',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 哈夫曼频率换算',
    title: '哈夫曼频率小数 $\\leftrightarrow$ 整数权值与平均码长 $\\bar{L}$ 换算',
    recallPrompt: '题目给出小数频率（如 `0.07, 0.19, ...`）时怎么无误差建树？WPL 与平均码长 $\\bar{L}$ 怎么换算？',
    coreAnswer:
      '1. **放大化整建树**：将所有两位小数频率统一**乘以 $100$**（三位小数乘 $1000$）化为整数权值 $W_i = 100 w_i$，先校验 $\\sum W_i = 100$，全程用整数做加法防小数点错位；\n2. **还原真实 WPL**：算出整数版 $\\mathrm{WPL}_{\\text{整}} = \\sum W_i l_i = \\sum \\text{非叶整数权}$ 后，直接除以 $100$：\n$$\\mathrm{WPL} = \\bar{L} = \\frac{\\mathrm{WPL}_{\\text{整}}}{100}$$\n3. **若权值之和 $\\sum w_i \\neq 1$（如给出现频次整数）**：$\\mathrm{WPL} = \\sum w_i l_i$，而**平均码长**须除以总频次：$\\bar{L} = \\dfrac{\\mathrm{WPL}}{\\sum w_i}$！',
    mnemonic: '小数全乘 100 化整建树，算完 WPL 再除 100；给频次求平均码长要除以总频次！',
    pitfall: '如果题干给的是整数频次（和不为 1）却问「平均编码长度」，直接答 WPL 忘了除以 $\\sum w_i$ 会直接扣分！',
    corpusId: 'tb-06943',
    problemId: 'exam654-comp-6',
    topicId: 'topic-huffman',
    tags: ['哈夫曼', '平均码长', '化整换算'],
  },
  {
    id: 'cram-unit-07-bigo-log-base',
    category: 'units',
    roi: 'A',
    chapterId: 'ch1',
    chapterLabel: '第1章 · 复杂度对数换算',
    title: '大 $O$ 渐近换算：对数换底、常数消去与循环次数换算公式',
    recallPrompt: '大 $O$ 中 $\\log_3 n$ 能否换算为 $\\log_2 n$？$2^n$ 与 $3^n$ 呢？常见嵌套循环对应的量级怎么换算？',
    coreAnswer:
      '- **对数换底公式**：$\\log_a n = \\dfrac{\\log_2 n}{\\log_2 a} = c\\cdot\\log_2 n \\implies O(\\log_a n) = O(\\log_2 n)$（大 $O$ 中对数底数常数可忽略，常简记 $O(\\log n)$）。\n- **指数底数不可互换**：$3^n = (1.5)^n \\cdot 2^n$，比值趋向 $\\infty$，故 **$O(2^n) \\neq O(3^n)$**！\n- **高频循环换算速查**：\n  - `for(i=1; i<=n; i*=2)` $\\Rightarrow 2^t \\le n \\Rightarrow O(\\log_2 n)$\n  - `for(i=1; i*i<=n; i++)` $\\Rightarrow t^2 \\le n \\Rightarrow O(\\sqrt{n})$\n  - `for(i=1; i<=n; i++) for(j=1; j<=i; j++)` $\\Rightarrow \\frac{n(n+1)}{2} \\Rightarrow O(n^2)$\n  - `for(i=1; i<=n; i++) for(j=1; j<=n; j+=i)`（调和级数 $\\sum\\frac{n}{i}\\approx n\\ln n$）$\\Rightarrow O(n\\log_2 n)$',
    mnemonic: '对数底数随便换，指数底数绝不换；倍增 log n、开方 √n、三角 n²、调和 n log n！',
    pitfall: '看见两层 `for` 嵌套不要条件反射写 $O(n^2)$！若内层步长是 `j*=2` 则是 $O(n\\log n)$，若内层 `j+=i` 则是调和级数 $O(n\\log n)$！',
    corpusId: 'tb-00347',
    problemId: 'exam654-mcq-1',
    tags: ['时间复杂度', '对数换底', '循环换算'],
  },
  {
    id: 'cram-unit-08-btree-order',
    category: 'units',
    roi: 'A',
    chapterId: 'ch8',
    chapterLabel: '第8章 · B 树阶数换算',
    title: '$m$ 阶 B 树：阶数 $m$ $\\leftrightarrow$ 分支数 / 关键字数 / 失败叶结点数换算',
    recallPrompt: '给定 $m$ 阶 B 树（如 3 阶、4 阶、5 阶），根结点与非根结点的子树数、关键字数范围如何立即换算？',
    coreAnswer:
      '对任意 $m$ 阶 B 树（每结点关键字数 $=$ 子树数 $- 1$）：',
    table: {
      caption: 'm 阶 B 树结点上下界换算总表',
      headers: ['结点类型', '子树（分支）数范围', '关键字数范围', '常见阶数 $m=3 / 4 / 5$ 键数'],
      rows: [
        ['**根结点**（非叶）', '$[2,\\ m]$', '$[1,\\ m-1]$', '$m=3:[1,2]$ · $m=4:[1,3]$ · $m=5:[1,4]$'],
        ['**非根内部结点**', '$[\\lceil m/2\\rceil,\\ m]$', '**$[\\lceil m/2\\rceil-1,\\ m-1]$**', '$m=3:[1,2]$ · $m=4:[1,3]$ · $m=5:[2,4]$'],
        ['**外部失败叶结点**', '—', '含 $N$ 个关键字 $\\Rightarrow$ 必有 **$N + 1$** 个失败叶', '所有叶结点都在同一最底层'],
      ],
    },
    mnemonic: '关键字永远比分支少 1；非根下限记 ceil(m/2)-1，上限 m-1；N 键必配 N+1 失败叶！',
    pitfall: '5 阶 B 树非根最少关键字是 $\\lceil 5/2\\rceil - 1 = 3 - 1 = 2$（**向上取整**再减 1，切忌向下取整算成 1！）。',
    corpusId: 'tb-15469',
    tags: ['B树', '阶数换算', '上下界'],
  },
  {
    id: 'cram-unit-09-hash-alpha',
    category: 'units',
    roi: 'S',
    chapterId: 'ch8',
    chapterLabel: '第8章 · 哈希表长/模数/α 换算',
    title: '哈希表装填因子 $\\alpha$、表长 $m$ 与除留余数模数 $p$ 换算关系',
    recallPrompt: '已知装填因子 $\\alpha$、关键字个数 $n$、表长 $m$、模数 $p$，它们之间如何换算？算不成功 ASL 到底除以 $m$ 还是除以 $p$？',
    coreAnswer:
      '- **装填因子换算**：$\\alpha = \\dfrac{\\text{填入记录数 } n}{\\text{哈希表长度 } m}$ $\\Longleftrightarrow$ 表长 $m = \\lceil n / \\alpha \\rceil$（如 $n=10,\\ \\alpha\\le 0.75 \\Rightarrow m\\ge 14$）。\n- **模数 $p$ 选取**：$H(k) = k \\bmod p$ 中 $p$ 取 **$\\le m$ 的最大素数**（如 $m=13\\Rightarrow p=13$，$m=16\\Rightarrow p=13$，$m=12\\Rightarrow p=11$）。\n- **ASL 分母铁律**：\n  - $\\mathrm{ASL}_{\\text{成功}}$ 分母 $= \\mathbf{n}$（表中实际存入的关键字个数）；\n  - $\\mathrm{ASL}_{\\text{不成功}}$ 分母 $= \\mathbf{p}$（即哈希函数的值域入口总数 $0\\dots p-1$，**不是表长 $m$，也不是 $n$**！）。',
    mnemonic: 'α = n/m；p 取 ≤m 最大质数；成功除以 n，失败除以模数 p！',
    pitfall: '例：表长 $m=13$，$H(k)=k\\bmod 11$，存入 $n=8$ 个元素 → 成功除以 $8$，不成功只统计地址 `0..10` 共 **11 个入口**除以 **11**（绝不除以 13！）。',
    corpusId: 'tb-15507',
    tags: ['哈希表', '装填因子', 'ASL分母'],
  },
  {
    id: 'cram-unit-10-graph-degree-edge',
    category: 'units',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 图度与边数换算',
    title: '图顶点数 $n$、边/弧数 $e$、度数与邻接表结点数换算公式',
    recallPrompt: '无向图与有向图中，总度数、边数、邻接矩阵非零元数、邻接表边结点数如何精确换算？',
    coreAnswer:
      '- **无向图**：$\\sum \\mathrm{TD}(v_i) = 2e$ $\\Rightarrow$ **奇度顶点必为偶数个**；邻接矩阵非零元 $= 2e$；邻接表共有 $n$ 个表头 + **$2e$ 个边结点**。\n- **有向图**：$\\sum \\mathrm{ID}(v_i) = \\sum \\mathrm{OD}(v_i) = e$；邻接矩阵非零元 $= e$；邻接表共有 $n$ 个表头 + **$e$ 个弧结点**。\n- **稀疏图 vs 稠密图分界经验**：一般当 $e < n\\log_2 n$ 视为稀疏图（用邻接表 / Kruskal），否则偏稠密（用邻接矩阵 / Prim）。',
    mnemonic: '无向成双（度之和=2e、边结点=2e），有向成单（入度和=出度和=e、弧结点=e）！',
    pitfall: '问「无向图邻接表有多少个边表结点」时一定要乘 $2$（$2e$ 个），而邻接多重表每条无向边只需 $1$ 个边结点（$e$ 个）！',
    corpusId: 'tb-11408',
    topicId: 'topic-graph-storage-trav',
    tags: ['握手定理', '邻接表', '度与边换算'],
  },
];

// ==================== 3. 高频秒杀二级结论 (18 items) ====================
const COROLLARY_ITEMS: CramItem[] = [
  {
    id: 'cram-cor-01-cbt-parity',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 完全二叉树',
    title: '完全二叉树「奇偶定 $n_1$」3 秒秒杀叶子与分支数',
    recallPrompt: '给定含 $n$ 个结点的完全二叉树（如 $n=767$ 或 $n=1000$），如何在 3 秒内直接报出 $n_0, n_1, n_2$？',
    coreAnswer:
      '由 $n = n_0 + n_1 + n_2 = 2n_0 + n_1 - 1$ 且完全二叉树 $n_1 \\in \\{0, 1\\}$ 立即得：\n- **$n$ 为奇数** $\\implies n_1 = 0,\\quad n_0 = \\dfrac{n+1}{2},\\quad n_2 = \\dfrac{n-1}{2}$；\n- **$n$ 为偶数** $\\implies n_1 = 1,\\quad n_0 = \\dfrac{n}{2},\\quad n_2 = \\dfrac{n}{2} - 1$。\n- **万能合一式**：叶子数 **$n_0 = \\lceil n/2 \\rceil$**，最后一个非叶结点编号为 **$\\lfloor n/2 \\rfloor$**！',
    mnemonic: '完全树看奇偶：奇则 n1=0、偶则 n1=1；叶子数永远等于 ceil(n/2)！',
    pitfall: '只适用于**完全二叉树**！普通二叉树 $n_1$ 可以是任意非负整数，不能直接用奇偶判定！',
    corpusId: 'tb-06024',
    problemId: 'exam592-fill-bt-glist',
    topicId: 'topic-bt-props-unique',
    tags: ['完全二叉树', '奇偶定n1', '秒杀结论'],
  },
  {
    id: 'cram-cor-02-bt-extrema',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 二叉树极值',
    title: '高 $h$ 二叉树 / 完全二叉树结点数极值 + 第 $i$ 层最少结点',
    recallPrompt: '高为 $h$ 的普通二叉树与完全二叉树，分别最少、最多有多少个结点？已知有 $n_0$ 个叶子最少共几个结点？',
    coreAnswer:
      '- **高 $h$ 普通二叉树**：最少 **$h$** 个（单支斜树），最多 **$2^h - 1$** 个（满二叉树）。\n- **高 $h$ 完全二叉树**：最少 **$2^{h-1}$** 个（前 $h-1$ 层满 + 第 $h$ 层仅 1 个），最多 **$2^h - 1$** 个。\n- **含 $n_0$ 个叶子的二叉树**：最少总结点数 $= 2n_0 - 1$（令 $n_1 = 0$）；最大总结点数无上限（可任意插度 1 结点），但若限定高度 $h$ 则有上限。',
    mnemonic: '普通最少 h、完全最少 2^(h-1)、满树最多 2^h-1；已知叶子求最少总点令 n1=0 得 2n0-1！',
    pitfall: '问「高度为 $h$ 的完全二叉树至少有多少个结点」选 **$2^{h-1}$**，切忌错选成 $2^{h-1}-1$（那是高 $h-1$ 的满树！）或 $h$！',
    corpusId: 'tb-06024',
    topicId: 'topic-bt-props-unique',
    tags: ['极值', '完全二叉树', '满二叉树'],
  },
  {
    id: 'cram-cor-03-huffman-nonleaf',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 哈夫曼树',
    title: '哈夫曼树 WPL 双法验算结论：$\\mathrm{WPL} =$ 所有非叶分支结点权值之和',
    recallPrompt: '画完哈夫曼树后，如何不数任何路径长度，仅靠加法 5 秒验算 WPL 是否算对？',
    coreAnswer:
      '因为每个叶子权值 $w_i$ 在自底向上合并到根的过程中恰好被累加进其 $l_i$ 个祖先分支结点中，所以：\n$$\\mathrm{WPL} = \\sum_{\\text{叶子 }i} w_i l_i = \\sum_{\\text{所有非叶分支结点 }u} W(u)$$\n例如 A卷654 综6 的 7 个非叶结点为 `5, 11, 17, 28, 40, 60, 100`，直接相加 $= 261 \\Rightarrow \\mathrm{WPL} = 2.61$！\n同时，哈夫曼树无度为 1 结点，总点数恒为 **$2n-1$**（必为奇数），**且最优前缀码树形不唯一，但最小 WPL 恒唯一**。',
    mnemonic: 'WPL 等于圆圈（非叶分支）全相加！两法算完一致 = 100% 满分无误！',
    pitfall: '绝不能把叶子权值也加进去！是「所有非叶分支结点之和」单独就等于 WPL！',
    corpusId: 'tb-06943',
    problemId: 'exam654-comp-6',
    topicId: 'topic-huffman',
    tags: ['哈夫曼', 'WPL验算', '二级结论'],
  },
  {
    id: 'cram-cor-04-bt-trav-mirror',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 二叉树遍历',
    title: '先序 / 中序 / 后序序列重合或互逆的 4 条秒杀形态结论',
    recallPrompt: '什么形状的二叉树满足「先序=中序」「后序=中序」「先序=后序逆序」？先序 $u$ 在 $v$ 前、后序 $u$ 在 $v$ 后说明什么？',
    coreAnswer:
      '1. **先序 $=$ 中序** $\\iff$ 任一结点均**无左子树**（纯右斜单支树）；\n2. **后序 $=$ 中序** $\\iff$ 任一结点均**无右子树**（纯左斜单支树）；\n3. **先序 $=$ 后序的逆序** $\\iff$ 任一结点**至多只有 1 个孩子**（高 $= n$ 的任意折线单支树，含左斜/右斜/之字形）；\n4. **先序 $=$ 后序** $\\iff$ 空树或仅有 1 个根结点；\n5. **祖先判定律**：先序中 $u$ 在 $v$ 之前，且后序中 $u$ 在 $v$ 之后 $\\iff$ **$u$ 是 $v$ 的祖先**！',
    mnemonic: '先=中无左，后=中无右，先=后逆至多一孩；先在前、后在后，必为祖先！',
    pitfall: '「先序是后序的逆序」不仅包含纯左斜和纯右斜，任何**每层只有一个结点**的之字形单支树都满足！',
    corpusId: 'tb-06687',
    topicId: 'topic-bt-props-unique',
    tags: ['遍历形态', '祖先判定', '高频选择'],
  },
  {
    id: 'cram-cor-05-forest-null-ptr',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 树与森林转二叉',
    title: '森林转二叉树后的空左/空右指针数 & 遍历对应铁律',
    recallPrompt: '含 $n$ 个结点、$k$ 棵树、$m$ 个非叶结点的森林转成二叉树后，空左指针有几个？空右指针有几个？',
    coreAnswer:
      '按「左孩子右兄弟」转换（森林共有 $n$ 结点、$k$ 棵树、$m$ 个非终端结点、$n-m$ 个叶子）：\n- **左指针 `lchild == NULL` 的结点数** $=$ 原森林中**没有孩子的结点数** $=$ **原森林的叶子数 $n - m$**；\n- **右指针 `rchild == NULL` 的结点数** $=$ 每个非终端结点的最后一个孩子（共 $m$ 个）+ 最右一棵树的根（$1$ 个）$= \\mathbf{m + 1}$！\n- **根的右链结点数** $=$ 原森林的树棵数 **$k$**（单树 $k=1$ 故根无右子树）。\n- **遍历对应**：**树先根 $=$ 二叉先序；树后根 $=$ 二叉中序**；森林先序 $=$ 二叉先序；森林中序 $=$ 二叉中序。',
    mnemonic: '左空=原叶子数，右空=原非叶数+1，根右链长=森林树数；树后根=二叉中序！',
    pitfall: '408 与广工期末超高频选择题！求「对应二叉树中右指针域为空的结点个数」直接套 **$m + 1$**（非叶结点数 $+1$），3 秒出答案！',
    corpusId: 'tb-06925',
    topicId: 'topic-tree-forest-trav',
    tags: ['森林转二叉', '右指针为空', '树后根=中序'],
  },
  {
    id: 'cram-cor-06-stack-pop-rule',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch3',
    chapterLabel: '第3章 · 栈出栈序列',
    title: '合法出栈序列「降序禁区」秒杀法则 + 卡特兰数 $C_1..C_5$',
    recallPrompt: '面对 `1,2,3,4,5` 进栈，如何 2 秒淘汰掉非法出栈选项？前 5 项卡特兰数是多少？',
    coreAnswer:
      '- **3 秒判非法法则**：在出栈序列中，盯住任意元素 $x$，它**后面所有比 $x$ 小的元素必须按严格降序排列**！只要能找到三元组「大 — 最小 — 中」（例如 `4 ... 1 ... 3` 或 `3, 1, 2`），立刻判**非法**！\n- **卡特兰数（$n$ 元素合法出栈数 $= n$ 结点不同二叉树数）**：\n$$C_1 = 1,\\quad C_2 = 2,\\quad C_3 = 5,\\quad C_4 = 14,\\quad C_5 = 42$$\n- **特例秒杀**：若输出序列以 $p_1 = n$ 开头，则必为全逆序 $n, n-1, \\dots, 1$（仅 1 种）；若第 $i$ 个出栈的是 $n$，则剩余元素必须逆序。',
    mnemonic: '大后面所有小的必须严格降序（见「大-小-中」必错）；卡特兰背 1, 2, 5, 14, 42！',
    pitfall: '注意前提是入栈顺序为 `1, 2, ..., n` 且随时可出栈；若题目给的入栈序列本身不是 `1..n`，先给入栈序列编上序号 `1..n` 再套法则！',
    corpusId: 'tb-04460',
    problemId: 'exam654-mcq-stack',
    tags: ['出栈序列', '卡特兰数', '秒杀'],
  },
  {
    id: 'cram-cor-07-graph-connect-edges',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 图连通边数极值',
    title: '$n$ 顶点图：连通最少 / 确保连通最少 / 非连通最多 / 强连通最少边数',
    recallPrompt: '给定 $n$ 个顶点的图，请立刻说出无向连通最少边、**确保连通**最少边、非连通最多边、有向强连通最少弧！',
    coreAnswer:
      '高频必背 4 个数字公式（常以 $n=6, 7, 8$ 直接出选择填空）：\n1. **无向图连通最少边数**：$n - 1$（生成树）；\n2. **无向图非连通最多边数**：把 $n-1$ 个点连成完全图 + 留 1 个孤立点 $\\implies \\dfrac{(n-1)(n-2)}{2}$；\n3. **无向图「确保任何情况都连通」最少边数**：再加 1 条边把孤立点拉入 $\\implies \\mathbf{\\dfrac{(n-1)(n-2)}{2} + 1}$；\n4. **有向图强连通最少弧数**：首尾相连成单向大环 $\\implies \\mathbf{n}$ 条弧（最多 $n(n-1)$ 条）。',
    mnemonic: '连通 n-1，非连通最多 C(n-1,2)，确保连通再 +1；有向强连通最少 n 条环！',
    pitfall: '审题紧盯「**最少**多少边能连通（$n-1$）」vs「**至少**多少边才能**确保**连通（$\\frac{(n-1)(n-2)}{2}+1$）」——两字之差答案天壤之别！',
    corpusId: 'tb-11408',
    topicId: 'topic-graph-storage-trav',
    tags: ['确保连通', '强连通', '图边数极值'],
  },
  {
    id: 'cram-cor-08-adjmatrix-props',
    category: 'corollaries',
    roi: 'A',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 邻接矩阵性质',
    title: '邻接矩阵四大二级性质：行出列入、对称性、$A^k$ 路径数、DAG 上三角',
    recallPrompt: '关于图的邻接矩阵 $A$，有哪些 1 秒出答案的高频结论？',
    coreAnswer:
      '1. **唯一性**：确定顶点编号后，邻接矩阵**唯一**（邻接表因边表顺序不同而不唯一）；\n2. **求度口诀**：无向图 $A$ 对称，第 $i$ 行（或列）非零元数 $=$ 顶点 $i$ 的度；有向图**「行出列入」**（行非零 $=$ 出度，列非零 $=$ 入度）；\n3. **幂矩阵意义**：$A^k[i][j]$ 等于从顶点 $i$ 到顶点 $j$ **长度为 $k$ 的路径条数**；\n4. **DAG 判据**：有向图无环（存在拓扑序列）$\\iff$ 适当重排顶点编号后，邻接矩阵主对角线及其下方全为 0（**严格上三角矩阵**）！',
    mnemonic: '矩阵唯一表不唯一，有向「行出列入」，A^k 算 k 步路径，无环可化严格上三角！',
    pitfall: '带权网（含权值与 $\\infty$）中，无边处存 $\\infty$（不是 0），统计度数看的是「既非 0 又非 $\\infty$」的元素个数！',
    corpusId: 'tb-10105',
    topicId: 'topic-graph-storage-trav',
    tags: ['邻接矩阵', '行出列入', '上三角'],
  },
  {
    id: 'cram-cor-09-mst-uniqueness',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 最小生成树',
    title: '最小生成树（MST）唯一性、安全边定理与回路最大边淘汰律',
    recallPrompt: '什么时候 MST 唯一？边权相等时 MST 总权值还唯一吗？最小边一定在 MST 里吗？',
    coreAnswer:
      '1. **唯一性充分条件**：若连通无向网中**所有边的权值互不相等**，则其 MST **唯一**（但反之不成立：即便有等权边，只要不出现在关键替换位，MST 仍可能唯一）；\n2. **总权值恒唯一**：无论 MST 形态有几棵，它们的**最小总权值和**一定完全相等；\n3. **必选律（割性质）**：跨越任意割 $(U, V-U)$ 的**唯一最轻边**（含全图唯一最小边）必属于每一棵 MST；\n4. **必弃律（环性质）**：任意回路中权值**严格最大**的那条边必不属于任何 MST！',
    mnemonic: '权值全异必唯一，等权形态可多但总权唯一；割最轻必选，环最重必弃！',
    pitfall: '判断题高频坑：「若无向连通图有相同权值的边，则最小生成树一定不唯一」——**错**！反例：本身就是一棵树且边权全为 1，MST 依然唯一！',
    corpusId: 'tb-10549',
    topicId: 'topic-mst-prim-kruskal',
    tags: ['MST唯一性', '割性质', '判断必考'],
  },
  {
    id: 'cram-cor-10-topo-unique-aoe',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · AOV 与 AOE',
    title: '拓扑序列唯一判定 + AOE 多关键路径加速工期铁律',
    recallPrompt: 'DAG 什么时候拓扑序列唯一？AOE 存在多条关键路径时，加快一条关键活动能否缩短总工期？',
    coreAnswer:
      '- **拓扑序列唯一 $\\iff$ DAG 中存在哈密顿有向路径**（即每一轮入度为 0 的顶点恰只有 1 个，相邻两顶点之间必有直接有向弧）；\n- **DFS 求逆拓扑序**：对无环有向图执行 DFS，按顶点**退出递归（完成访问）的先后次序**记录即得**逆拓扑序列**，反转即为拓扑序列！\n- **AOE 缩短工期铁律**：若源到汇存在**多条并行关键路径**，仅加快其中某一条支路上的非公共关键活动，**不能**缩短总工期！必须加快**所有关键路径的交集（公共关键活动）**，或让**每条关键路径同时缩短**！',
    mnemonic: '拓扑唯一每步仅一入度零；DFS 退出序=逆拓扑序；多关键路径只加速单支无效！',
    pitfall: '选择题必考：「缩短任一关键活动的时间，工程总工期必然缩短」——**错**！存在多条关键路径时，只缩短非公共关键活动总工期不变！',
    corpusId: 'tb-10836',
    problemId: 'exam592-calc-1-aoe',
    topicId: 'topic-aov-aoe',
    tags: ['拓扑唯一', 'DFS逆拓扑', '多关键路径'],
  },
  {
    id: 'cram-cor-11-binsearch-tree',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch8',
    chapterLabel: '第8章 · 折半查找判定树',
    title: '折半查找判定树必为平衡二叉树（且非任意完全二叉树！）',
    recallPrompt: '含 $n$ 个有序元素的折半查找判定树有哪些必背结构结论？给定 `mid = floor((low+high)/2)` 时左右子树大小差怎样？',
    coreAnswer:
      '1. **必是平衡二叉树（AVL）**：任意结点左右子树高度差 $\\le 1$，树高 $h = \\lfloor\\log_2 n\\rfloor + 1$；\n2. **左右子树结点数差 $\\le 1$**：\n   - 采用向下取整 `mid = floor((low+high)/2)` 时，对每个结点恒有 **右子树结点数 $-$ 左子树结点数 $\\in \\{0, 1\\}$**（右比左至多多 1）；\n   - 采用向上取整 `ceil` 时，左比右至多多 1；\n3. **失败结点数**：共有 **$n + 1$** 个外部失败结点，全部落在最底两层（第 $h$ 层与 $h+1$ 层）；\n4. **关键字序列**：判定树的中序遍历就是原有序表本身！',
    mnemonic: '折半判定树=平衡树，floor 取中右≥左差≤1，失败叶 n+1 全在底两层！',
    pitfall: '高难选择题：给 4 棵树问「哪棵可能是折半查找判定树」→ 立即检查每结点是否严格满足同一取整口径（全右≥左 或 全左≥右，绝不能上面左多下面右多！）！',
    corpusId: 'tb-13198',
    tags: ['折半判定树', '平衡二叉树', '408高频'],
  },
  {
    id: 'cram-cor-12-avl-fib',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch8',
    chapterLabel: '第8章 · AVL 树',
    title: '高 $h$ AVL 树最少结点数数列 $N_h = N_{h-1}+N_{h-2}+1$（直接背前 7 项！）',
    recallPrompt: '高为 $h$（$h=1..7$）的平衡二叉树最少含多少个结点？已知 20 个结点最大树高是多少？',
    coreAnswer:
      '当所有非叶结点平衡因子全为 $\\pm 1$ 时结点数最少，递推 $N_0=0,\\ N_1=1,\\ N_h = N_{h-1}+N_{h-2}+1 = F_{h+2}-1$：\n$$N_1 = 1,\\quad N_2 = 2,\\quad N_3 = 4,\\quad N_4 = 7,\\quad N_5 = 12,\\quad N_6 = 20,\\quad N_7 = 33$$\n- **反向求最大树高**：给 $n$ 个结点，找到最大的 $h$ 使得 $N_h \\le n$！例如 $n=20$ 时 $N_6=20 \\le 20 < N_7=33 \\implies$ 最大高度 $= 6$！',
    mnemonic: '死背数列「1, 2, 4, 7, 12, 20, 33」（每项等于前两项之和再 +1）！',
    pitfall: '注意「高 $h$ AVL 最少结点」全取 $|\\mathrm{BF}|=1$，不要和完全二叉树最少结点 $2^{h-1}$ 搞混（$h=4$: 完全树最少 8，AVL 最少 7）！',
    corpusId: 'tb-13396',
    tags: ['AVL', '最少结点', '斐波那契'],
  },
  {
    id: 'cram-cor-13-bst-in-del',
    category: 'corollaries',
    roi: 'A',
    chapterId: 'ch8',
    chapterLabel: '第8章 · 二叉排序树 BST',
    title: 'BST 形态敏感性、插入必为叶子 & 删除两孩子结点替代律',
    recallPrompt: 'BST 插入新结点一定在什么位置？输入序列有序时 BST 退化成什么？删除度为 2 结点怎么替代？',
    coreAnswer:
      '1. **中序必递增**：BST 中序遍历一定是严格递增序列；\n2. **插入必作新叶子**：新插入关键字一定挂在某失败空指针处成为新叶子（绝不改动原树已有结点的父子关系）；\n3. **初始有序退化**：输入关键字正序或逆序时，BST 退化为单支斜树，树高 $n$，查找退化至 $O(n)$；\n4. **删度为 2 结点**：用其**中序直接前驱（左子树最右下结点）**或**中序直接后继（右子树最左下结点）**的值顶替，再删该替代结点（替代结点度必 $\\le 1$）；\n5. **删后再插是否恢复原树**：删**叶子**再重插必恢复原树；删**分支结点**再重插结构可能改变！',
    mnemonic: 'BST 中序递增、插入必成叶、有序退单链、删双孩找左最右或右最左！',
    pitfall: '判断题常考「在 BST 中删除一个结点后再重新插入该结点，得到的 BST 与原树相同」——**错**！只有删除的是叶子结点时才一定相同！',
    corpusId: 'tb-13396',
    tags: ['BST', '删除替代', '形态退化'],
  },
  {
    id: 'cram-cor-14-sort-fixed-pos',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch9',
    chapterLabel: '第9章 · 内部排序',
    title: '「每趟至少确定 1 个元素最终位置」的四大排序（秒杀特征识别题！）',
    recallPrompt: '哪些排序算法每一趟都能保证至少把 1 个元素放到最终排好序的位置上？哪些不能？',
    coreAnswer:
      '- **每趟必定至少 1 个最终位置（4 种）**：\n  1. **冒泡排序**（每趟把当前最大/小沉底）；\n  2. **简单选择排序**（每趟把剩余最小换到最前）；\n  3. **快速排序**（每趟把**枢轴 pivot** 放到最终位置，且左边 $\\le$ 它、右边 $\\ge$ 它）；\n  4. **堆排序**（每趟把堆顶最大/小换至无序区末尾）。\n- **末趟前不保证任何元素已在最终位置（4 种）**：**直接插入、折半插入、希尔排序、归并排序**！\n- **快排二趟秒杀特征**：第 $k$ 趟（常规分层）快排结束后，序列中至少有 $2^k - 1$ 个元素（或至少 $k$ 个枢轴）已处最终位，且满足「左全小、右全大」！',
    mnemonic: '定终位四雄「冒选快堆」；不定终位「直折希归」！看中间结果数枢轴秒认快排！',
    pitfall: '高频真题给一趟排序后的中间序列问是哪种排序：若前 2 个或前 3 个有序但最大/小还没就位 → **直插**；若首尾已放好全局极值 → **冒泡/选择/堆**；若中间某个数左小右大 → **快排**；若按步长 $d$ 组内有序 → **希尔**！',
    corpusId: 'tb-16575',
    tags: ['排序特征', '最终位置', '秒杀识别'],
  },
  {
    id: 'cram-cor-15-sort-init-order',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch9',
    chapterLabel: '第9章 · 内部排序',
    title: '排序对「初始序列状态」的敏感性三大铁律',
    recallPrompt: '哪些排序比较次数与初始序列完全无关？初始基本有序选谁？谁最怕初始有序？',
    coreAnswer:
      '1. **比较次数与初始序列完全无关**：**简单选择排序**（恒 $\\frac{n(n-1)}{2}$）、**折半插入排序**（比较无关但移动有关！）、**归并排序**（恒 $\\Theta(n\\log n)$）、**基数排序**（不靠比较）；\n2. **移动次数与初始序列无关**：**基数排序**；**简单选择排序**移动次数最少（最多 $3(n-1)$ 次，正序 0 次）；\n3. **初始基本有序时最快**：**直接插入排序** & **带标志冒泡排序**（均降至 **$O(n)$**，仅 $n-1$ 次比较、0 次移动）；\n4. **最怕初始有序（正序或逆序）**：**快速排序**（首元作枢轴时每次划分极不平衡，时间退化至 **$O(n^2)$**、栈深退化至 **$O(n)$**！）。',
    mnemonic: '无关选折归基，有序最爱直插冒泡 O(n)，最怕有序是快排退化 n²！',
    pitfall: '高频区分：**折半插入排序**仅减少了「比较次数」（与初态无关），但「元素移动次数」仍与直插相同，故总时间复杂度依然是 **$O(n^2)$**！',
    corpusId: 'tb-16575',
    tags: ['初始有序', '比较次数', '快排退化'],
  },
  {
    id: 'cram-cor-16-sort-lowerbound',
    category: 'corollaries',
    roi: 'A',
    chapterId: 'ch9',
    chapterLabel: '第9章 · 排序下界与 Top-K',
    title: '比较排序理论下界 $\\lceil\\log_2(n!)\\rceil$ 与海量数据 Top-K / 链表排序选型',
    recallPrompt: '基于比较的内部排序最坏至少比较多少次？10 万个数找前 10 大用什么排序最快？单链表最适合哪种 $O(n\\log n)$ 排序？',
    coreAnswer:
      '- **比较排序理论下界**：$n$ 个不同元素有 $n!$ 种排列，二叉树判定树至少 $n!$ 片叶子 $\\Rightarrow$ 最坏情况比较次数至少为 **$\\lceil\\log_2(n!)\\rceil = \\Omega(n\\log_2 n)$**（如 $n=4$ 时 $\\lceil\\log_2 24\\rceil = 5$ 次！）；\n- **海量数据求前 $K$ 大/小（Top-K）**：首选**堆排序**（建堆 $O(n)$ + 调 $K$ 次 $O(K\\log_2 n)$，或维护大小为 $K$ 的小根堆 $O(n\\log_2 K)$）；\n- **单链表排序**：首选**归并排序**（指针归并仅需 $O(1)$ 辅助空间且保持稳定，$O(n\\log n)$）或直接插入排序（绝不选堆排/希尔，因为链表不支持随机存取！）。',
    mnemonic: '比较下界 ceil(log2 n!)；Top-K 必选堆排；链表 O(n log n) 必选归并！',
    pitfall: '问「5 个元素比较排序最坏最少需要几次比较」：$\\lceil\\log_2(5!)\\rceil = \\lceil\\log_2 120\\rceil = 7$ 次！',
    corpusId: 'tb-16575',
    tags: ['排序下界', 'Top-K', '链表排序'],
  },
  {
    id: 'cram-cor-17-heap-build',
    category: 'corollaries',
    roi: 'S',
    chapterId: 'ch9',
    chapterLabel: '第9章 · 堆与堆排序',
    title: '建初堆复杂度是 $O(n)$（不是 $O(n\\log n)$！）与筛选起点 $\\lfloor n/2\\rfloor$',
    recallPrompt: '对含 $n$ 个元素的无序数组自底向上建初堆，从哪个下标开始筛选？建堆时间复杂度是多少？',
    coreAnswer:
      '- **筛选起点**：从最后一个非叶结点 **$i = \\lfloor n/2 \\rfloor$** 开始，依次向根 `i = floor(n/2) .. 1` 逐个向下筛选（`SiftDown`）；\n- **建初堆时间复杂度**：错位相减求和严格为 **$O(n)$**（而非 $O(n\\log n)$！）；\n- **排序阶段**：输出堆顶并向下调整 $n-1$ 次，耗 $O(n\\log_2 n)$；\n- **向堆中插入新元素**：先放末尾再**向上调整**（`SiftUp`），耗 $O(\\log_2 n)$；\n- **升降序口诀**：排**升序建大根堆**（每次把最大换到数组末尾），排**降序建小根堆**！',
    mnemonic: '自底向上从 n/2 筛，建堆 O(n) 排序 O(n log n)；升序建大根堆，插入放尾往上浮！',
    pitfall: '高频选择坑：问「用筛选法构建含 $n$ 个元素的初始堆的时间复杂度」，正确答案是 **$O(n)$**（选 $O(n\\log n)$ 的全掉坑！）。',
    corpusId: 'tb-16575',
    tags: ['堆排序', '建堆O(n)', '大根堆'],
  },
  {
    id: 'cram-cor-18-kmp-nextval-jump',
    category: 'corollaries',
    roi: 'A',
    chapterId: 'ch4',
    chapterLabel: '第4章 · KMP 改进 nextval',
    title: '`nextval[]` 一眼推导秒杀律与极端全同串 `"aaaaa"` 特征',
    recallPrompt: '已算出 `next[]` 后，如何 10 秒写出 `nextval[]`？全相同串 `"aaaaa"` 的 1-based `next` 与 `nextval` 分别是什么？',
    coreAnswer:
      '- **递推公式（1-based，`nextval[1] = 0`）**：对 $j = 2 \\dots m$：\n$$\\mathrm{nextval}[j] = \\begin{cases} \\mathrm{nextval}[\\mathrm{next}[j]], & \\text{若 } T[j] == T[\\mathrm{next}[j]] \\\\ \\mathrm{next}[j], & \\text{若 } T[j] \\neq T[\\mathrm{next}[j]] \\end{cases}$$\n- **全相同串 `"aaaaa"` 秒杀模板（1-based）**：\n  - `next   = [0, 1, 2, 3, 4]`\n  - `nextval = [0, 0, 0, 0, 0]`（0-based 全为 `-1`！）\n- **本质原因**：既然 `T[j]` 与主串失配，而 `T[next[j]]` 和 `T[j]` 字符一样，跳过去必然再次失配，干脆一步继承更早的 `nextval[next[j]]`！',
    mnemonic: '同字符继承 nextval[next[j]]，异字符照抄 next[j]；全同串 nextval 全为 0（0基全-1）！',
    pitfall: '算 `nextval[j]` 时，若 `T[j] == T[next[j]]`，是抄已经算好的 **`nextval[next[j]]`**（不是 `next[next[j]]`！这样才能连锁穿透到底！）。',
    corpusId: 'tb-04852',
    problemId: 'exam654-comp-4',
    topicId: 'topic-kmp-bf',
    tags: ['nextval', 'KMP', '秒杀'],
  },
];

// ==================== 4. 核心概念结论与对照总表 (10 items) ====================
const CONCLUSION_ITEMS: CramItem[] = [
  {
    id: 'cram-con-01-sort-master',
    category: 'conclusions',
    roi: 'S',
    chapterId: 'ch9',
    chapterLabel: '第9章 · 排序总表',
    title: '八大内部排序全维速背总表（时间 / 空间 / 稳定性 / 选型）',
    recallPrompt: '默背 8 种内部排序的最好/平均/最坏时间、空间复杂度与稳定性（哪 4 个不稳定？）：',
    coreAnswer:
      '全书回报率最高的单张表——直接覆盖 3–5 道选择/填空题：',
    table: {
      caption: '八大内部排序全景速查表',
      headers: ['排序方法', '平均时间', '最坏时间', '最好时间', '辅助空间', '稳定性'],
      rows: [
        ['直接插入', '$O(n^2)$', '$O(n^2)$', '**$O(n)$**', '$O(1)$', '✓ 稳定'],
        ['折半插入', '$O(n^2)$', '$O(n^2)$', '$O(n\\log n)$', '$O(1)$', '✓ 稳定'],
        ['希尔排序', '约 $O(n^{1.3})$', '$O(n^2)$', '$O(n)$', '$O(1)$', '**✕ 不稳定**'],
        ['冒泡排序', '$O(n^2)$', '$O(n^2)$', '**$O(n)$**', '$O(1)$', '✓ 稳定'],
        ['快速排序', '**$O(n\\log_2 n)$**', '**$O(n^2)$**', '$O(n\\log_2 n)$', '$O(\\log_2 n)$~最坏 $O(n)$', '**✕ 不稳定**'],
        ['简单选择', '$O(n^2)$', '$O(n^2)$', '$O(n^2)$', '$O(1)$', '**✕ 不稳定**'],
        ['堆排序', '**$O(n\\log_2 n)$**', '**$O(n\\log_2 n)$**', '$O(n\\log_2 n)$', '**$O(1)$**', '**✕ 不稳定**'],
        ['二路归并', '**$O(n\\log_2 n)$**', '**$O(n\\log_2 n)$**', '$O(n\\log_2 n)$', '**$O(n)$**', '✓ 稳定'],
        ['基数排序', '$O(d(n+r))$', '$O(d(n+r))$', '$O(d(n+r))$', '$O(r)$', '✓ 稳定'],
      ],
    },
    mnemonic: '不稳定记「快选希堆」；快归堆 O(n log n)，空间只有快排 O(log n)、归并 O(n)、基数 O(r)，其余全 O(1)！',
    pitfall: '快排虽然名字叫原地划分，但**递归调用栈**需额外空间平均 $O(\\log_2 n)$、最坏 $O(n)$，绝不是 $O(1)$ 空间！',
    corpusId: 'tb-16575',
    tags: ['八大排序', '稳定性', '复杂度总表'],
  },
  {
    id: 'cram-con-02-ds-basics',
    category: 'conclusions',
    roi: 'S',
    chapterId: 'ch1',
    chapterLabel: '第1章 · 绪论铁律',
    title: '数据结构三要素、四种逻辑/存储结构 & 算法五大特性',
    recallPrompt: '数据结构三要素是什么？逻辑结构是否依赖存储结构？算法的五大特性与「程序」的本质区别是什么？',
    coreAnswer:
      '- **数据结构的三大要素**：**逻辑结构**（集合、线性、树、图 —— 独立于计算机）、**物理（存储）结构**（顺序、链式、索引、散列 —— 依赖计算机，决定算法实现）、**数据的运算（操作）**。\n- **数据元素 vs 数据项**：**数据元素**是数据的**基本单位**，**数据项**是不可分割的**最小单位**！\n- **算法五大特性**：**有穷性、确定性（无二义）、可行性、输入（$\\ge 0$ 个）、输出（$\\ge 1$ 个）**。\n- **算法 vs 程序**：操作系统等程序可以无限循环（不满足有穷性），但**算法必须在有穷步后终止**！',
    mnemonic: '元素基本、项最小；算法五性「有确可输入出」（输入可 0，输出必 ≥1）！',
    pitfall: '高频判断坑：「顺序表、哈希表、循环队列属于逻辑结构」——**错**！它们既包含逻辑关系又绑定了具体存储方式，属于**存储结构/数据结构**；纯逻辑结构只有线性表、栈、队列、树、图、集合！',
    corpusId: 'tb-00347',
    problemId: 'exam654-mcq-1',
    tags: ['绪论', '三要素', '算法五特性'],
  },
  {
    id: 'cram-con-03-linear-select',
    category: 'conclusions',
    roi: 'S',
    chapterId: 'ch2',
    chapterLabel: '第2/3章 · 线性结构选型',
    title: '顺序表 / 单链表 / 双链表 / 循环链表 / 栈 / 队列考场选型对照表',
    recallPrompt: '问「最省时间的操作结构选哪个」时，如何 2 秒选对顺序表、带尾指针循环单链表、带头双循环链表、栈或队列？',
    coreAnswer:
      '广工选择题与设计题超高频选型对照：',
    table: {
      caption: '线性结构高频操作复杂度与最佳选型',
      headers: ['需求场景', '最佳数据结构', '核心理由 / 复杂度'],
      rows: [
        ['频繁按序号随机存取 / 仅尾端插删', '**顺序表**', '按位存取 $O(1)$，存储密度 $=1$'],
        ['表头与表尾都需要 $O(1)$ 插入/删除（仅需单指针）', '**仅设尾指针 `rear` 的循环单链表**', '表尾 `rear`，表头 `rear->next`，首尾合并均 $O(1)$'],
        ['删最后一个结点 + 已知结点前插删皆 $O(1)$', '**带头结点的双向循环链表**', '查表尾 `head->prior` 为 $O(1)$，删已知结点 $O(1)$'],
        ['递归消去 / 括号匹配 / 表达式求值 / 迷宫回溯 / DFS', '**栈（LIFO）**', '后进先出，天然匹配嵌套与回溯'],
        ['二叉树层序遍历 / 图 BFS / 打印缓冲 / 作业调度', '**队列（FIFO）**', '先进先出，按层逐级扩展'],
      ],
    },
    mnemonic: '随机存取选顺序，首尾操作选带尾循环单链，要删尾结点选双循环，回溯用栈、层序用队！',
    pitfall: '单链表即使加了尾指针 `rear`，**删除表尾结点**依然需要从头找前驱（$O(n)$），只有**双向（循环）链表**才能 $O(1)$ 删表尾！',
    corpusId: 'tb-01732',
    tags: ['结构选型', '循环链表', '栈与队列'],
  },
  {
    id: 'cram-con-04-graph-storage',
    category: 'conclusions',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 图存储对比',
    title: '图四大存储结构（邻接矩阵 / 邻接表 / 十字链表 / 邻接多重表）总表',
    recallPrompt: '有向图同时快查入度和出度用什么？无向图方便删边且每边只存 1 结点用什么？各结构空间与遍历复杂度是多少？',
    coreAnswer:
      '图存储概念题全在这 4 行里：',
    table: {
      caption: '图 4 种存储结构全方位对比',
      headers: ['存储结构', '适用图类', '空间复杂度', '判边 $(u,v)$', '求度特点', 'DFS/BFS 时间'],
      rows: [
        ['**邻接矩阵**', '稠密图（唯一表示）', '$O(n^2)$', '$O(1)$', '无向扫行 $O(n)$；有向行出列入', '$O(n^2)$'],
        ['**邻接表**', '稀疏图（表示不唯一）', '$O(n+e)$（无向 $2e$ 边点）', '$O(d(u))$', '有向出度 $O(d)$，入度需扫全表 $O(n+e)$', '$O(n+e)$'],
        ['**十字链表**', '**专用于有向图**', '$O(n+e)$（每弧仅 1 点）', '$O(\\mathrm{OD}(u))$', '同时存出弧链+入弧链，出入度皆快', '$O(n+e)$'],
        ['**邻接多重表**', '**专用于无向图**', '$O(n+e)$（每边仅 1 点）', '$O(d(u))$', '删边/标已访只需改 1 个边结点', '$O(n+e)$'],
      ],
    },
    mnemonic: '十字专有向（出入双快），多重专无向（每边一点易删边），矩阵稠密 O(n²)，邻接表稀疏 O(n+e)！',
    pitfall: '逆邻接表只存**入边**（方便求有向图入度）；若同时要快速求有向图入度和出度，必选**十字链表**！',
    corpusId: 'tb-10105',
    topicId: 'topic-graph-storage-trav',
    tags: ['图存储', '十字链表', '邻接多重表'],
  },
  {
    id: 'cram-con-05-search-master',
    category: 'conclusions',
    roi: 'S',
    chapterId: 'ch8',
    chapterLabel: '第8章 · 查找方法总表',
    title: '七大静态与动态查找方法前提、时间复杂度与 ASL 全景对照表',
    recallPrompt: '默写顺序、折半、分块、BST、AVL、B 树、哈希的存储前提、有序性要求与时间复杂度：',
    coreAnswer:
      '查找一章所有选择/判断考点浓缩于此表：',
    table: {
      caption: '7 种核心查找方法全景速背表',
      headers: ['查找方法', '存储前提', '有序性要求', '平均时间', '最坏时间'],
      rows: [
        ['顺序查找', '顺序或链式', '无要求（有序可早停）', '$O(n)$（$\\frac{n+1}{2}$）', '$O(n)$'],
        ['**折半查找**', '**仅限顺序存储**', '**必须关键字有序**', '$O(\\log_2 n)$', '$O(\\log_2 n)$'],
        ['分块查找', '索引顺序结构', '**块间有序、块内无序**', '$O(\\sqrt{n})$（最佳 $s=\\sqrt{n}$）', '$O(n)$'],
        ['BST 二叉排序树', '链式树', '动态维持左<根<右', '$O(\\log_2 n)$', '**$O(n)$**（单支斜树）'],
        ['AVL 平衡树', '链式树', '动态维持 $|\\mathrm{BF}|\\le 1$', '$O(\\log_2 n)$', '**$O(\\log_2 n)$**'],
        ['$m$ 阶 B 树', '磁盘外存多路平衡树', '结点内有序、叶全同层', '$O(\\log_m n)$', '$O(\\log_m n)$'],
        ['**哈希表**', '散列（开放定址/拉链）', '无序（直接算地址）', '**$O(1)$**（仅与 $\\alpha$ 有关）', '$O(n)$'],
      ],
    },
    mnemonic: '折半必「顺序+有序」，分块「间有序内无序」，BST 最坏 O(n) AVL 稳 O(log n)，哈希 O(1) 看 α！',
    pitfall: '高频判断坑：「有序单链表可以进行折半查找」——**错**！单链表无法 $O(1)$ 定位 `mid`，折半查找**必须**顺序存储！',
    corpusId: 'tb-13198',
    tags: ['查找总表', '折半前提', '哈希与B树'],
  },
  {
    id: 'cram-con-06-thread-tree',
    category: 'conclusions',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 线索二叉树',
    title: '线索二叉树统一 0/1 标志位 & 三种线索树找前驱/后继能力对比',
    recallPrompt: '0 和 1 分别代表孩子还是线索？先序、中序、后序线索二叉树中，哪一种找后继仍离不开双亲指针（三叉链表）？',
    coreAnswer:
      '- **统一 0/1 规定**：`Ltag = 0` 指**左孩子**，`Ltag = 1` 指**前驱线索**；`Rtag = 0` 指**右孩子**，`Rtag = 1` 指**后继线索**。\n- **由线索树还原原二叉树**：保留全部 `tag == 0` 的实指针，删去全部 `tag == 1` 的线索即可！\n- **三种线索树无栈查找能力对比**：\n  - **中序线索树**：前驱 ✓、后继 ✓（均无需栈和双亲指针，最实用！）；\n  - **先序线索树**：找**后继** ✓（有左即左，无左即右），找**前驱**需双亲指针；\n  - **后序线索树**：找**前驱** ✓（有右即右，无右即左），找**后继**必须借助**三叉链表（双亲指针）**！',
    mnemonic: '0 亲孩 1 线索；中序前后全通，先序缺前驱，后序缺后继（需双亲三叉链）！',
    pitfall: '经典 408/广工原题：「在不使用栈和双亲指针的情况下，后序线索二叉树无法找到所有结点的后继」——**正确**！（如某结点是双亲的左孩子且双亲有右子树时，无法直接跳到双亲的右子树！）',
    corpusId: 'tb-06596',
    topicId: 'topic-bt-thread',
    tags: ['线索化', '0/1标志位', '后序缺后继'],
  },
  {
    id: 'cram-con-07-unions-all',
    category: 'conclusions',
    roi: 'A',
    chapterId: 'ch5',
    chapterLabel: '第5/6章 · 全书共用体',
    title: '全课程 C 语言 `union` 共用体 3 处总盘点（广义表 + 稀疏矩阵 + B+ 树）',
    recallPrompt: '整个数据结构课程（含教材与 977 页 PPT）中，哪 3 个地方用到了 `union` 共用体？为何使用？',
    coreAnswer:
      '地毯式核查全书与 PPT，共 3 处核心结构用 `tag` 判别标志 + `union` 节省内存：\n1. **广义表头尾链表结点**（Ch5 必考）：`tag==0` 存原子 `atom`，`tag==1` 存子表指针组 `{hp, tp}`；\n2. **稀疏矩阵十字链表头结点**（Ch5）：同一结点既作行/列头结点（用 `next` 串表头），又与非零元结点统一结构（用 `val` 存值），两者互斥故共用 `union { ElemType val; OLNode *next; }`；\n3. **第 6 章 PPT 扩充 B+ 树 / 索引结点**：内部索引结点存子树指针数组，叶子结点存记录指针与顺序链指针，用 `tag` + `union` 区分。',
    mnemonic: '凡是「同一时刻只存两种互斥形态」就用 tag + union：广义表(原子/子表)、十字链表头(值/next)、B+ 树(索引/叶)！',
    pitfall: '写广义表 C 结构体时，切记 `tag` 必须放在 `union` **外面**作为判别域，不能塞进 `union` 里面！',
    corpusId: 'tb-05517',
    topicId: 'topic-matrix-union',
    tags: ['共用体', 'union', '广义表'],
  },
  {
    id: 'cram-con-08-sparse-3storage',
    category: 'conclusions',
    roi: 'A',
    chapterId: 'ch5',
    chapterLabel: '第5章 · 稀疏矩阵',
    title: '稀疏矩阵三大存储（三元组顺序表 / 行逻辑链接 / 十字链表）结论对比',
    recallPrompt: '三元组顺序表、行逻辑链接顺序表、十字链表各自擅长什么运算？哪一种失去随机存取、哪一种支持矩阵加法动态增删非零元？',
    coreAnswer:
      '- **三元组顺序表** `(i, j, v)`：按行优先顺序存，省空间但**丧失随机存取**；适合**转置**（普通转置 $O(nu\\cdot tu)$，快速转置 $O(nu+tu)$）；\n- **行逻辑链接顺序表**：在三元组基础上加 `rpos[]` 记录每行首个非零元位置，专为**稀疏矩阵乘法**加速；\n- **十字链表**：每行每列均为带指针的循环/单链表，每个非零元 5 个域 `(row, col, val, right, down)`，专为**矩阵加法/减法（非零元个数动态剧烈变化）**设计！',
    mnemonic: '转置用三元组，乘法加 rpos 行逻辑，加减动态变元必选十字链表！',
    pitfall: '三元组顺序表虽然底层是顺序数组，但**不能**通过下标 $(i, j)$ 直接 $O(1)$ 随机存取，查找某元需顺序/折半搜索！',
    corpusId: 'tb-05327',
    problemId: 'exam654-comp-3',
    topicId: 'topic-matrix-union',
    tags: ['稀疏矩阵', '三元组', '十字链表'],
  },
  {
    id: 'cram-con-09-hash-collision',
    category: 'conclusions',
    roi: 'S',
    chapterId: 'ch8',
    chapterLabel: '第8章 · 哈希冲突处理',
    title: '哈希冲突处理（线性探测 / 二次探测 / 链地址法）核心结论对比',
    recallPrompt: '线性探测和链地址法谁会产生堆积（聚集）？开放定址法删除元素为什么不能直接置空？',
    coreAnswer:
      '- **线性探测再散列** $H_i = (H(k) + i) \\bmod m$：易产生**二次聚集（堆积）**现象（同义词与非同义词抢占同一片连续槽位），导致查找链迅速拉长；\n- **二次（平方）探测** $H_i = (H(k) \\pm k^2) \\bmod m$：缓解堆积，但**不能探测到整个散列表的所有单元**（表长 $m$ 须为 $4j+3$ 型素数才能至少覆盖一半）；\n- **链地址法（拉链法）**：完全**无聚集**、平均查找长度更短、**支持直接物理删除**、装填因子 $\\alpha$ 可以 $> 1$；\n- **开放定址删除铁律**：绝不能直接把槽位置空（会截断后续同义词的探测链！），必须打上**「已删除」逻辑标记**！',
    mnemonic: '线性有堆积，拉链无堆积且可真删；开放定址只能「假删除」打墓碑标记！',
    pitfall: '高频判断坑：「开放定址法删除记录时可以直接将该位置清空」——**错**！直接清空会导致排在它后面的同义词再也查不到！',
    corpusId: 'tb-15507',
    tags: ['哈希冲突', '堆积', '逻辑删除'],
  },
  {
    id: 'cram-con-10-sp-mst-diff',
    category: 'conclusions',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 图算法辨析',
    title: 'BFS / Prim / Kruskal / Dijkstra / Floyd / 拓扑 / 关键路径 7 大图算法一张表区分',
    recallPrompt: '面对图论综合题，怎么 1 秒分清该用 BFS、Prim、Kruskal、Dijkstra、Floyd、拓扑排序还是关键路径？',
    coreAnswer:
      '广工 A卷592 压轴设计/计算题全部出自这张图算法选型表：',
    table: {
      caption: '第 7 章 7 大核心图算法秒选对照表',
      headers: ['算法', '解决的核心问题', '图要求', '时间复杂度', '核心辅助结构'],
      rows: [
        ['**BFS**', '无权图单源最短路 / 迷宫最少步数', '无权图（有/无向）', '$O(n+e)$ / $O(n^2)$', '队列 + `visited[]`'],
        ['**Prim**', '最小生成树（稠密图总造价最小）', '无向连通带权网', '**$O(n^2)$**', '`closedge[n]`'],
        ['**Kruskal**', '最小生成树（稀疏图总造价最小）', '无向连通带权网', '**$O(e\\log_2 e)$**', '边排序 + 并查集'],
        ['**Dijkstra**', '单源最短路径（如入口→必经点→出口）', '带权图且**无负权边**', '**$O(n^2)$**', '`S[], dist[], path[]`'],
        ['**Floyd**', '任意两点间最短路径', '带权图（允许负权无负环）', '**$O(n^3)$**', '`D[n][n], Path[n][n]`'],
        ['**拓扑排序**', 'AOV 任务排期 / 检测有向环', '有向无环图 DAG', '$O(n+e)$ / $O(n^2)$', '`indegree[]` + 栈/队'],
        ['**关键路径**', 'AOE 最短总工期与关键活动', '单源单汇带权 DAG', '$O(n+e)$', '`ve[], vl[]` + 逆拓扑栈'],
      ],
    },
    mnemonic: '无权最短 BFS，连通最省 Prim/Kruskal，单源非负 Dijkstra，全源 Floyd，判环拓扑，工期关键路径！',
    pitfall: '区分「最短总造价连通所有点」→ **最小生成树（MST）** vs「从起点到某点路程最短」→ **最短路径（Dijkstra）**！最小生成树上的路径不一定是最短路径！',
    corpusId: 'tb-11034',
    problemId: 'exam592-design-2-park',
    topicId: 'topic-sp-dijkstra-floyd',
    tags: ['图算法总表', '选型', '压轴大题'],
  },
];

// ==================== 5. 考场必背 C 代码模板 (12 items) ====================
const TEMPLATE_ITEMS: CramItem[] = [
  {
    id: 'cram-tpl-01-slist',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch2',
    chapterLabel: '第2章 · 单链表模板',
    title: '单链表：尾插建表（正序）+ 头插（逆序）+ 按位插删防断链模板',
    recallPrompt: '默写带头结点单链表的尾插法（含封尾）、在 `pre` 后插入 `s` 与删除 `pre` 后继 `q` 的核心 C 语句：',
    coreAnswer:
      '广工 A卷654 填空原题常考尾插法与链表指针顺序。牢记：**插入先连新结点 `s->next`，再改 `pre->next`；尾插结束必须 `r->next = NULL`！**',
    code: `// 1. 尾插法建表（输入同序）
LinkList CreateFromTail() {
    Node *L = (Node *)malloc(sizeof(Node));
    L->next = NULL;
    Node *r = L, *s;                  // r 始终指向当前表尾
    while (/* 读入 x 有效 */) {
        s = (Node *)malloc(sizeof(Node));
        s->data = x;
        r->next = s;                  // 新结点接在尾后
        r = s;                        // 尾指针后移
    }
    r->next = NULL;                   // 必须封尾！
    return L;
}

// 2. 在 pre 之后插入 s（防断链两步）
s->next = pre->next;
pre->next = s;

// 3. 删除 pre 的后继结点 q
Node *q = pre->next;
pre->next = q->next;
free(q);`,
    mnemonic: '尾插记三句「r->next=s; r=s; 末了 r->next=NULL」；插入先挂新链再改旧链！',
    pitfall: '单链表头插法 `s->next = L->next; L->next = s;` 建出的链表与输入**完全逆序**（常用来原地逆置链表！）。',
    corpusId: 'tb-01625',
    problemId: 'exam654-fill-tail',
    tags: ['单链表', '尾插法', '代码模板'],
  },
  {
    id: 'cram-tpl-02-dlist',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch2',
    chapterLabel: '第2章 · 双链表模板',
    title: '双向链表：结点 `p` 前插 `s` 四步曲 & 删除 `p` 两步曲',
    recallPrompt: '默写在双链表结点 `p` 之前插入 `s` 的 4 条语句（哪一句必须最后写？），以及删除 `p` 的 3 条语句：',
    coreAnswer:
      '口诀：**先搞定 `s` 的左右（`s->prior` 和 `s->next`），再把前驱的 `next` 指给 `s`，最后才能改 `p->prior = s`！**',
    code: `// 1. 在结点 p 之前插入新结点 s（p->prior = s 放最后！）
s->prior = p->prior;
p->prior->next = s;
s->next = p;
p->prior = s;

// 2. 删除结点 p 本身（O(1)，无需从头遍历）
p->prior->next = p->next;
p->next->prior = p->prior;
free(p);`,
    mnemonic: '前插四步：p->prior=s 压轴防断链；删除两步：前指后、后指前、再 free(p)！',
    pitfall: '若把 `p->prior = s` 提前写，则后续 `p->prior->next` 访问的就是 `s` 自己而非原前驱，直接形成死环断链！',
    corpusId: 'tb-01846',
    tags: ['双链表', '指针顺序', '代码模板'],
  },
  {
    id: 'cram-tpl-03-queue',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch3',
    chapterLabel: '第3章 · 队列模板',
    title: '循环队列入出队/判空满 + 链队列出队复位尾指针模板',
    recallPrompt: '默写循环队列 `Enter/Leave` 的取模语句，以及带头结点链队列出队时防止尾指针悬空的 `if` 语句：',
    coreAnswer:
      'A卷654 填 4 与选 5 高频必考模板，注意**所有指针前进全部 `% MAXSIZE`**，链队删空必须复位 `rear = front`！',
    code: `// 1. 循环队列（牺牲 1 单元法）
bool EnQueue(SqQueue *Q, ElemType x) {
    if ((Q->rear + 1) % MAXSIZE == Q->front) return false; // 队满
    Q->data[Q->rear] = x;
    Q->rear = (Q->rear + 1) % MAXSIZE;
    return true;
}
bool DeQueue(SqQueue *Q, ElemType *x) {
    if (Q->front == Q->rear) return false;                 // 队空
    *x = Q->data[Q->front];
    Q->front = (Q->front + 1) % MAXSIZE;                   // 严禁 front++!
    return true;
}

// 2. 带头结点链队列出队（防野指针暗坑！）
bool DeLinkQueue(LinkQueue *Q, ElemType *x) {
    if (Q->front == Q->rear) return false;
    QNode *p = Q->front->next;
    *x = p->data;
    Q->front->next = p->next;
    if (Q->rear == p) Q->rear = Q->front;                  // 删最后一个必复位！
    free(p);
    return true;
}`,
    mnemonic: '循环队列进出全 % MAXSIZE，链队删尾必加 if(Q->rear==p) Q->rear=Q->front！',
    pitfall: '填空题最容易漏写 `% MAXSIZE` 或漏写 `if (Q->rear == p)`，丢分率极高！',
    corpusId: 'tb-03988',
    problemId: 'exam654-fill-cqueue',
    topicId: 'topic-cqueue-overflow',
    tags: ['循环队列', '链队列', '代码模板'],
  },
  {
    id: 'cram-tpl-04-kmp',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch4',
    chapterLabel: '第4章 · KMP 模板',
    title: 'KMP 求 `next[]` 与无回溯主循环模板（1-based 教材标准版）',
    recallPrompt: '默写 KMP 算法 `GetNext` 与 `Index_KMP` 的双 `while` 核心代码（`j==0 || ...` 与 `j = next[j]`）：',
    coreAnswer:
      '注意 `GetNext` 与 `Index_KMP` 几乎长得一模一样——本质就是**模式串自己跟自己做 KMP 匹配**！',
    code: `// 1-based: S[1..n], T[1..m], next[1] = 0
void GetNext(char T[], int m, int next[]) {
    int i = 1, j = 0;
    next[1] = 0;
    while (i < m) {
        if (j == 0 || T[i] == T[j]) {
            i++; j++;
            next[i] = j;              // 若求 nextval: T[i]==T[j] ? nextval[j] : j
        } else {
            j = next[j];
        }
    }
}

int Index_KMP(char S[], int n, char T[], int m, int next[]) {
    int i = 1, j = 1;
    while (i <= n && j <= m) {
        if (j == 0 || S[i] == T[j]) { i++; j++; }
        else j = next[j];             // 主串 i 永不回溯！
    }
    return (j > m) ? (i - m) : 0;
}`,
    mnemonic: '匹配推进记 j==0 || S[i]==T[j]，失配只滑 j=next[j]，成功返回 i-m！',
    pitfall: '若改成 0-based（`next[0] = -1`），所有 `j == 0` 换成 `j == -1`，成功返回 `i - m`，失配返回 `-1`！',
    corpusId: 'tb-04699',
    problemId: 'exam654-comp-4',
    topicId: 'topic-kmp-bf',
    tags: ['KMP', 'GetNext', '代码模板'],
  },
  {
    id: 'cram-tpl-05-sparse-fast',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch5',
    chapterLabel: '第5章 · 快速转置模板',
    title: '稀疏矩阵快速转置 `num[]` + `cpot[]` 三循环标准模板',
    recallPrompt: '默写快速转置的 3 个线性循环（统计 `num[]` → 累加 `cpot[]` → 扫描原表直接落位并 `cpot[col]++`）：',
    coreAnswer:
      '时间复杂度 $O(nu + tu)$，核心是把「按列盲搜」升级为「前缀和直达目标位」：',
    code: `// 1-based 三元组表 M.data[1..M.tu] -> T.data[1..T.tu]
void FastTransposeSMatrix(TSMatrix M, TSMatrix *T) {
    T->mu = M.nu; T->nu = M.mu; T->tu = M.tu;
    if (T->tu == 0) return;
    int num[MAXC] = {0}, cpot[MAXC];
    for (int p = 1; p <= M.tu; p++)
        num[M.data[p].col]++;                        // 1. 统计各列非零元数
    cpot[1] = 1;
    for (int col = 2; col <= M.nu; col++)
        cpot[col] = cpot[col - 1] + num[col - 1];    // 2. 前缀和定每列首位置
    for (int p = 1; p <= M.tu; p++) {                // 3. 逐条直接落位
        int col = M.data[p].col;
        int q = cpot[col]++;                         // 落位后立刻 +1！
        T->data[q].row = M.data[p].col;
        T->data[q].col = M.data[p].row;
        T->data[q].e   = M.data[p].e;
    }
}`,
    mnemonic: '三趟线性：一趟数 num[col]，二趟累加 cpot[col]，三趟取 q=cpot[col]++ 直接落位！',
    pitfall: '最常挖空的两行：`cpot[col] = cpot[col-1] + num[col-1]` 和落位后必须 `cpot[col]++`！',
    corpusId: 'tb-05327',
    problemId: 'exam654-comp-3',
    topicId: 'topic-matrix-union',
    tags: ['快速转置', 'cpot', '代码模板'],
  },
  {
    id: 'cram-tpl-06-bt-rec-bfs',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 二叉树万能模板',
    title: '二叉树递归万能模板（求高 / 叶子数 / 结点数）+ BFS 求树宽 `calculatewide`',
    recallPrompt: '默写二叉树递归求深度/叶子数模板，以及用队列按层统计树宽（广工 A卷654 真题同源）的骨架：',
    coreAnswer:
      '广工二叉树代码题 90% 是这两种骨架的变体：**分治递归**（空返回 0，合并左右）和**层序队列**（记录每层 `size` 批量出队）！',
    code: `// 1. 二叉树分治递归（树高 / 叶子数 / 总结点数）
int Depth(BiTree T) {
    if (T == NULL) return 0;
    int hl = Depth(T->lchild), hr = Depth(T->rchild);
    return (hl > hr ? hl : hr) + 1;
}
int LeafCount(BiTree T) {
    if (T == NULL) return 0;
    if (!T->lchild && !T->rchild) return 1;
    return LeafCount(T->lchild) + LeafCount(T->rchild);
}

// 2. 层序遍历求二叉树最大宽度（BFS 逐层统计）
int TreeWidth(BiTree T) {
    if (!T) return 0;
    BiTree Q[MAXQ]; int front = 0, rear = 0, maxW = 0;
    Q[rear++] = T;
    while (front < rear) {
        int levelSize = rear - front;          // 当前层结点数
        if (levelSize > maxW) maxW = levelSize;
        for (int i = 0; i < levelSize; i++) {
            BiTree p = Q[front++];
            if (p->lchild) Q[rear++] = p->lchild;
            if (p->rchild) Q[rear++] = p->rchild;
        }
    }
    return maxW;
}`,
    mnemonic: '递归先判空 T==NULL；层序求宽先锁 levelSize=rear-front，批处理整层！',
    pitfall: '统计深度/叶子时切忌漏掉递归出口 `if (T == NULL) return 0;`；层序求宽不能在 `for` 里直接拿动态变化的 `rear-front` 作边界！',
    corpusId: 'tb-06212',
    problemId: 'exam654-comp-5',
    topicId: 'topic-bt-props-unique',
    tags: ['二叉树递归', '层序求宽', '代码模板'],
  },
  {
    id: 'cram-tpl-07-inthread',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 线索化模板',
    title: '中序线索化 `InThread(p, pre)` 统一 0/1 标志位模板',
    recallPrompt: '默写中序线索化递归核心（处理 `p` 的前驱 + 回填 `pre` 的后继 + 末结点封尾）：',
    coreAnswer:
      '中序框架「左 → 根（双向连线 + `pre=p`）→ 右」，统一 `0=孩子, 1=线索`，全树递归完后务必把最后一个 `pre` 的右线索封 `NULL`！',
    code: `void InThread(ThreadTree p, ThreadTree *pre) {
    if (p == NULL) return;
    InThread(p->lchild, pre);                  // 1. 线索化左子树
    if (p->lchild == NULL) {                   // 2a. 建当前结点前驱线索
        p->lchild = *pre;
        p->Ltag = 1;
    }
    if (*pre != NULL && (*pre)->rchild == NULL) { // 2b. 回填前驱的后继线索
        (*pre)->rchild = p;
        (*pre)->Rtag = 1;
    }
    *pre = p;                                  // 2c. 推进 pre！
    InThread(p->rchild, pre);                  // 3. 线索化右子树
}
// 主调收尾：if (pre) { pre->rchild = NULL; pre->Rtag = 1; }`,
    mnemonic: '左递归 → 空左连 pre(Ltag=1) → pre空右连 p(Rtag=1) → pre=p → 右递归 → 末节点封尾！',
    pitfall: '严防死循环：若写先序线索化，递归左子树前必须加条件 **`if (p->Ltag == 0)`**，否则顺着刚建好的前驱线索无限回跳！',
    corpusId: 'tb-06596',
    topicId: 'topic-bt-thread',
    tags: ['中序线索化', 'pre指针', '代码模板'],
  },
  {
    id: 'cram-tpl-08-dfs-bfs',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 图遍历模板',
    title: '邻接表 DFS 递归（含连通分量外壳）+ BFS 队列防重入模板',
    recallPrompt: '默写邻接表 DFS 与 BFS 核心循环（BFS 的 `visited[w]=1` 必须写在哪一行？如何遍历非连通图？）：',
    coreAnswer:
      '两大得分铁律：① 非连通图必须套外层 `for (v=0; v<n; v++) if (!visited[v])`；② BFS **入队前立刻置 `visited[w] = 1`** 防重复入队！',
    code: `// 1. 邻接表 DFS（时间 O(n+e)，辅助空间 O(n)）
void DFS(ALGraph *G, int v) {
    Visit(v); visited[v] = 1;
    for (ArcNode *p = G->vertices[v].firstarc; p; p = p->nextarc) {
        int w = p->adjvex;
        if (!visited[w]) DFS(G, w);
    }
}
void DFSTraverse(ALGraph *G) {                 // 外壳统计连通分量数
    for (int v = 0; v < G->vexnum; v++) visited[v] = 0;
    for (int v = 0; v < G->vexnum; v++)
        if (!visited[v]) DFS(G, v);            // 调用次数 = 无向图连通分量数
}

// 2. 邻接表 BFS（时间 O(n+e)，辅助空间 O(n)）
void BFS(ALGraph *G, int v0) {
    Visit(v0); visited[v0] = 1; EnQueue(&Q, v0);
    while (!IsEmpty(&Q)) {
        int v = DeQueue(&Q);
        for (ArcNode *p = G->vertices[v].firstarc; p; p = p->nextarc) {
            int w = p->adjvex;
            if (!visited[w]) {
                Visit(w); visited[w] = 1;      // 必须入队前标记！
                EnQueue(&Q, w);
            }
        }
    }
}`,
    mnemonic: 'DFS 顺着 p->nextarc 判 !visited[w] 递归；BFS 入队前立刻 visited[w]=1！',
    pitfall: '若把 `visited[w] = 1` 挪到 `DeQueue` 出队后，同一顶点会被多个已访邻点重复压入队列导致重复访问！',
    corpusId: 'tb-10487',
    topicId: 'topic-graph-storage-trav',
    tags: ['DFS', 'BFS', '连通分量', '代码模板'],
  },
  {
    id: 'cram-tpl-09-prim-dijkstra',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · Prim vs Dijkstra 模板',
    title: 'Prim（`closedge`）vs Dijkstra（`dist/path`）孪生双循环对比模板',
    recallPrompt: 'Prim 和 Dijkstra 的 C 代码结构几乎完全相同，唯独最关键的松弛条件差哪一个表达式？',
    coreAnswer:
      '一眼背透两份 $O(n^2)$ 黄金代码：**Prim 比较单边 `w(k,j) < lowcost[j]`，Dijkstra 比较累加路长 `dist[k] + w(k,j) < dist[j]`！**',
    code: `// ===== Prim (MST, O(n^2)) =====
for (int i = 1; i < n; i++) {
    int k = MinLowcost(closedge, n);           // 找 lowcost > 0 的最小点
    closedge[k].lowcost = 0;                   // 标志 k 并入生成树集 U
    for (int j = 0; j < n; j++)
        if (G.arcs[k][j] < closedge[j].lowcost) {
            closedge[j].lowcost = G.arcs[k][j];
            closedge[j].adjvex = k;
        }
}

// ===== Dijkstra (单源最短路, 非负权, O(n^2)) =====
for (int i = 1; i < n; i++) {
    int k = MinDist(dist, S, n);               // 找 V-S 中最小 dist[k]
    S[k] = 1;                                  // 标志 k 确定最终最短路
    for (int j = 0; j < n; j++)
        if (!S[j] && dist[k] + G.arcs[k][j] < dist[j]) {
            dist[j] = dist[k] + G.arcs[k][j];  // 差就差在这个 dist[k] + !
            path[j] = k;
        }
}`,
    mnemonic: '孪生代码只差一个 dist[k]+：Prim 比单边接 U，Dijkstra 比源点累加！',
    pitfall: '写 Floyd 全源最短路时，记住 `for(k) for(i) for(j)` 中转点 **`k` 必须在最外层**！',
    corpusId: 'tb-11034',
    problemId: 'exam592-design-2-park',
    topicId: 'topic-sp-dijkstra-floyd',
    tags: ['Prim', 'Dijkstra', '孪生对比', '代码模板'],
  },
  {
    id: 'cram-tpl-10-topo',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 拓扑排序模板',
    title: 'AOV 拓扑排序与有环检测（`indegree[]` + 栈 + `count < n`）模板',
    recallPrompt: '默写邻接表拓扑排序的三步核心与最终有环判据：',
    coreAnswer:
      '入度为 0 全入栈 → 出栈输出并减邻接点入度（归 0 即入栈）→ 最终看 `count == n` 判无环！',
    code: `bool TopoSort(ALGraph *G) {
    int indegree[MAXV] = {0}, count = 0;
    FindInDegree(G, indegree);
    for (int i = 0; i < G->vexnum; i++)
        if (indegree[i] == 0) Push(&S, i);     // 1. 入度 0 顶点入栈
    while (!IsEmpty(&S)) {
        int v = Pop(&S);
        printf("%d ", v); count++;             // 2. 输出并计数
        for (ArcNode *p = G->vertices[v].firstarc; p; p = p->nextarc) {
            int w = p->adjvex;
            if (--indegree[w] == 0) Push(&S, w); // 3. 删边减入度，归 0 入栈
        }
    }
    return count == G->vexnum;                 // count < n 说明必有环！
}`,
    mnemonic: '零入入栈，出栈计 count，邻点 --indegree 归零再入栈，末判 count==n！',
    pitfall: '注意 `--indegree[w] == 0` 必须是前置自减（先减 1 再判 0），写成 `indegree[w]-- == 0` 会错判！',
    corpusId: 'tb-10731',
    topicId: 'topic-aov-aoe',
    tags: ['拓扑排序', 'AOV', '判环模板'],
  },
  {
    id: 'cram-tpl-11-binsearch',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch8',
    chapterLabel: '第8章 · 折半查找模板',
    title: '折半查找（二分查找）非递归防死循环标准模板',
    recallPrompt: '默写折半查找非递归版（循环条件带不带等号？缩界为什么要 `mid ± 1`？）：',
    coreAnswer:
      '三大铁律：① 闭区间条件 `low <= high`（必带等号！）；② `mid = (low + high) / 2`；③ 缩界必须 `high = mid - 1` / `low = mid + 1`！',
    code: `int BinarySearch(ElemType R[], int n, KeyType key) {
    int low = 0, high = n - 1;                 // 1-based 则为 1 .. n
    while (low <= high) {                      // 必须带 <= ！
        int mid = (low + high) / 2;
        if (R[mid] == key) return mid;
        else if (key < R[mid]) high = mid - 1; // 必须 -1 防死循环
        else                   low  = mid + 1; // 必须 +1 防死循环
    }
    return -1;                                 // 查找失败
}`,
    mnemonic: '闭区间 low<=high，命中返 mid，偏小 high=mid-1，偏大 low=mid+1！',
    pitfall: '若漏掉 `=`（写成 `low < high`），当目标恰好落在最后剩下的单元素上时会误判查找失败！',
    corpusId: 'tb-13198',
    tags: ['折半查找', '二分模板', '防死循环'],
  },
  {
    id: 'cram-tpl-12-quicksort-insert',
    category: 'templates',
    roi: 'S',
    chapterId: 'ch9',
    chapterLabel: '第9章 · 排序核心模板',
    title: '快速排序 `Partition` 双向挖坑划分 + 直接插入排序哨兵模板',
    recallPrompt: '默写快排一趟划分 `Partition`（记住先从右往左扫 `high`！）与直接插入排序核心循环：',
    coreAnswer:
      '快排填坑法：拿走 `A[low]` 作枢轴 `pivot` 留出左坑 → **必须先从右 `high--` 找小于 `pivot` 的填左坑** → 再从左 `low++` 找大于 `pivot` 的填右坑！',
    code: `// 1. 快排一趟划分（先右后左双向填坑）
int Partition(int A[], int low, int high) {
    int pivot = A[low];                        // 左端留坑
    while (low < high) {
        while (low < high && A[high] >= pivot) high--;
        A[low] = A[high];                      // 比枢轴小移到左端
        while (low < high && A[low] <= pivot)  low++;
        A[high] = A[low];                      // 比枢轴大移到右端
    }
    A[low] = pivot;                            // 枢轴落最终位！
    return low;
}
void QuickSort(int A[], int low, int high) {
    if (low < high) {
        int p = Partition(A, low, high);
        QuickSort(A, low, p - 1);
        QuickSort(A, p + 1, high);
    }
}

// 2. 直接插入排序（0 号位作监视哨，1..n 存数据）
void InsertSort(int A[], int n) {
    for (int i = 2; i <= n; i++) {
        if (A[i] < A[i - 1]) {
            A[0] = A[i]; int j;
            for (j = i - 1; A[0] < A[j]; j--) A[j + 1] = A[j];
            A[j + 1] = A[0];
        }
    }
}`,
    mnemonic: '快排挖左坑先扫右 high-- 再扫左 low++，内层条件必须带 low<high 与等号防死循环！',
    pitfall: '快排内层 `while` 漏写 `=`（如 `A[high] > pivot`）时，若左右两端恰好都等于 `pivot` 会瞬间卡死成无限循环！',
    corpusId: 'tb-16575',
    tags: ['快速排序', 'Partition', '直接插入', '代码模板'],
  },
];

// ==================== 6. 大题满分步骤套路 (10 items) ====================
const PLAYBOOK_ITEMS: CramItem[] = [
  {
    id: 'cram-pb-01-bt-rebuild',
    category: 'playbooks',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 必考大题套路 1',
    title: '套路 1：给「先+中」或「后+中」还原二叉树 + 写第三遍历（A卷654 综5）',
    recallPrompt: '看到「已知先序/后序与中序序列，画出二叉树并求后序/先序」时，标准 4 步满分套路与验算招是什么？',
    coreAnswer:
      '1. **定根**：先序看**最左首字符**为根；后序看**最右末字符**为根；\n2. **切左右**：在中序序列中圈出该根，左边全是**左子树**（数出个数 $L$），右边全是**右子树**（数出个数 $R$）；\n3. **同步切分**：在先/后序中按同样个数 $L, R$ 划出左、右子段，递归重复步骤 1–2 画出整棵树；\n4. **10 秒必验招**：画完后**亲手对着画出的树再口头遍历一遍题目给的两个序列**，完全一致再写第三遍历，100% 零失误！',
    mnemonic: '先首后尾定根 → 中序一刀切左右 → 数个数切子段 → 反向重遍双验算！',
    pitfall: '画出斜链时一定把左孩子明显往左下撇、右孩子明显往右下撇，别画成竖直线让阅卷老师看不清左右！',
    corpusId: 'tb-06687',
    problemId: 'exam654-comp-5',
    topicId: 'topic-bt-props-unique',
    tags: ['3选2建树', '综合大题', '答题套路'],
  },
  {
    id: 'cram-pb-02-huffman',
    category: 'playbooks',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 必考大题套路 2',
    title: '套路 2：规范哈夫曼树构造、编码与 WPL 计算（A卷654 综6 满分模板）',
    recallPrompt: '考场遇到「给定字符频率，构建哈夫曼树并设计哈夫曼编码、求 WPL」大题，第一行必写什么？怎么 100% 避开重排翻车？',
    coreAnswer:
      '1. **开头先写规范声明（锁死满分口径！）**：`规定：建树按左小右大（权值相等时浅左深右），编码按左分支标 0、右分支标 1`；\n2. **小数 ×100 化整排队**：从小到大排成初始森林，写清 $n-1$ 次合并过程；\n3. **每次合并后强制放回重排**：把新合成的和插回有序序列正确位置，绝不顺着旧树斜挂到底！（盯紧合并和超过后面单叶的拐点！）；\n4. **从根往叶读编码 + 10 秒四项自检**：\n   - 数结点总数是否 $= 2n - 1$；\n   - 查编码是否全是前缀码（无一码是另一码前缀）；\n   - 查树高是否 $= \\max(l_i)+1$；\n   - 用 **$\\sum w_i l_i$** 与 **所有分支圆圈权值之和**双法核对 WPL！',
    mnemonic: '先写声明(左小右大左0右1) → ×100化整 → 每次合并必重排 → 数 2n-1 + 双法验 WPL！',
    pitfall: '90% 丢分原因只有一个：合成新权值后**忘了重新排序**，直接拿它跟下一个叶节点合并导致树形大错！',
    corpusId: 'tb-06943',
    problemId: 'exam654-comp-6',
    topicId: 'topic-huffman',
    tags: ['哈夫曼大题', '满分模板', '四项自检'],
  },
  {
    id: 'cram-pb-03-kmp-next',
    category: 'playbooks',
    roi: 'S',
    chapterId: 'ch4',
    chapterLabel: '第4章 · 必考大题套路 3',
    title: '套路 3：KMP 手算 `next[]` / `nextval[]` 双口径零错表法（A卷654 综4）',
    recallPrompt: '考场让你求模式串 `T` 的 `next` 与 `nextval` 数组时，怎么画表才绝不丢下标口径分？',
    coreAnswer:
      '1. **画 5 行对齐表**：依次列出 `下标 j`、`字符 T[j]`、`前序子串最长相等真前后缀长 k`、`next[j] (1-based: k+1)`、`nextval[j]`（若担心口径差异，可附注一行 `0-based = 1-based 全体减 1`）；\n2. **前两位直接秒填**：1-based 恒为 `next[1]=0, next[2]=1`；\n3. **从 $j=3$ 起只盯 `T[1..j-1]`**：严禁包含 `T[j]` 本身，找两端完全重合的最长真前缀长度 $k$（不能等于 $j-1$ 本身！），填 `k + 1`；\n4. **顺手推 `nextval[j]`**：`nextval[1]=0`；往后若 `T[j] == T[next[j]]` 抄 `nextval[next[j]]`，否则抄 `next[j]`！',
    mnemonic: '前二填 0, 1 → 盯前序 T[1..j-1] 找真前后缀 k → 1基填 k+1 → 附注 0基全减 1！',
    pitfall: '求 `next[j]` 看的是 `T[j]` **前面**的 $j-1$ 个字符，绝不要把第 $j$ 个字符也算进去！',
    corpusId: 'tb-04699',
    problemId: 'exam654-comp-4',
    topicId: 'topic-kmp-bf',
    tags: ['KMP手算', 'next表法', '答题套路'],
  },
  {
    id: 'cram-pb-04-sparse-transpose',
    category: 'playbooks',
    roi: 'S',
    chapterId: 'ch5',
    chapterLabel: '第5章 · 必考大题套路 4',
    title: '套路 4：稀疏矩阵快速转置三步填表法（A卷654 综3 满分模板）',
    recallPrompt: '考场给三元组表 `M` 要求演示快速转置，写出哪三张小表就能直接满分且绝不落错格？',
    coreAnswer:
      '1. **表 1（列统计 `num[col]`）**：扫一遍原三元组 `M`，数出原矩阵每一列（`1..nu`）各有几个非零元，校验 $\\sum \\mathrm{num} = tu$；\n2. **表 2（首位置 `cpot[col]`）**：`cpot[1] = 1`（若 0-based 则 `cpot[0] = 0`），往后逐格前项相加 `cpot[c] = cpot[c-1] + num[c-1]`；\n3. **表 3（逐条落位写出转置表 `T`）**：按 `p = 1..tu` 顺序取 `M[p] = (r, c, v)`，查当前 `q = cpot[c]`，把 `(c, r, v)` 填入 `T[q]`，立刻把草稿纸上的 `cpot[c]` 划掉改写为 `q + 1`！\n4. **10 秒验算**：检查最终 `T` 是否严格按**新行号升序、同行按新列号升序**排列！',
    mnemonic: '列 num 表 → 累加 cpot 表 → 逐行落位把 (r,c,v) 翻成 (c,r,v) 并把 cpot[c] 加 1！',
    pitfall: '别忘了同时把每条三元组的 `(row, col)` 互换，且表头 `(mu, nu, tu)` 互换为 `(nu, mu, tu)`！',
    corpusId: 'tb-05327',
    problemId: 'exam654-comp-3',
    topicId: 'topic-matrix-union',
    tags: ['快速转置', '列表法', '综合大题'],
  },
  {
    id: 'cram-pb-05-mst-hand',
    category: 'playbooks',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 必考大题套路 5',
    title: '套路 5：手算最小生成树 Prim（加点）vs Kruskal（加边）得分步骤',
    recallPrompt: '考场画图并写 Prim 或 Kruskal 求最小生成树过程，怎么写步骤阅卷老师一眼给满分？',
    coreAnswer:
      '- **Prim 满分写法（给定起点 $v_1$）**：\n  1. 写出初始已选点集 $U = \\{v_1\\}$；\n  2. 每一步列出**所有跨越 $(U, V-U)$ 的候选边**，挑最轻边 $(u, v)$ 加入 MST，并把 $v$ 并入 $U$（共写 $n-1$ 步）；\n  3. 画出最终生成树，写出**总权值和**，数边数 $= n-1$。\n- **Kruskal 满分写法**：\n  1. 先将全图所有边按权值**从小到大排成一行清单**；\n  2. 从小到大逐条考察，每条注明「**入选**（不构成环）」或「**舍弃**（与已选边构成回路 $\\dots$）」；\n  3. 选满 **$n-1$ 条边立即停止**，画图并求和！',
    mnemonic: 'Prim 步步扩点集 U 挑跨割最轻边；Kruskal 先全边排序再逐条判环选满 n-1 条！',
    pitfall: '做 Prim 题绝不能选一条两端都在 $V-U$ 里的孤立轻边（那是 Kruskal 干的事！）；最终必须算出**最小总权值和**！',
    corpusId: 'tb-10611',
    problemId: 'exam592-fill-stack-mst',
    topicId: 'topic-mst-prim-kruskal',
    tags: ['Prim', 'Kruskal', '手算步骤'],
  },
  {
    id: 'cram-pb-06-dijkstra-hand',
    category: 'playbooks',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 必考大题套路 6',
    title: '套路 6：Dijkstra 单源最短路径手算轮次表法',
    recallPrompt: '手算 Dijkstra 从源点 $v_0$ 到其余各点的最短路径与路线，如何画一张轮次表做到零错？',
    coreAnswer:
      '1. **画表头**：列为各顶点 $v_1 \\dots v_{n-1}$，最后一列记「本轮新并入点 $k$ 及最短距」；\n2. **第 0 行（初始化）**：写出 $v_0$ 直接出发到各点的弧权（无直接弧写 $\\infty$），挑最小值 $k_1$ 圈出划定；\n3. **第 $r$ 行（逐轮松弛）**：只看上轮刚定下的 $k$ **发出的出边**！对每个未圈定顶点 $j$ 算 $\\min(\\text{上行 }\\mathrm{dist}[j],\\ \\mathrm{dist}[k] + w(k,j))$，若变小则顺手在旁边括号记新前驱 `(from k)`；\n4. **收尾输出**：按确定先后列出每点「最短路径序列 + 路径长度」（沿括号前驱倒推还原路线！）。',
    mnemonic: '第 0 行抄直连 → 每轮圈最小 k → 只扫 k 的出边做 dist[k]+w 松弛 → 记前驱还原路线！',
    pitfall: '画表时每轮**已经圈定纳入 $S$ 的列不再参与比较**；若题目问「经过必经点 $A$ 的最短路径」（如 A卷592 设2），拆成两段 `起点→A` + `A→终点`！',
    corpusId: 'tb-11034',
    problemId: 'exam592-design-2-park',
    topicId: 'topic-sp-dijkstra-floyd',
    tags: ['Dijkstra', '轮次表', '最短路径'],
  },
  {
    id: 'cram-pb-07-aoe-cp',
    category: 'playbooks',
    roi: 'S',
    chapterId: 'ch7',
    chapterLabel: '第7章 · 必考大题套路 7',
    title: '套路 7：AOE 关键路径「4 步双表法」+ 延期影响套路（A卷592 计1）',
    recallPrompt: '考场遇到 10 分 AOE 关键路径大题（求 $ve, vl, e, l$、关键活动、关键路径与延期影响），怎么列表零失误？',
    coreAnswer:
      '1. **先写一个合法拓扑序列**（从唯一入度 0 源点到唯一出度 0 汇点）；\n2. **表 1（事件表 `ve` & `vl`）**：\n   - 按拓扑序**从左到右正推 $ve$（多条入弧取 $\\max$）**，源点 $ve=0$；\n   - 令汇点 $vl = ve$，按逆拓扑序**从右到左逆推 $vl$（多条出弧取 $\\min$）**，最后校验源点必推回 $vl(0) = 0$！\n3. **表 2（活动表 `e, l, l-e`）**：对每条弧 $a_k = \\langle i, j\\rangle$ 填 $e = ve(i)$、$l = vl(j) - w_{ij}$、时差 $\\mathrm{TF} = l - e$，把所有 **$\\mathrm{TF} = 0$** 打钩标为关键活动；\n4. **串联所有关键路径 + 延期公式**：检查是否有多条长度 $= ve(\\text{汇})$ 的路径；若活动 $a_k$ 延期 $\\Delta t$，总工期延长 $\\max(0,\\ \\Delta t - \\mathrm{TF}_k)$！',
    mnemonic: '一拓扑 → 二表正 max 算 ve、逆 min 算 vl（源点必回 0！）→ 三表算 e/l/时差 → 四查多路径！',
    pitfall: '最强 2 秒自检：**逆推到源点 $vl(v_0)$ 必须恰好等于 $0$**！只要算出来不是 0，前面肯定有一处 $\\max/\\min$ 算错了！',
    corpusId: 'tb-10836',
    problemId: 'exam592-calc-1-aoe',
    topicId: 'topic-aov-aoe',
    tags: ['AOE关键路径', '双表法', '压轴10分'],
  },
  {
    id: 'cram-pb-08-avl-hash',
    category: 'playbooks',
    roi: 'S',
    chapterId: 'ch8',
    chapterLabel: '第8章 · 必考大题套路 8',
    title: '套路 8：AVL 插入旋转 4 型判定 & 哈希表构造算成功/不成功 ASL 套路',
    recallPrompt: 'AVL 失衡怎么精准判 LL/RR/LR/RL？哈希表构造大题怎么列出不成功查找长度绝不错位？',
    coreAnswer:
      '- **AVL 旋转 3 步定位**：① 按 BST 规则插入新叶子；② 沿插入路径**自下而上回溯**找**离新结点最近**的 $|\\mathrm{BF}|=2$ 结点 $A$；③ 从 $A$ 往下走两步看新结点落在哪侧：`左左 LL → 右单旋`、`右右 RR → 左单旋`、`左右 LR → 先左后右`、`右左 RL → 先右后左`（口诀：把 $A, B, C$ 三个值按大小排序，**中间值永远升做新根**！）；\n- **哈希表构造 + 双 ASL 满分步骤**：\n  1. 画出下标 `0..m-1` 表格，逐个写出 $H(k)$ 与冲突探测步数 $C_i$（初始地址即命中计 1 次）；\n  2. $\\mathrm{ASL}_{\\text{成}} = \\frac{1}{n}\\sum C_i$；\n  3. 对哈希函数值域的每一个入口 `addr = 0 .. p-1`（**共 $p$ 个！**），数从 `addr` 向后探测直到遇到**第一个空位**（含该空位本身！）共比较了几次记为 $U_{addr}$，求 $\\mathrm{ASL}_{\\text{败}} = \\frac{1}{p}\\sum_{addr=0}^{p-1} U_{addr}$！',
    mnemonic: 'AVL 中值升根（LL右/RR左/LR先左后右/RL先右后左）；哈希失败数到首空位（含空位），除以模数 p！',
    pitfall: '算开放定址 $\\mathrm{ASL}_{\\text{不成功}}$ 时，别忘了**遇到第一个空槽本身也算 1 次比较**（所以空槽处 $U=1$，不是 0！）；而**拉链法**空指针处不比较（或按题目口径注明是否计空指针比较）！',
    corpusId: 'tb-15507',
    tags: ['AVL旋转', '哈希ASL', '手算套路'],
  },
  {
    id: 'cram-pb-09-tree-forest-convert',
    category: 'playbooks',
    roi: 'A',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 必考画图套路 9',
    title: '套路 9：树 / 森林 $\\leftrightarrow$ 二叉树互转三步画图法',
    recallPrompt: '怎么把一棵树或一片森林无失误画成二叉树？怎么把一棵二叉树还原回森林？',
    coreAnswer:
      '- **树 / 森林 $\\to$ 二叉树（三步口诀：加线 → 去线 → 顺转 45°）**：\n  1. **加线**：把所有亲兄弟（以及森林中各棵树的根）用水平线串联起来；\n  2. **去线**：对每个结点，只保留它与**第一个孩子（长子）**的连线，抹去与其他孩子的连线；\n  3. **旋转**：以首棵树根为轴顺时针旋转 45°，长子自然在左下（`lchild`）、右兄弟自然在右下（`rchild`）。\n- **二叉树 $\\to$ 森林（三步逆操作）**：\n  1. **断根右链分树**：断开根结点及沿右指针延伸的所有右链边，拆成若干棵无右子树的单树二叉树；\n  2. **左孩连右链全挂为儿子**：对任意结点 $x$，若其有左孩子 $y$，则将 $y$ 及沿 $y$ 的右链一路上的所有结点全部直接连回 $x$ 作其亲儿子；\n  3. **抹去原右兄弟线**即还原出整片森林！',
    mnemonic: '树转二叉「加兄弟线 → 去非长子线 → 顺转 45°」；逆转「断根右链 → 左孩右链全归亲爸」！',
    pitfall: '画完立刻用「树先根 = 二叉先序、树后根 = 二叉中序」双序列验算，只要两个序列全对，图绝对 100% 正确！',
    corpusId: 'tb-06925',
    topicId: 'topic-tree-forest-trav',
    tags: ['树转二叉', '森林还原', '画图套路'],
  },
  {
    id: 'cram-pb-10-algo-design',
    category: 'playbooks',
    roi: 'S',
    chapterId: 'all',
    chapterLabel: '全书通用 · 压轴设计套路 10',
    title: '套路 10：数据结构算法设计大题（10–15 分）万能四段拿满框架',
    recallPrompt: '面对「请设计存储结构与算法解决某实际问题」（如 A卷592 公园导航、哈夫曼通信、单链表/二叉树综合设计），怎么写才能即使细节有瑕疵也稳拿 90%+ 过程分？',
    coreAnswer:
      '广工期末阅卷按踩点给分，固定写出以下 **4 个标题段**，每一段都有独立步骤分：\n1. **【一、数据结构与存储定义】**（占 20% 分）：先定逻辑结构（线性表/二叉树/带权无向网），再选物理存储（顺序/链式/邻接矩阵/邻接表），写出清晰的 C `typedef struct` 定义及核心辅助数组说明；\n2. **【二、算法基本思想】**（占 25% 分）：用 3–5 句大白话讲清核心策略（如「拆成两段 Dijkstra」「双指针快慢扫描」「递归分治自底向上」），写明边界/空输入处理；\n3. **【三、核心代码 / 类 C 伪代码】**（占 40% 分）：变量命名清晰、关键指针操作加简短行尾注释，即便忘掉个别库函数语法，逻辑与指针走向正确就能拿满算法分；\n4. **【四、时间与空间复杂度分析】**（占 15% 分）：必写「时间复杂度 $T(n) = O(\\dots)$，辅助空间复杂度 $S(n) = O(\\dots)$」并给出一句理由——绝不漏写白白丢 2 分！',
    mnemonic: '四段踩点稳拿分：一写 struct 存储 → 二写核心思想 → 三写带注释代码 → 四必写 T(n) 与 S(n)！',
    pitfall: '千万不要只丢一段没注释的裸代码！如果代码有 1 处小 bug 又没写「算法思想」和「复杂度」，阅卷老师很难给过程分；写齐四段哪怕代码有小瑕也能拿 8–9 分！',
    corpusId: 'tb-11034',
    problemId: 'exam592-design-2-park',
    tags: ['算法设计', '四段模板', '阅卷踩点'],
  },
];

const INSTRUCTOR_INTEL_ITEMS: CramItem[] = [
  {
    id: 'cram-inst-01-2026-format',
    category: 'instructor',
    roi: 'S',
    chapterId: 'all',
    chapterLabel: '全书通用 · 2026-10-22 课堂预告',
    title: '2026 广工新大纲题型变化：判断题可能取消、转入单选干扰项',
    recallPrompt: '2026 年广工《算法与数据结构》期末题型有什么调整预告？大题算法表达形式有什么要求？',
    coreAnswer:
      '- **题型结构调整预告（2026-10-22 课堂口述）**：因 2026 新大纲与教学评估协调，**预计以填空题、选择题、综合大题为主，判断题可能取消**；原判断题题库（如空串/空格串、概念辨析、复杂度判断）大概率**直接转化进选择题的四个选项里**！\n- **算法题表达自由度**：允许使用**自然语言、伪代码、C 程序或流程图**作答；老师专门强调**若画流程图，必须标注“步骤一、二、三”顺序**保证阅卷可读。\n- **代码细节宽容度（2026-10-08 课堂）**：考试不强求默写冗长完整建表程序，多以**关键判断/指针修改填空**考查，且代码语句写法不唯一，只要逻辑自洽、不发生断链均给分。',
    mnemonic: '判断或并单选里，复习仍须刷判断；算法伪码流程图皆可，画图必标步骤一二三！',
    pitfall: '千万不要因为「判断题可能取消」就跳过刷题里的判断题——老师明确提示原判断题库会变成**选择题的 4 个辨析选项**，刷透判断题就是刷单选防坑！',
    corpusId: 'tb-00166',
    tags: ['2026考情', '题型变化', '判断题', '评分口径'],
  },
  {
    id: 'cram-inst-02-logic-vs-storage',
    category: 'instructor',
    roi: 'S',
    chapterId: 'ch1',
    chapterLabel: '第1章 · 2026-09-24 随堂真题',
    title: '逻辑结构 vs 存储（物理）结构：与计算机无关的是哪一个？',
    recallPrompt: '随堂原题「在数据结构中，与所使用的计算机无关的是（ ）」秒选什么？线性表与顺序表是什么层级关系？',
    coreAnswer:
      '- **唯一正确答案**：**逻辑结构**与所使用的计算机无关；**存储结构（物理结构）**依赖内存单元、地址和指针实现，与计算机有关。\n- **层级辨析铁律**：\n  - **逻辑结构** = 数据元素间的抽象关系（集合、线性一对一、树一对多、图多对多）；例如「线性表」是逻辑结构；\n  - **存储结构** = 逻辑结构在内存里的落地方案（顺序、链式、索引、散列）；例如「顺序表」「单链表」是线性表的存储实现。\n- **线性表“一对一”澄清**：中间元素同时有 1 个直接前驱和 1 个直接后继，仍叫“一对一”（前后各自唯一），不是一对多！',
    mnemonic: '逻辑看“关系”无关硬件，存储看“怎么放”绑定内存；线性表是逻辑，顺序/链表是存储！',
    pitfall: '别把「线性表」和「顺序表」混为一谈；也不要被“物理结构和存储结构”混淆——二者在课程中是同义词，都与计算机有关！',
    corpusId: 'tb-00166',
    tags: ['逻辑结构', '存储结构', '随堂原题', '一对一'],
  },
  {
    id: 'cram-inst-03-loop-complexity',
    category: 'instructor',
    roi: 'S',
    chapterId: 'ch1',
    chapterLabel: '第1章 · 2026-09-24 随堂三道原题',
    title: '课堂实拍 3 道必考复杂度题型：倍增对数、多项式抓主项、m×n 双循环',
    recallPrompt: '看到 `while(i<=n) i=i*2`、`3n+nlog2n+n^2+8` 和 `for(i<m) for(j<n)`，怎么 2 秒秒杀且不掉坑？',
    coreAnswer:
      '1. **倍增/折半循环**：`i=1; while(i<=n) i=i*2;` 执行 $k$ 次后 $2^k > n \\Rightarrow k = \\lfloor \\log_2 n \\rfloor + 1 = O(\\log_2 n)$（加减常数看线性，**乘除常数看对数**）；\n2. **加法频度多项式**：$T(n) = 3n + n\\log_2 n + n^2 + 8$，加法看增长最快主项，$1 < \\log n < n < n\\log n < n^2 \\Rightarrow O(n^2)$；\n3. **异规模双重循环**：外层 `0..m-1`、内层 `0..n-1` 相互独立，总次数 $m \\times n \\Rightarrow O(m \\times n)$，**绝不能见两层循环就机械选 $O(n^2)$，也不能错加为 $O(m+n)$**！',
    mnemonic: '加减常数线性、乘除常数对数；多项式加法抓最高阶；并列循环相加、独立嵌套相乘！',
    pitfall: '看到 `while(i<=n)` 别下意识选 $O(n)$，必须盯住循环体里 `i` 怎么更新；看到两层 `for` 必须看清上下界是相同 $n$ 还是不同 $m, n$！',
    corpusId: 'tb-00303',
    tags: ['时间复杂度', '倍增循环', '随堂原题', 'O(mn)'],
  },
  {
    id: 'cram-inst-04-seqlist-checks',
    category: 'instructor',
    roi: 'S',
    chapterId: 'ch2',
    chapterLabel: '第2章 · 2026-09-24 课堂重点',
    title: '顺序表三类边界检查 + `last=-1` 约定 + `realloc` 扩容代价',
    recallPrompt: '顺序表写代码/读代码时必须分清哪三类检查？`last=-1` 与 `length=0` 判空判满怎么区分？',
    coreAnswer:
      '- **三类检查绝不混用**：① **未初始化**（表对象/数组空间未建立，不能操作）vs **空表**（已初始化但当前无元素）；② **判空/判满**（防下溢/上溢）；③ **位置合法性**（插入 $1 \\le i \\le n+1$，删除 $1 \\le i \\le n$）。\n- **结构体字段口径对照**：\n  - 用 `last`（末元素下标）：空表 `last == -1`，表长 `last + 1`，表满 `last == MAXSIZE - 1`；\n  - 用 `length`（元素个数）：空表 `length == 0`，表满 `length == MAXSIZE`。\n- **`realloc` 扩容代价**：静态顺序表满后用 `realloc` 在堆区扩新空间，若原地址后无连续空闲块，需整块迁移旧数据（$O(n)$），且单次中间插入仍要移动平均 $n/2$ 个元素。',
    mnemonic: '未初始化无空间、空表有壳零元素；last 从 -1 起表长 last+1；realloc 搬家 O(n)！',
    pitfall: '单链表结点结构体里**没有 `length` 字段**（结点只存 `data` 和 `next`），求单链表表长需从头遍历 $O(n)$（除非在头结点或表封装结构体里额外维护计数器）！',
    corpusId: 'tb-00925',
    tags: ['顺序表', 'last=-1', '判空判满', 'realloc'],
  },
  {
    id: 'cram-inst-05-linkedlist-double',
    category: 'instructor',
    roi: 'S',
    chapterId: 'ch2',
    chapterLabel: '第2章 · 2026-10-08 课堂预警',
    title: '老师重磅预警：往年常把单链表选择题改成双向链表 4 指针！+ 头/尾插与拼接陷阱',
    recallPrompt: '10 月 8 日课堂老师反复预警了哪三类单/双向链表高发失分题？',
    coreAnswer:
      '1. **双向链表改题预警（老师亲口提醒往年多次中招）**：很多同学只背了单链表插入（改 2 个指针），但期末选择题常把原题升级为**双向链表插入（改 4 个指针）**！务必记住：**先用 `s->prior`、`s->next` 接住两侧，再改 `p->next->prior = s`，最后才改 `p->next = s`**；\n2. **头插法 vs 尾插法约定**：头插法建表结果与输入**逆序**，尾插法（需尾指针 `r`）保持**正序**；题目若指定某一种必须严格遵循；\n3. **两单链表拼接复杂度陷阱**：将长 $n$ 单链表接到长 $m$ 单链表后，**不是 $O(1)$**！改指针前必须从头指针一路 `next` 找到长 $m$ 表的表尾，时间复杂度为 **$O(m)$**！',
    mnemonic: '单链改 2 针、双链改 4 针（先挂 s 两臂、最后断 p->next）；头插逆序尾插正；单链拼接先找尾 O(m)！',
    pitfall: '看到“把链表 B 接到链表 A 后面”别脱口而出 $O(1)$——先看 A 是普通单链表（无尾指针，$O(m)$）还是**带尾指针的循环单链表**（$O(1)$）！',
    corpusId: 'tb-01201',
    tags: ['双向链表', '头插尾插', '链表拼接', '老师预警'],
  },
  {
    id: 'cram-inst-06-stack-bottom',
    category: 'instructor',
    roi: 'S',
    chapterId: 'ch3',
    chapterLabel: '第3章 · 2026-10-15 往年考题',
    title: '往年高频辨析题：取栈底元素的时间复杂度为何通常是 $O(n)$？',
    recallPrompt: '考题问“存取/读取一个含 $n$ 个元素的栈的栈底元素，时间复杂度是多少？”，什么时候答 $O(n)$，什么时候答 $O(1)$？',
    coreAnswer:
      '- **标准考题默认口径（$O(n)$）**：若只能使用**栈的标准 ADT 基本操作**（`Push` / `Pop` / `GetTop` / `IsEmpty`，遵守 LIFO），要碰到栈底必须把上面 $n-1$ 个元素逐个出栈，时间复杂度必为 **$O(n)$**。\n- **特例辨析（绕开 ADT 才 $O(1)$）**：只有题干**明确说明**已知顺序栈底层数组实现且允许直接通过 `data[0]` 或栈底指针随机访问时，物理读取本身才是 $O(1)$——但这不属于栈的标准操作！\n- **LIFO 属性辨析**：老师强调“后进先出（LIFO）是栈的**操作约束/逻辑特性**”，不要误说成物理存储结构。',
    mnemonic: '守栈规矩找栈底必逐个弹栈 O(n)；只有题干明许直读数组 data[0] 才 O(1)！',
    pitfall: '审题先看是否受「栈的基本操作」约束——无特殊说明的广工单选/填空一律按标准栈操作选 **$O(n)$**！',
    corpusId: 'tb-02326',
    tags: ['取栈底', 'O(n)', '栈ADT', '往年考题'],
  },
  {
    id: 'cram-inst-07-stack-top-radix',
    category: 'instructor',
    roi: 'S',
    chapterId: 'ch3',
    chapterLabel: '第3章 · 2026-10-15 老师强调手写',
    title: '顺序栈 `top` 两种初始化自洽铁律 + 老师强调必会手写「十进制转二/八进制」',
    recallPrompt: '顺序栈 `top=-1` 与 `top=0` 各自怎么判空/判满/进退栈？为什么老师强调必须会手写栈的数制转换？',
    coreAnswer:
      '- **顺序栈 `top` 两种约定必须全函数自洽**：\n  - **约定 A（教材默认，空栈 `top = -1`）**：`top` 指当前栈顶元素；判满 `top == MAXSIZE - 1`；进栈 `data[++top] = x`；出栈 `x = data[top--]`；\n  - **约定 B（空栈 `top = 0`）**：若 0 号位存首元素，`top` 指下一个空位，进栈 `data[top++] = x`、出栈 `x = data[--top]`；若刻意不用 0 号位（首元素放下标 1），长 10 数组最多存 9 个元素！\n- **老师强调手写算法：十进制整数 $N$ 转 $d$ 进制（二/八进制）**：\n  1. 反复 `Push(S, N % d); N = N / d;` 直到 $N == 0$（注意 $N=0$ 特判直接输出 0）；\n  2. `while (!IsEmpty(S)) { Pop(S, &x); printf("%d", x); }` 利用栈天然逆序输出余数！（A卷592 填空第 11 题实考 `2007 -> 八进制 3727`！）',
    mnemonic: 'top=-1 先加后存、先取后减；除基取余全压栈，非空弹栈逆序打！',
    pitfall: '读写代码题第一步先看 `InitStack` 把 `top` 设成 `-1` 还是 `0`；出栈与读栈顶前必须先判空防下溢，入栈前必判满防上溢！',
    corpusId: 'tb-02375',
    tags: ['顺序栈top', '数制转换', '手写算法', '双栈共享'],
  },
  {
    id: 'cram-inst-08-queue-combo',
    category: 'instructor',
    roi: 'S',
    chapterId: 'ch3',
    chapterLabel: '第3章 · 2026-10-15 / 10-22 课堂重点',
    title: '链队列组合考题 + 循环队列取模与三种判空/判满条件切换',
    recallPrompt: '队列这一章老师明确指出了哪两类期末必考综合题型？',
    coreAnswer:
      '1. **循环队列连续入队/出队算下标 & 三方案切换**：\n   - 必掌握取模推进 `rear = (rear + 1) % M`、`front = (front + 1) % M` 与队长 `(rear - front + M) % M`；\n   - 消除 `front == rear` 歧义的三种方案条件必须随题切换：**① 留一空位** `(rear+1)%M == front`（容量 $M-1$）；**② 设 `count` 计数器** `count==0` 空、`count==M` 满；**③ 设 `tag` 标志位**（入队置 1、出队置 0）。\n2. **链队列“结构体 + 动态内存 + 指针”组合考题**：\n   - 老师明确提示常在同一题中联合考查 `struct` 结点定义、`malloc` 申请、`next` 指针修改、**尾插（入队）与头删（出队）**以及判空边界（别忘**最后一个元素出队时必须把 `rear` 复位指向头结点** `if (Q->rear == p) Q->rear = Q->front;`！）。',
    mnemonic: '循环队列取模加 M，三法判满随题切；链队尾插头删，删空必复位 rear！',
    pitfall: '链队列一般没有“队满”问题（堆内存耗尽除外），但**删掉唯一结点后忘记修改 `Q->rear = Q->front`** 会造成野指针悬空，是广工代码填空头号失分点！',
    corpusId: 'tb-03946',
    topicId: 'topic-cqueue-overflow',
    tags: ['链队列', '循环队列', '组合考题', 'rear复位'],
  },
  {
    id: 'cram-inst-09-string-kmp-scope',
    category: 'instructor',
    roi: 'S',
    chapterId: 'ch4',
    chapterLabel: '第4章 · 2026-10-22 课堂明确要求',
    title: '串相等高频辨析 + KMP 算法 2026 统一考试考核层次界定',
    recallPrompt: '第 4 章串与 KMP 老师口述的明确重点是什么？哪些往年创新班难题现行统一考不再要求？',
    coreAnswer:
      '- **串基础高频考点（老师明确提醒“经常考”）**：\n  - **串相等**：当且仅当**长度相等且每个对应位置字符完全相同**；\n  - **空串 vs 空格串**：空串 `""` 长 0，空格串 `"   "` 长为空格个数，二者绝不相等；\n  - **定位返回约定**：按教材约定匹配成功返回起始位序（先辨认下标从 0 还是从 1 开始！），失败返回 `0`（0-based 时常返回 `-1`）。\n- **KMP 算法 2026 考核层次（2026-10-22 口述）**：\n  - **必会前两层**：① 熟练手工计算 `next` 表（A卷654 综4 实考）；② 会对照 `next` 表演示模式串失配跳转；\n  - **降压口径**：老师明确指出**往年创新班单独考试的 KMP 趟数深度题，现行统一考试不再要求**（但基础 BF 与 KMP 对比、主串不回溯仍必考！）。',
    mnemonic: '串等长同字全同，空串零长非空格；KMP 必会算 next 与跳转，创新班深趟数已降压！',
    pitfall: '写 `next` 数组前第一眼务必确认题目是 **1-based**（`next[1]=0, next[2]=1`，教材/A卷654）还是 **0-based**（`next[0]=-1, next[1]=0`，`KMP算法.ppt`）！',
    corpusId: 'tb-04514',
    topicId: 'topic-kmp-bf-passes',
    tags: ['串相等', 'KMP考情', 'next数组', '不考范围'],
  },
  {
    id: 'cram-inst-10-tree-asl-complete',
    category: 'instructor',
    roi: 'A',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 2026-11-05 课堂重点',
    title: '完全二叉树最底层判定澄清 + ASL 与平均路径长度辨析',
    recallPrompt: '11 月 5 日课堂老师强调了完全二叉树判定、二叉树有序性及 ASL 的哪些易混坑？',
    coreAnswer:
      '- **完全二叉树判定红线**：最底层**不是只能有 1 个结点**，可以有 $1 \\sim 2^{k-1}$ 个结点，真正的要求是**前 $k-1$ 层满，且最底层结点严格从左向右连续排列、中间不能跳过左兄弟留空**。\n- **度 $\\le 2$ 的有序树 $\\ne$ 二叉树**：二叉树严格区分左右子树（即便只有一个孩子也要分左孩子还是右孩子），普通树结点无左右之分；三叉树 ADT 中即使某实例所有结点度都不超过 2，其逻辑类型仍为三叉树。\n- **ASL 与平均路径长度辨析**：平均查找长度（ASL）是**查找时比较次数的期望值**（各结点层数或比较次数的加权平均），并非在任何题型中都直接等于“边数路径长度”！',
    mnemonic: '完全二叉前满底左连；二叉必分左右、度≤2不等价；ASL 是比较次数期望！',
    pitfall: '第 $k$ 层有空缺但右侧还有结点的树绝对不是完全二叉树；算二叉查找树 ASL 时根结点层数是 **1 次比较**（不是 0 条边）！',
    corpusId: 'tb-06019',
    topicId: 'topic-bt-props-unique',
    tags: ['完全二叉树', 'ASL辨析', '左右子树', '课堂易错'],
  },
  {
    id: 'cram-inst-11-thread-and-reconstruct',
    category: 'instructor',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 2026-11-12 老师明确划重点',
    title: '线索化“不考倒推序列”+ 遍历/重建考频比例 + 近年大概率不考的旧代码题',
    recallPrompt: '11 月 12 日课堂上老师对线索二叉树、遍历/重建比例和旧题库二叉树代码题分别划了什么重点？',
    coreAnswer:
      '1. **线索二叉树标准考法与边界（老师明确划重点）**：\n   - 典型考法：**先写出先序 / 中序 / 后序遍历序列，再按该顺序画线索化图**；\n   - 考场四步解：**① 写遍历序列 → ② 找全部空指针 → ③ 标 `0/1` 标志位（`0` 孩子、`1` 线索）→ ④ 连前驱/后继虚线**；\n   - **明确不考边界**：老师明确表示**考试不要求从线索图反向倒推出完整遍历顺序**！\n2. **遍历 vs 重建出题比例经验**：往年经验约 **50%–60% 考给树求遍历序列**，约 **40% 考给定两种遍历序列（必含中序）还原二叉树**，二者同等重要！\n3. **近年低频/大概率不考提示**：老师称「递归求二叉树叶子数 / 树深度」等传统代码题在往年题库里有，但**近年来较少出题，预计本次大概率不考**（了解原理即可，把精力优先放遍历、线索化、还原与哈夫曼！）。',
    mnemonic: '线索四步「序列→空针→0/1→连线」，不考倒推；遍历还原各半壁，叶子/深度代码近年少考！',
    pitfall: '画线索图时，首结点的前驱和尾结点的后继仍为空（`NULL` / `^`），同时务必在图旁写明 `tag=0 孩子、tag=1 线索` 统一口径！',
    corpusId: 'tb-06564',
    topicId: 'topic-threaded-bt',
    tags: ['线索二叉树', '不考范围', '遍历还原', '2026考情'],
  },
  {
    id: 'cram-inst-12-forest-process-score',
    category: 'instructor',
    roi: 'S',
    chapterId: 'ch6',
    chapterLabel: '第6章 · 2026-11-12 过程分红线',
    title: '树/森林 $\\leftrightarrow$ 二叉树「5 分过程分红线」+ 双亲表示法重点',
    recallPrompt: '画「树/森林与二叉树互转」大题怎么避免白丢过程分？树的三种存储结构老师重点点了哪一个？',
    coreAnswer:
      '1. **5 分大题的过程分红线（2026-11-12 老师反复叮嘱）**：\n   - 树/森林与二叉树互转往年考过约 **5 分** 题（可能是「森林 → 树/二叉树」或「二叉树 → 森林」）；\n   - **严禁直接只画最终结果图！**老师明确提醒直接给最终图**可能失去过程分**，必须至少画出**“森林中各单树先转二叉树（或二叉树先断根右链拆成若干单树二叉树）”的中间过渡步骤**！\n2. **选择题常考对应关系**：**树的先根遍历 = 对应二叉树的先序遍历**；**树的后根遍历 = 对应二叉树的中序遍历**（老师提醒往年直接出过选择题）。\n3. **树的存储结构重点**：重点掌握**双亲表示法**（数组每项存 `data` + `parent` 下标，根为 `-1`；找双亲 $O(1)$，找全部孩子需扫全表 $O(n)$），并推荐掌握孩子兄弟/复合表示法。',
    mnemonic: '森林互转必画中间过渡图保 5 分过程分；先根=先序、后根=中序；双亲表示根 -1 查爸 O(1)！',
    pitfall: '转换树为二叉树时，根结点一定没有右子树（根无兄弟）；转换整片森林时，第 2 棵树起的根依次挂在前一棵树根的 `rchild` 上！',
    corpusId: 'tb-06703',
    topicId: 'topic-tree-forest-trav',
    tags: ['过程分', '树森林转换', '双亲表示法', '遍历对应'],
  },
];

export const ALL_CRAM_ITEMS: CramItem[] = [
  ...INSTRUCTOR_INTEL_ITEMS,
  ...FORMULA_CRAM_ITEMS,
  ...UNIT_CONVERSION_ITEMS,
  ...COROLLARY_ITEMS,
  ...CONCLUSION_ITEMS,
  ...TEMPLATE_ITEMS,
  ...PLAYBOOK_ITEMS,
];
