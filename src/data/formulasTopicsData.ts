import { EXTRA_SPECIAL_TOPICS } from './extraTopicsData';

export type FormulaCategoryId = 'structure' | 'operation' | 'algorithm';
export type TopicGroupId = 'linear' | 'matrix' | 'tree' | 'graph' | 'search';

export interface FormulaItem {
  id: string;
  category: FormulaCategoryId;
  chapterLabel: string;
  name: string;
  formulaLatex: string;
  explanation: string;
  pitfall: string;
  corpusId: string;
  problemId?: string;
}

export interface CodeBlankPiece {
  code?: string;
  blank?: {
    id: string;
    label: string;
    answer: string;
    explain: string;
  };
}

export interface CodeBlankExercise {
  id: string;
  title: string;
  lang?: string;
  caption: string;
  pieces: CodeBlankPiece[];
}

export interface TopicComparisonTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface SpecialTopic {
  id: string;
  num: number;
  group: TopicGroupId;
  groupLabel: string;
  examWeight: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  keyTakeaways: Array<{ label: string; body: string }>;
  tables?: TopicComparisonTable[];
  codeBlanks?: CodeBlankExercise[];
  pitfalls: string[];
  textbookCorpusIds: string[];
  pptRef?: { docFile: string; slideNum: number; label: string };
  relatedProblemIds: string[];
  drillRule: {
    label: string;
    chapters: string[];
    pattern: string;
    maxCount: number;
  };
}

export const FORMULA_CATEGORY_META: Array<{
  id: FormulaCategoryId;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'structure',
    title: '一、数据结构与存储映射公式',
    subtitle: '顺序表、循环队列、多维数组行列优先、压缩矩阵、树/二叉树性质、图度与存储空间、哈希与 B 树',
  },
  {
    id: 'operation',
    title: '二、结构操作与边界条件公式',
    subtitle: '插删移动次数、单/双/循环链表防断链、广义表剥壳、3 选 2 唯一建树、树/森林对应遍历、统一 0/1 线索化与 AVL',
  },
  {
    id: 'algorithm',
    title: '三、核心算法与复杂度公式',
    subtitle: '大 O 增长率、BF/KMP 趟数与 next、快速转置、DFS/BFS 复杂度与辅助空间、Prim/Kruskal、Dijkstra/Floyd、AOV/AOE、ASL 与排序',
  },
];

export const ALL_FORMULAS: FormulaItem[] = [
  // ==================== 1. 结构与存储映射公式 ====================
  {
    id: 'f-seq-loc',
    category: 'structure',
    chapterLabel: '第2章 · 顺序表',
    name: '顺序表按位随机存取地址公式',
    formulaLatex: '$$\\mathrm{Loc}(a_i) = \\mathrm{Loc}(a_1) + (i - 1) \\times k$$',
    explanation: '1-based 第 $i$ 个元素存放在基址偏移 $(i-1)k$ 处（0-based 数组下标 $i$ 为 $\\mathrm{Loc}(a_0)+i\\times k$），随机存取恒为 $O(1)$。',
    pitfall: '区分「按位存取 $O(1)$」与「按值查找 `Locate` $O(n)$」；务必先看清起始下标是 0 还是 1。',
    corpusId: 'tb-00949',
    problemId: 'exam654-fill-locate',
  },
  {
    id: 'f-density',
    category: 'structure',
    chapterLabel: '第2/4章 · 存储效率',
    name: '存储密度公式',
    formulaLatex: '$$\\text{存储密度} = \\frac{\\text{结点数据域所占空间}}{\\text{结点总空间（数据域 + 指针域）}}$$',
    explanation: '顺序表无指针域，存储密度 $= 1$（100%）；单链表/双链表因指针域开销密度 $< 1$；块链串增大块长可提升密度。',
    pitfall: '顺序表密度虽为 1，但预先静态分配过大仍会浪费空闲表尾空间。',
    corpusId: 'tb-02118',
  },
  {
    id: 'f-share-stack',
    category: 'structure',
    chapterLabel: '第3章 · 共享栈',
    name: '两栈共享空间判空与判满',
    formulaLatex: '$$\\text{空：}\\mathrm{top}_0=-1,\\ \\mathrm{top}_1=M \\qquad \\text{满：}\\mathrm{top}_0 + 1 = \\mathrm{top}_1$$',
    explanation: '两栈底分别设在数组两端 `0` 和 `M-1`，相向增长；仅当两栈顶相邻相遇时才发生上溢，空间利用率高于各分 $M/2$。',
    pitfall: '注意 0 号栈入栈 `++top0`、1 号栈入栈 `--top1`，判满不是 `top0 == top1`（若 `top` 指向栈顶元素本身，相遇时相邻即满）。',
    corpusId: 'tb-02441',
  },
  {
    id: 'f-cqueue',
    category: 'structure',
    chapterLabel: '第3章 · 循环队列',
    name: '循环队列入出队、判满与求长公式',
    formulaLatex: '$$\\mathrm{rear}=(\\mathrm{rear}+1)\\bmod M,\\quad \\text{队满：}(\\mathrm{rear}+1)\\bmod M = \\mathrm{front},\\quad \\mathrm{len}=(\\mathrm{rear}-\\mathrm{front}+M)\\bmod M$$',
    explanation: '牺牲 1 个存储单元区分空满：数组长 $M$ 最多存 $M-1$ 个元素，队空条件为 `front == rear`。',
    pitfall: '出队必须写 `front = (front + 1) % M`，切忌漏写 `% M`；求长务必先 `+ M` 再取模防负数！',
    corpusId: 'tb-03988',
    problemId: 'exam654-mcq-cqueue',
  },
  {
    id: 'f-arr-2d',
    category: 'structure',
    chapterLabel: '第5章 · 多维数组',
    name: '二维数组行优先与列优先偏移地址',
    formulaLatex: '$$\\begin{aligned}\\text{行优先：}&\\mathrm{LOC}(a_{ij}) = \\mathrm{LOC}(a_{c_1,c_2}) + \\big[(i-c_1)(d_2-c_2+1) + (j-c_2)\\big]\\times L \\\\ \\text{列优先：}&\\mathrm{LOC}(a_{ij}) = \\mathrm{LOC}(a_{c_1,c_2}) + \\big[(j-c_2)(d_1-c_1+1) + (i-c_1)\\big]\\times L\\end{aligned}$$',
    explanation: '数组范围 $A[c_1..d_1][c_2..d_2]$：行数 $m=d_1-c_1+1$，列数 $n=d_2-c_2+1$，每元素占 $L$ 字节。C/Java 按行优先，Fortran/MATLAB 按列优先。',
    pitfall: '行优先乘以「总列数 $n$」，列优先乘以「总行数 $m$」；切忌直接拿 $i, j$ 代入而忘了减去起始下界 $c_1, c_2$！',
    corpusId: 'tb-05041',
  },
  {
    id: 'f-arr-3d',
    category: 'structure',
    chapterLabel: '第5章 · 三维数组',
    name: '三维数组行优先地址映射',
    formulaLatex: '$$\\mathrm{LOC}(a_{ijk}) = \\mathrm{LOC}(a_{c_1,c_2,c_3}) + \\big[(i-c_1)L_2 L_3 + (j-c_2)L_3 + (k-c_3)\\big]\\times L$$',
    explanation: '其中 $L_2, L_3$ 分别为第 2、3 维长度；按行主序存放时最左下标变化最慢、最右下标变化最快。',
    pitfall: '跨维系数等于其右侧所有维长度的乘积，切勿漏乘 $L_3$。',
    corpusId: 'tb-05074',
  },
  {
    id: 'f-sym-tri',
    category: 'structure',
    chapterLabel: '第5章 · 特殊矩阵',
    name: '对称矩阵与下三角矩阵压缩映射',
    formulaLatex: '$$\\text{1-based：}k=\\frac{i(i-1)}{2}+j \\quad (i\\ge j)\\qquad \\text{0-based：}k=\\begin{cases}\\dfrac{i(i+1)}{2}+j, & i\\ge j \\\\[4pt] \\dfrac{n(n+1)}{2}, & i<j\\text{（下三角存常量 }c\\text{）}\\end{cases}$$',
    explanation: '对称矩阵 $a_{ij}=a_{ji}$ 仅存下三角占 $n(n+1)/2$ 格（查 $i<j$ 互换 $i,j$）；下三角矩阵多留 1 格存常量 $c$ 共 $n(n+1)/2+1$ 格。',
    pitfall: '广工 A卷654 综1 明确给 0-based 矩阵 `M[0..n(n+1)/2]`，用 $i(i+1)/2+j$；若用 1-based 下标则减为 $i(i-1)/2+j$，必先核对起点！',
    corpusId: 'tb-05120',
    problemId: 'exam654-comp-1',
  },
  {
    id: 'f-tridiag',
    category: 'structure',
    chapterLabel: '第5章 · 带状矩阵',
    name: '三对角矩阵（$|i-j|\\le 1$）压缩公式',
    formulaLatex: '$$\\text{总非零元}=3n-2,\\qquad k=\\begin{cases}2i+j-2, & \\text{1-based（B[1..3n-2]）}\\\\ 2i+j, & \\text{0-based（B[0..3n-3]）}\\end{cases}$$',
    explanation: '首尾两行各 2 个非零元，中间 $n-2$ 行各 3 个非零元，按行优先存入一维数组。',
    pitfall: '反求 $(i,j)$ 时可用 $i=\\lfloor(k+1)/3\\rfloor$（0-based）校验，别把 $2i+j$ 错记成 $3i+j$。',
    corpusId: 'tb-05141',
  },
  {
    id: 'f-tree-deg',
    category: 'structure',
    chapterLabel: '第6章 · 一般树',
    name: '一般树结点总数与分支数双方程',
    formulaLatex: '$$n = \\sum_{i=0}^{m} n_i = 1 + \\sum_{i=1}^{m} i\\cdot n_i \\quad\\Longrightarrow\\quad n_0 = 1 + \\sum_{i=2}^{m} (i-1)n_i$$',
    explanation: '树中除根外每个结点恰有 1 条入边，故总结点数 $=$ 总度数 $+ 1$；特例 $m=2$ 时即退化为二叉树 $n_0 = n_2 + 1$。',
    pitfall: '广工 A卷654 选8 有「该树不存在」干扰项，算出 $n_1$ 后务必代回分支恒等式校验是否矛盾！',
    corpusId: 'tb-05815',
    problemId: 'exam654-mcq-tree-deg',
  },
  {
    id: 'f-bt-5props',
    category: 'structure',
    chapterLabel: '第6章 · 二叉树',
    name: '二叉树五大核心性质公式汇总',
    formulaLatex: '$$\\text{① }\\le 2^{i-1}\\quad \\text{② }\\le 2^k-1\\quad \\text{③ }n_0=n_2+1\\quad \\text{④ }h=\\lfloor\\log_2 n\\rfloor+1\\quad \\text{⑤ 父}\\lfloor i/2\\rfloor,\\ \\text{左}2i,\\ \\text{右}2i+1$$',
    explanation: '性质④⑤针对含 $n$ 个结点的完全二叉树（1-based 顺序编号）：最后一个非叶结点为 $\\lfloor n/2\\rfloor$，度为 1 结点 $n_1\\in\\{0,1\\}$（$n$ 偶则 $n_1=1$，$n$ 奇则 $n_1=0$）。',
    pitfall: '0-based 顺序编号时：父 $\\lfloor(i-1)/2\\rfloor$、左 $2i+1$、右 $2i+2$；求最少结点数令 $n_1=0$ 得 $n=2n_0-1$。',
    corpusId: 'tb-06024',
    problemId: 'exam592-fill-bt-glist',
  },
  {
    id: 'f-bt-null',
    category: 'structure',
    chapterLabel: '第6章 · 二叉链表',
    name: '二叉链表与 $k$ 叉链表空链域公式',
    formulaLatex: '$$\\text{二叉链表：}2n\\text{ 域中含 }n+1\\text{ 空链域} \\qquad k\\text{ 叉链表：}(k-1)n + 1\\text{ 空链域}$$',
    explanation: '$n$ 个结点共有 $n-1$ 条有效分支指针，故空链域 $= kn - (n-1) = (k-1)n + 1$；线索二叉树正是复用这 $n+1$ 个空链域。',
    pitfall: '森林有 $t$ 棵树时有效分支为 $n-t$，二叉链表空链域相应增加，但单棵树恒为 $n+1$。',
    corpusId: 'tb-06212',
  },
  {
    id: 'f-huffman-wpl',
    category: 'structure',
    chapterLabel: '第6章 · 哈夫曼树',
    name: '哈夫曼树点数、WPL 与树高公式',
    formulaLatex: '$$m = 2n-1\\ (n_1=0),\\qquad \\mathrm{WPL} = \\sum_{i=1}^{n} w_i l_i = \\sum \\text{非叶结点权值},\\qquad h = \\max(l_i) + 1$$',
    explanation: '当权值为频率（$\\sum w_i=1$）时平均码长 $\\bar{L}=\\mathrm{WPL}$；树高等于最长编码位数 $+1$（根在第 1 层）。',
    pitfall: 'WPL 定义只加**叶子结点**（绝不把非叶与叶子混加），但数值上恰好等于所有非叶分支结点之和，正好双法验算！',
    corpusId: 'tb-06943',
    problemId: 'exam654-comp-6',
  },
  {
    id: 'f-graph-basic',
    category: 'structure',
    chapterLabel: '第7章 · 图与存储',
    name: '完全图边数、握手定理与存储空间',
    formulaLatex: '$$e_{\\text{无向完全}}=\\frac{n(n-1)}{2},\\quad e_{\\text{有向完全}}=n(n-1),\\quad \\sum_{i=1}^{n}\\mathrm{TD}(v_i)=2e,\\quad \\sum\\mathrm{ID}=\\sum\\mathrm{OD}=e$$',
    explanation: '邻接矩阵空间 $O(n^2)$（无向图对称可压存下三角）；邻接表无向图需 $n$ 表头 $+2e$ 边结点、有向图需 $n$ 表头 $+e$ 弧结点，空间 $O(n+e)$。',
    pitfall: '无向连通图最少 $n-1$ 条边（生成树）；确保**一定连通**需超 $n-1$ 顶点完全图边数即 $\\frac{(n-1)(n-2)}{2}+1$ 条边！',
    corpusId: 'tb-11408',
  },
  {
    id: 'f-hash-btree',
    category: 'structure',
    chapterLabel: '第8章 · 哈希与B树',
    name: '装填因子、除留余数与 $m$ 阶 B 树关键字上下界',
    formulaLatex: '$$\\alpha = \\frac{n}{m},\\quad H(k)=k\\bmod p\\ (p\\le m\\text{最大素数}),\\quad \\text{B树非根键数}\\in\\big[\\lceil m/2\\rceil-1,\\ m-1\\big]$$',
    explanation: '哈希 ASL 仅与装填因子 $\\alpha$、哈希函数及冲突法有关，与记录总数 $n$ 无关；$m$ 阶 B 树含 $N$ 键时共有 $N+1$ 个失败叶结点。',
    pitfall: '除留余数 $p$ 取 $\\le$ 表长 $m$ 的最大质数（不是小于 $m$ 的最大奇数！如 $m=16$ 取 $p=13$ 而非 15）。',
    corpusId: 'tb-15469',
  },

  // ==================== 2. 结构操作与边界条件公式 ====================
  {
    id: 'f-seq-insdel',
    category: 'operation',
    chapterLabel: '第2章 · 顺序表',
    name: '顺序表插入与删除平均移动次数',
    formulaLatex: '$$E_{\\text{ins}} = \\frac{1}{n+1}\\sum_{i=1}^{n+1}(n-i+1) = \\frac{n}{2},\\qquad E_{\\text{del}} = \\frac{1}{n}\\sum_{i=1}^{n}(n-i) = \\frac{n-1}{2}$$',
    explanation: '插入有 $n+1$ 个合法位，从后往前移；删除有 $n$ 个合法位，从前往后移。表尾插删最好 $O(1)$，表头最坏 $O(n)$，平均 $O(n)$。',
    pitfall: '插入均移 $n/2$、删除均移 $(n-1)/2$，选择题最爱把二者对调设坑！',
    corpusId: 'tb-01071',
    problemId: 'exam654-comp-2',
  },
  {
    id: 'f-slist-ops',
    category: 'operation',
    chapterLabel: '第2章 · 单链表',
    name: '单链表头插、尾插、前插与删除核心语句',
    formulaLatex: '$$\\text{插 }s\\text{ 于 }pre\\text{ 后：}\\texttt{s->next=pre->next; pre->next=s;}\\qquad \\text{删 }q\\text{：}\\texttt{q=pre->next; pre->next=q->next; free(q);}$$',
    explanation: '头插法建表与输入逆序；尾插法维护 `r->next=p; r=p;` 且末结点封尾 `r->next=NULL` 与输入同序。',
    pitfall: '插 `s` 绝不可先写 `pre->next=s`，否则丢失后继链造成断链；删除循环条件为 `pre->next!=NULL && k<i-1`。',
    corpusId: 'tb-01625',
    problemId: 'exam654-fill-tail',
  },
  {
    id: 'f-dlist-ops',
    category: 'operation',
    chapterLabel: '第2章 · 双链表',
    name: '双向链表 $p$ 前插 $s$ 四步与删除 $p$ 两步',
    formulaLatex: '$$\\text{前插：}\\texttt{s->prior=p->prior; p->prior->next=s; s->next=p; p->prior=s;}\\quad \\text{删 }p\\text{：}\\texttt{p->prior->next=p->next; p->next->prior=p->prior;}$$',
    explanation: '双链表查前驱/后继均为 $O(1)$，满足 `p->prior->next == p == p->next->prior`；删除 `p` 本身无需遍历找前驱。',
    pitfall: '前插四步中 `p->prior = s` 必须留在最后，先连 `s` 两端再断 `p->prior` 防断链！',
    corpusId: 'tb-01846',
  },
  {
    id: 'f-clist-rear',
    category: 'operation',
    chapterLabel: '第2章 · 循环链表',
    name: '仅设尾指针 `rear` 的循环单链表操作',
    formulaLatex: '$$\\text{头结点}=\\texttt{rear->next},\\quad \\text{首元}=\\texttt{rear->next->next},\\quad \\text{判空：}\\texttt{rear->next==rear}$$',
    explanation: '带尾指针循环单链表在表头和表尾插删均为 $O(1)$，合并两个循环链表只需改 3 条指针在 $O(1)$ 完成。',
    pitfall: '循环单链表判尾不是 `p->next == NULL` 而是 `p->next == head`（无头结点仅剩 1 人为 `p->next == p`）。',
    corpusId: 'tb-01732',
    problemId: 'exam592-fill-josephus',
  },
  {
    id: 'f-lqueue-del',
    category: 'operation',
    chapterLabel: '第3章 · 链队列',
    name: '链队列删除唯一元素的尾指针复位',
    formulaLatex: '$$\\texttt{if (Q->rear == p) Q->rear = Q->front;}$$',
    explanation: '带头结点链队列 `front` 指头结点、`rear` 指尾元；常规出队只改 `front->next`，唯独删最后一个元素后必须将 `rear` 指回头结点。',
    pitfall: '广工高频暗坑！若漏掉该 `if`，释放 `p` 后 `Q->rear` 变成悬空野指针，下次入队立刻崩溃！',
    corpusId: 'tb-03946',
  },
  {
    id: 'f-catalan',
    category: 'operation',
    chapterLabel: '第3/6章 · 栈与二叉树',
    name: '合法出栈序列种数 / $n$ 结点不同二叉树形态数',
    formulaLatex: '$$C_n = \\frac{1}{n+1}\\binom{2n}{n} = \\frac{(2n)!}{(n+1)!\,n!} \\quad (C_1=1,\\ C_2=2,\\ C_3=5,\\ C_4=14,\\ C_5=42)$$',
    explanation: '卡特兰数同时给出：$n$ 个元素进栈的合法出栈序列总数、$n$ 个结点能构成的不同二叉树形态总数。',
    pitfall: '快速判非法出栈序列：任意已出栈元素 $x$ 之后，所有比 $x$ 小的元素必须严格降序（否则非法）。',
    corpusId: 'tb-04460',
    problemId: 'exam654-mcq-stack',
  },
  {
    id: 'f-glist-ops',
    category: 'operation',
    chapterLabel: '第5章 · 广义表',
    name: '广义表长度、深度与 `Head`/`Tail` 规则',
    formulaLatex: '$$\\mathrm{len}(())=0,\\ \\mathrm{depth}(())=1,\\ \\mathrm{depth}(\\text{原子})=0,\\quad \\mathrm{Tail}(L)\\text{ 恒为子表（单元素表尾为 }()\\text{）}$$',
    explanation: '长度 = 最外层逗号分隔的元素数；深度 = 括号最大嵌套重数；`Head` 取首元（可原子可子表），`Tail` 去首元仍带外层括号。',
    pitfall: '`L=((x,y,z),a,(u,t,w))` 取 `u` 需 `Head(Head(Tail(Tail(L))))` — `Tail(Tail(L))` 是 `((u,t,w))` 而非 `(u,t,w)`！',
    corpusId: 'tb-05517',
    problemId: 'exam592-fill-bt-glist',
  },
  {
    id: 'f-bt-unique',
    category: 'operation',
    chapterLabel: '第6章 · 二叉树还原',
    name: '遍历序列 3 选 2 唯一确定二叉树判定律',
    formulaLatex: '$$\\text{先+中 }\\checkmark \\quad \\text{后+中 }\\checkmark \\quad \\text{层+中 }\\checkmark \\quad \\text{先+后 }\\times\\text{（仅正则/满二叉树可唯一）}$$',
    explanation: '必须包含中序序列才能在定根后明确切分左、右子树；单独的「扩展先序（含空子树标记 `.` / `#`）」也可唯一建树。',
    pitfall: '反例：2 结点树（A 左孩 B vs A 右孩 B）先序皆 `AB`、后序皆 `BA`，无法区分单孩子左右方向！',
    corpusId: 'tb-06687',
    problemId: 'exam654-comp-5',
  },
  {
    id: 'f-tree-forest-trav',
    category: 'operation',
    chapterLabel: '第6章 · 树与森林',
    name: '树 / 森林 ↔ 对应二叉树遍历铁律',
    formulaLatex: '$$\\text{树先根}=\\text{二叉树先序},\\quad \\mathbf{\\text{树后根}=\\text{二叉树中序}},\\quad \\text{森林先/中序}=\\text{二叉树先/中序}$$',
    explanation: '按孩子兄弟法（左孩子右兄弟）转换：单树转二叉树根必无右孩子；森林含 $k$ 棵树则对应二叉树根的右链上有 $k$ 个结点。',
    pitfall: '头号易错点：树的**后根（后序）遍历**对应二叉树的**中序遍历**，绝对不是二叉树的后序遍历！',
    corpusId: 'tb-06925',
  },
  {
    id: 'f-thread-01',
    category: 'operation',
    chapterLabel: '第6章 · 线索二叉树',
    name: '统一 0/1 标志位与中序线索树前驱/后继',
    formulaLatex: '$$\\text{tag}=0\\Rightarrow\\text{亲孩子},\\quad \\text{tag}=1\\Rightarrow\\text{线索} \\quad\\begin{cases}\\text{InPre}(p):\\ Ltag=0\\text{ 走左子树最右下}\\\\ \\text{InNext}(p):\\ Rtag=0\\text{ 走右子树最左下}\\end{cases}$$',
    explanation: '中序线索化仅需 1 个全局前驱指针 `pre`；`Ltag=1` 直接取 `LChild` 为前驱，`Rtag=1` 直接取 `RChild` 为后继。',
    pitfall: '由线索树还原原二叉树时，只保留 `tag=0` 的实边、忽略 `tag=1` 的虚线线索即可立即恢复原貌！',
    corpusId: 'tb-06596',
  },
  {
    id: 'f-avl-bf',
    category: 'operation',
    chapterLabel: '第8章 · AVL 树',
    name: '平衡因子与高 $h$ AVL 树最少结点递推',
    formulaLatex: '$$\\mathrm{BF}(T)=h_L - h_R \\in \\{-1, 0, 1\\},\\qquad N_h = N_{h-1} + N_{h-2} + 1\\ (N_0=0,\\ N_1=1,\\ N_2=2,\\ N_3=4,\\ N_4=7)$$',
    explanation: '插入失衡时找离新结点最近的 $|\\mathrm{BF}|=2$ 最小失衡子树：LL 单右旋、RR 单左旋、LR 先左后右、RL 先右后左。',
    pitfall: '注意 $N_h = F_{h+2} - 1$（类斐波那契数列），高 4 至少 7 个结点，高 5 至少 12 个结点。',
    corpusId: 'tb-13396',
  },

  // ==================== 3. 核心算法与复杂度公式 ====================
  {
    id: 'f-bigo-order',
    category: 'algorithm',
    chapterLabel: '第1章 · 复杂度',
    name: '大 $O$ 常见时间复杂度增长率排序',
    formulaLatex: '$$O(1) < O(\\log_2 n) < O(n) < O(n\\log_2 n) < O(n^2) < O(n^3) < O(2^n) < O(n!)$$',
    explanation: '口诀「常对幂指阶」；嵌套独立相乘、三角循环 $\\sum i \\to O(n^2)$、倍增 `i*=2` $\\to O(\\log_2 n)$、开方 `i*i<=n` $\\to O(\\sqrt{n})$。',
    pitfall: '空间复杂度 $S(n)$ 只计除输入本身之外的额外辅助空间（含递归工作栈）；原地工作指辅助空间 $O(1)$。',
    corpusId: 'tb-00347',
    problemId: 'exam654-mcq-1',
  },
  {
    id: 'f-bf-kmp',
    category: 'algorithm',
    chapterLabel: '第4章 · 串匹配',
    name: 'BF 匹配趟数/比较次数 vs KMP 无回溯复杂度',
    formulaLatex: '$$\\text{BF：至多 }n-m+1\\text{ 趟，最坏 }(n-m+1)m = O(nm) \\qquad \\text{KMP：单趟无回溯 }O(n+m)$$',
    explanation: 'BF 失配时主串指针回退至 `i = i - j + 2`（1-based）；KMP 失配时主串 $i$ 绝不回退，仅模式串滑动至 `j = next[j]`。',
    pitfall: '1-based `next[1]=0`，`j>1` 取 `t[1..j-1]` 最长相等真前后缀长 `+1`；0-based 全体减 1（`next[0]=-1`）。',
    corpusId: 'tb-04699',
    problemId: 'exam654-comp-4',
  },
  {
    id: 'f-sparse-fast',
    category: 'algorithm',
    chapterLabel: '第5章 · 稀疏矩阵',
    name: '稀疏矩阵快速转置 `cpot[]` 递推与复杂度对比',
    formulaLatex: '$$\\mathrm{cpot}[1]=1,\\quad \\mathrm{cpot}[c]=\\mathrm{cpot}[c-1]+\\mathrm{num}[c-1] \\quad\\Longrightarrow\\quad O(nu+tu)\\text{ vs }O(nu\\cdot tu)$$',
    explanation: '`num[c]` 统计原矩阵第 `c` 列非零元数，`cpot[c]` 给该列在转置表 $T$ 中的首位置，每落位一条执行 `cpot[col]++`。',
    pitfall: '严防 0-based 与 1-based 混淆：Ch5 PPT P71 用 0-based（`cpot[0]=0`），教材与 A卷654 综3 常用 1-based（`cpot[1]=1`）。',
    corpusId: 'tb-05327',
    problemId: 'exam654-comp-3',
  },
  {
    id: 'f-dfs-bfs',
    category: 'algorithm',
    chapterLabel: '第7章 · 图的遍历',
    name: 'DFS 与 BFS 时间复杂度与辅助空间公式',
    formulaLatex: '$$T(n,e)=\\begin{cases}O(n^2), & \\text{邻接矩阵}\\\\ O(n+e), & \\text{邻接表}\\end{cases},\\qquad S_{\\text{辅助}}(n)=O(n)\\text{（}\\texttt{visited[n]}+\\text{栈/队列）}$$',
    explanation: 'DFS 借助递归栈（类树先序），BFS 借助队列（类树层序，天然求无权图单源最短路）；外层调用次数 = 无向图连通分量数。',
    pitfall: 'BFS 必须在顶点**入队前**立即置 `visited[w]=1`，若拖到出队再置会产生重复入队！',
    corpusId: 'tb-10487',
  },
  {
    id: 'f-mst-prim-kruskal',
    category: 'algorithm',
    chapterLabel: '第7章 · 最小生成树',
    name: 'Prim（加点法）vs Kruskal（加边法）复杂度',
    formulaLatex: '$$\\text{Prim：}O(n^2)\\text{（稠密图，辅助数组 }\\texttt{closedge[n]}\\text{）}\\qquad \\text{Kruskal：}O(e\\log_2 e)\\text{（稀疏图，并查集判环）}$$',
    explanation: '安全边定理：跨割 $(U, V-U)$ 的最轻边必属于某棵 MST；Prim 只挑跨割最轻边，Kruskal 按全局边权升序挑不成环边。',
    pitfall: '注意 A卷592 填17：Kruskal 可选与当前连通分量不相连的全局最轻边，Prim 绝不能跨出已选点集 $U$！',
    corpusId: 'tb-10611',
    problemId: 'exam592-fill-stack-mst',
  },
  {
    id: 'f-sp-dijkstra-floyd',
    category: 'algorithm',
    chapterLabel: '第7章 · 最短路径',
    name: 'Dijkstra 单源松弛 vs Floyd 全源动态规划',
    formulaLatex: '$$\\text{Dijkstra }O(n^2):\\ \\mathrm{dist}[j]=\\min(\\mathrm{dist}[j],\\ \\mathrm{dist}[k]+w_{kj})\\qquad \\text{Floyd }O(n^3):\\ D^{(k)}[i][j]=\\min(D[i][j],\\ D[i][k]+D[k][j])$$',
    explanation: 'Dijkstra 辅助空间 $O(n)$（`S/dist/path`），要求**全图边权非负**；Floyd 辅助空间 $O(n^2)$，允许负权边（无负权环）。',
    pitfall: 'Floyd 三重循环的中转点 `k` **必须在最外层**（`for k -> for i -> for j`），放进内层结果直接错！',
    corpusId: 'tb-11034',
    problemId: 'exam592-design-2-park',
  },
  {
    id: 'f-aov-topo',
    category: 'algorithm',
    chapterLabel: '第7章 · AOV 网',
    name: 'AOV 拓扑排序复杂度与有环判定',
    formulaLatex: '$$T(n,e)=\\begin{cases}O(n+e), & \\text{邻接表}\\\\ O(n^2), & \\text{邻接矩阵}\\end{cases},\\qquad \\text{输出顶点数} < n \\iff \\text{存在有向回路}$$',
    explanation: '借助 `indegree[n]` 与栈/队列存放所有入度为 0 的顶点；拓扑序列一般不唯一（多个入度 0 顶点可任意先出）。',
    pitfall: '若某有向无环图存在唯一拓扑序列，则任意相邻两顶点间必存在有向边（构成哈密顿路径）。',
    corpusId: 'tb-10731',
  },
  {
    id: 'f-aoe-cp',
    category: 'algorithm',
    chapterLabel: '第7章 · AOE 网',
    name: 'AOE 关键路径与关键活动五连公式',
    formulaLatex: '$$\\begin{aligned}ve(j)&=\\max\\{ve(i)+w_{ij}\\},\\qquad vl(i)=\\min\\{vl(j)-w_{ij}\\} \\\\ e(k)&=ve(i),\\quad l(k)=vl(j)-w_{ij},\\quad \\mathrm{TF}(k)=l(k)-e(k)=0\\Rightarrow\\text{关键活动}\\end{aligned}$$',
    explanation: '源点到汇点的**最长**路径即为关键路径（决定最短总工期）；关键活动无松弛时间，延期 1 天总工期即延 1 天。',
    pitfall: '正推 `ve` 取 $\\max$，逆推 `vl` 取 $\\min$，绝不可搞反！存在多条关键路径时，仅加快某一条上的非公共活动无法缩短工期。',
    corpusId: 'tb-10836',
    problemId: 'exam592-calc-1-aoe',
  },
  {
    id: 'f-seq-bin-asl',
    category: 'algorithm',
    chapterLabel: '第8章 · 线性查找',
    name: '顺序查找与折半查找 ASL 公式',
    formulaLatex: '$$\\text{顺序：}\\mathrm{ASL}_{\\text{成}}=\\frac{n+1}{2},\\ \\mathrm{ASL}_{\\text{败}}=n+1 \\qquad \\text{折半：最多比较 }\\lfloor\\log_2 n\\rfloor+1\\text{ 次，}\\mathrm{ASL}\\approx\\log_2(n+1)-1$$',
    explanation: '折半查找双前提缺一不可：**顺序存储 + 关键字有序**（有序单链表无法折半！）；判定树必为平衡二叉树。',
    pitfall: '折半查找 `mid = (low+high)/2` 后，左缩 `high = mid - 1`、右缩 `low = mid + 1`，切忌漏写 `±1` 造成死循环。',
    corpusId: 'tb-13198',
  },
  {
    id: 'f-block-asl',
    category: 'algorithm',
    chapterLabel: '第8章 · 分块查找',
    name: '分块查找（索引顺序）ASL 与最佳块长',
    formulaLatex: '$$\\mathrm{ASL}=L_b + L_w = \\frac{b+1}{2}+\\frac{s+1}{2}=\\frac{n/s + s}{2}+1,\\qquad s=\\sqrt{n}\\text{ 时最小 }\\mathrm{ASL}=\\sqrt{n}+1$$',
    explanation: '口诀「块间有序、块内无序」：索引表存每块最大关键字和起始地址，块间可顺序或折半查找，块内顺序查找。',
    pitfall: '当索引表改用折半查找时，$L_b \\approx \\lceil\\log_2(b+1)\\rceil$，但块内依然只能顺序查找 $L_w=(s+1)/2$。',
    corpusId: 'tb-13235',
  },
  {
    id: 'f-hash-asl',
    category: 'algorithm',
    chapterLabel: '第8章 · 哈希查找',
    name: '哈希表成功与不成功 ASL 口径',
    formulaLatex: '$$\\mathrm{ASL}_{\\text{成功}}=\\frac{1}{n}\\sum_{i=1}^{n} C_i,\\qquad \\mathrm{ASL}_{\\text{不成功}}=\\frac{1}{r}\\sum_{addr=0}^{r-1} U_{addr}$$',
    explanation: '线性探测易生二次聚集（堆积）；链地址法无堆积、易删除；开放定址删除只能做逻辑删除标记，不能直接置空。',
    pitfall: '最大手算陷阱：不成功 ASL 的分母是哈希函数值域入口数 $r$（如 $H(k)=k\\bmod 11$ 除以 $11$，而非表长 $13$ 或元素数 $n$）！',
    corpusId: 'tb-15507',
  },
  {
    id: 'f-sort-all',
    category: 'algorithm',
    chapterLabel: '第9章 · 内部排序',
    name: '八大排序复杂度、空间与稳定性总公式',
    formulaLatex: '$$\\text{快排平均 }O(n\\log_2 n)/\\text{最坏 }O(n^2)\\text{ 栈 }O(\\log_2 n),\\quad \\text{堆排 }O(n\\log_2 n)/O(1),\\quad \\text{归并 }O(n\\log_2 n)/O(n),\\quad \\text{基数 }O(d(n+r))$$',
    explanation: '稳定性秒杀口诀：**「快选希堆」不稳定**（快速、简单选择、希尔、堆排）；直插、折半插、冒泡、归并、基数均稳定。',
    pitfall: '快排不是 $O(1)$ 原地空间（递归栈平均 $O(\\log_2 n)$ 最坏 $O(n)$）；求海量数据前 $K$ 大/小必选堆排序！',
    corpusId: 'tb-16575',
  },
];

// ==============================================================================
// 22 Classified Special Topics across 5 Categories (merged with EXTRA_SPECIAL_TOPICS)
// ==============================================================================
const BASE_SPECIAL_TOPICS: SpecialTopic[] = [
  // -------------------- LINEAR / STRING / MATRIX (3) --------------------
  {
    id: 'topic-cqueue-overflow',
    num: 1,
    group: 'linear',
    groupLabel: '线性与串阵 · 专题 1',
    examWeight: '选择 + 代码填空高频',
    title: '假溢出与循环队列专题（判空/判满/求长/链队列暗坑）',
    shortTitle: '假溢出与循环队列',
    subtitle: '彻底厘清顺序队列为何假溢出、循环队列三种空满区分法，以及 A卷654 选5 & 填4 满分代码',
    keyTakeaways: [
      {
        label: '什么是「假溢出」',
        body: '普通顺序队列中，随着不断入队出队，`front` 与 `rear` 持续向高下标推进，当 `rear == MAXSIZE` 时数组前端仍有大量已出队留出的空闲单元却无法再入队，这种**数组未真满却报错上溢**的现象称为**假溢出**。',
      },
      {
        label: '循环队列取模三件套',
        body: '将数组首尾逻辑相接成环：入队 `rear = (rear + 1) % M`；出队 `front = (front + 1) % M`；任意时刻元素个数万能公式 `len = (rear - front + M) % M`。',
      },
      {
        label: '空满态反证秒杀法（A卷654 选5）',
        body: '当 `front == rear` 且题干未给 `tag`/`size` 时，若题干说「此后又**正常插入**了 $k$ 个元素」，立刻反推出插前必为**空队**（0 个元素），插后共 $k$ 个元素！',
      },
    ],
    tables: [
      {
        title: '循环队列区分「队空」与「队满」三种方案全对比（数组容量 M）',
        headers: ['方案', '最大容量', '队空条件', '队满条件', '考场高频度'],
        rows: [
          ['① 牺牲 1 个存储单元（最常考）', '$M - 1$', '`front == rear`', '`(rear + 1) % M == front`', '★★★★★（广工 A卷654 必考）'],
          ['② 增设标志位 `tag`（入队置1出队置0）', '$M$', '`front == rear && tag == 0`', '`front == rear && tag == 1`', '★★★★☆（不损失空间）'],
          ['③ 增设长度计数器 `size`', '$M$', '`size == 0`', '`size == M`', '★★★☆☆（求长 $O(1)$）'],
        ],
      },
    ],
    codeBlanks: [
      {
        id: 'cb-cqueue-leave',
        title: '高频代码挖空 1 · 循环队列出队 `Leave()` 与入队 `Enter()`（A卷654 填4 同源）',
        caption: '点击每个遮挡空槽自测指针与取模边界，避免漏写 `% MaxSize`！',
        pieces: [
          { code: 'DataType Leave() {\n    if ( ' },
          { blank: { id: 'cq1', label: '① 队空条件', answer: 'front == rear', explain: '牺牲一单元法下，头尾指针相等即队空' } },
          { code: ' ) return nulldata;\n    DataType e = QueueList[front];\n    ' },
          { blank: { id: 'cq2', label: '② 队头取模推进', answer: 'front = (front + 1) % MaxSize', explain: '循环队列严禁写 front++，必须对 MaxSize 取模！' } },
          { code: ';\n    return e;\n}\nbool Enter(DataType x) {\n    if ( ' },
          { blank: { id: 'cq3', label: '③ 队满条件', answer: '(rear + 1) % MaxSize == front', explain: '队尾下一格追上队头即判满，最多存 MaxSize - 1 个元素' } },
          { code: ' ) return false;\n    QueueList[rear] = x;\n    rear = (rear + 1) % MaxSize;\n    return true;\n}' },
        ],
      },
      {
        id: 'cb-lqueue-del',
        title: '高频代码挖空 2 · 带头结点链队列出队（删唯一元素尾指针暗坑！）',
        caption: '广工经典暗坑：删掉队列里最后一个元素后必须复位 `Q->rear`！',
        pieces: [
          { code: 'int DeleteQueue(LinkQueue *Q, DataType *x) {\n    if (Q->front == Q->rear) return 0;\n    LinkQueueNode *p = Q->front->next;\n    *x = p->data;\n    Q->front->next = ' },
          { blank: { id: 'lq1', label: '① 摘除首元', answer: 'p->next', explain: '令头结点跳过首元 p 指向新队头' } },
          { code: ';\n    if ( ' },
          { blank: { id: 'lq2', label: '② 删唯一元素判定', answer: 'Q->rear == p', explain: '若被删结点 p 恰是尾结点，说明队列变空' } },
          { code: ' )\n        ' },
          { blank: { id: 'lq3', label: '③ 尾指针复位', answer: 'Q->rear = Q->front', explain: '必须将 rear 指回头结点，否则 free(p) 后 rear 成为野指针！' } },
          { code: ';\n    free(p);\n    return 1;\n}' },
        ],
      },
    ],
    pitfalls: [
      '审题一定先确认 `front` 指向「当前队头元素」还是「队头元素前一格」，以及 `rear` 指向「队尾元素」还是「队尾后一空位」，再套公式！',
      '求元素个数 `(rear - front + M) % M` 绝不能漏写 `+ M`，否则当 `rear < front` 时 C 语言取模得负数！',
    ],
    textbookCorpusIds: ['tb-03072', 'tb-03988', 'tb-03994', 'tb-04028', 'tb-03946'],
    pptRef: { docFile: 'final-review.pptx', slideNum: 44, label: '总复习 PPT S44 循环队列' },
    relatedProblemIds: ['exam654-mcq-cqueue', 'exam654-fill-cqueue'],
    drillRule: {
      label: '假溢出与循环队列专练',
      chapters: ['ch3'],
      pattern: '假溢出|循环队列|front|rear|链队列',
      maxCount: 24,
    },
  },
  {
    id: 'topic-kmp-bf',
    num: 2,
    group: 'linear',
    groupLabel: '线性与串阵 · 专题 2',
    examWeight: '10 分综合大题必考',
    title: 'KMP 与 BF 串模式匹配（匹配趟数、比较次数与 next 手算）',
    shortTitle: 'KMP 与 BF 趟数/next',
    subtitle: '精准掌握 BF 最多跑多少趟、每趟比较与回溯位置，以及 KMP 单趟无回溯原理与双口径 next 手算',
    keyTakeaways: [
      {
        label: 'BF（暴力/朴素匹配）有多少趟？',
        body: '设主串 $S$ 长度 $n$、模式串 $T$ 长度 $m$（$m\\le n$）：每趟从主串的起点 `start` 逐位比对，失败则主串回溯至 `start + 1`、模式串回到首位。\n- **最多匹配趟数**：起点从 $1$ 试到 $n - m + 1$，共 **$n - m + 1$ 趟**（匹配失败最多比完 $n-m+1$ 趟；第 $k$ 趟成功则跑了 $k$ 趟）。\n- **最坏比较次数**：如 $S = \\text{\"00000001\"}(n=8)$、$T = \\text{\"001\"}(m=3)$，前 $n-m=5$ 趟每趟前 $m-1$ 位全等、末位失配（各比 $m$ 次），第 $n-m+1=6$ 趟全比完 $m$ 次，总计 **$(n - m + 1) \\times m = 6\\times 3 = 18$ 次** $\\Rightarrow O(n\\cdot m)$！\n- **最好比较次数**：第 1 趟就命中，仅需 **$m$ 次**（$O(m)$）。',
      },
      {
        label: 'KMP 有多少趟？为何只需 $O(n+m)$？',
        body: 'KMP 预处理模式串得到 `next[]`（耗 $O(m)$），匹配阶段**主串指针 $i$ 绝不回溯**（单趟从头扫到尾最多走 $n$ 步，不重复回退主串！），失配时模式串按 `j = next[j]` 向右滑动。主串扫描 + 模式串回退总次数 $\\le 2n$，总时间复杂度 **$O(n + m)$**。',
      },
      {
        label: '手算 `next[]` 1-based / 0-based 双口径零错法',
        body: '- **1-based（教材/严蔚敏口径）**：`next[1] = 0`，`next[2] = 1`；对 $j\\ge 2$，看前序子串 `t[1..j-1]` 的**最长相等真前后缀长度 $k$**，则 `next[j] = k + 1`。\n- **0-based（C 数组 / `ch04-kmp.ppt` 口径）**：全体直接减 $1$，`next[0] = -1`，`next[1] = 0`，`next[j] = k`！\n- **广工真题 `"abaabcabc"`（长 $9$）**：1-based $= [0, 1, 1, 2, 2, 3, 1, 2, 3]$；0-based $= [-1, 0, 0, 1, 1, 2, 0, 1, 2]$。\n- **2026 新版 `KMP算法.ppt` S22 新增例题 `"ABCDABCDA"`（长 $9$）**：0-based $= [-1, 0, 0, 0, 0, 1, 2, 3, 4]$（1-based $= [0, 1, 1, 1, 1, 2, 3, 4, 5]$）。',
      },
    ],
    tables: [
      {
        title: 'BF 算法 vs KMP 算法趟数、回溯与复杂度全景对比',
        headers: ['对比维度', 'BF 朴素模式匹配', 'KMP 算法（及改进 nextval）'],
        rows: [
          ['主串指针 $i$ 是否回溯', '**每趟失配必回溯**：`i = i - j + 2`（1-based）', '**永不回溯**（$i$ 只增不减，单趟扫主串）'],
          ['最多匹配趟数（长 $n$ 搜长 $m$）', '**$n - m + 1$ 趟**（每趟起点右移 1 位）', '主串仅单趟遍历（模式串内部滑动）'],
          ['最坏字符比较次数', '$(n - m + 1) \\times m \\implies O(n\\cdot m)$', '预处理 $O(m)$ + 匹配 $O(n) \\implies O(n + m)$'],
          ['最好情况复杂度', '$O(m)$（第 1 趟即命中）', '$O(n + m)$（最坏依然线性稳定）'],
          ['辅助空间复杂度', '$O(1)$', '$O(m)$（存放 `next[m]` 数组）'],
        ],
      },
    ],
    codeBlanks: [
      {
        id: 'cb-bf-kmp',
        title: '高频代码挖空 · BF 回溯公式与 KMP 失配滑动对比',
        caption: '重点区分 BF 失配时的双指针回溯 vs KMP 失配时主串 `i` 不动仅滑动 `j`！',
        pieces: [
          { code: '// BF 算法（1-based 串，S[1..n], T[1..m]）\nwhile (i <= n && j <= m) {\n    if (S[i] == T[j]) { i++; j++; }\n    else {\n        i = ' },
          { blank: { id: 'bf1', label: '① BF主串回溯', answer: 'i - j + 2', explain: '退回本趟起点的下一位（0-based 写法为 i = i - j + 1）' } },
          { code: ';\n        j = 1;\n    }\n}\n\n// KMP 算法（1-based，next[1] = 0）\nwhile (i <= n && j <= m) {\n    if ( ' },
          { blank: { id: 'kmp1', label: '② KMP推进条件', answer: 'j == 0 || S[i] == T[j]', explain: 'j==0 表示首位失配需主串前进一步且模式串回到第1位' } },
          { code: ' ) { i++; j++; }\n    else\n        ' },
          { blank: { id: 'kmp2', label: '③ KMP滑动语句', answer: 'j = next[j]', explain: '主串指针 i 绝不回溯！仅模式串跳至最长真前后缀后一位' } },
          { code: ';\n}\nif (j > m) return ' },
          { blank: { id: 'kmp3', label: '④ 匹配成功起始位', answer: 'i - m', explain: '匹配完毕时 i 停在子串尾后一格，减去模式串长 m 即为首字符位置' } },
          { code: '; else return 0;' },
        ],
      },
    ],
    pitfalls: [
      '真前后缀「不能包含子串本身」！例如 `t[1..3] = "aba"`，最长相等真前后缀是 `"a"`（长 1），绝不是 `"aba"`（长 3）！',
      '考场答 `next` 数组时，务必在表头写明「下标从 1 开始（`next[1]=0`）」或把 0-based 与 1-based 两行并列写出，稳拿满分不丢口径分。',
    ],
    textbookCorpusIds: ['tb-04638', 'tb-04643', 'tb-04652', 'tb-04699', 'tb-04852'],
    pptRef: { docFile: 'ch04-kmp.ppt', slideNum: 22, label: 'KMP算法 2026版 S22 NEXT推导例题' },
    relatedProblemIds: ['exam654-comp-4'],
    drillRule: {
      label: 'KMP 与 BF 串匹配专练',
      chapters: ['ch4'],
      pattern: 'KMP|next|BF|回溯|模式匹配|串',
      maxCount: 25,
    },
  },
  {
    id: 'topic-matrix-union',
    num: 7,
    group: 'matrix',
    groupLabel: '矩阵 · 三元组与十字链',
    examWeight: '计算必考 + 结构定义专项',
    title: '数组行/列优先偏移、压缩矩阵与广义表共用体专题',
    shortTitle: '矩阵偏移 & 广义表共用体',
    subtitle: '吃透二维/三维数组行列优先偏移公式，并一处不漏盘点全教材与 980 页 PPT 中所有使用 `union` 共用体的结点结构',
    keyTakeaways: [
      {
        label: '矩阵行优先 vs 列优先秒算技巧',
        body: '面对任意下标范围 $A[c_1..d_1][c_2..d_2]$（每元素占 $L$ 字节）：\n1. 先算总行数 $m = d_1 - c_1 + 1$，总列数 $n = d_2 - c_2 + 1$；\n2. **行优先**看跨过多少「整行」：跨过 $(i - c_1)$ 整行（每行 $n$ 个）+ 本行前 $(j - c_2)$ 个 $\\Rightarrow [(i-c_1)n + (j-c_2)]L$；\n3. **列优先**看跨过多少「整列」：跨过 $(j - c_2)$ 整列（每列 $m$ 个）+ 本列前 $(i - c_1)$ 个 $\\Rightarrow [(j-c_2)m + (i-c_1)]L$。',
      },
      {
        label: '全课程「共用体 `union`」地毯式排查结论（零遗漏！）',
        body: '核查全书 16,824 段正文与 977 页 2026 最新版 PPT，数据结构课程中**明确使用 `union`（联合体/共用体）配枚举标志 `tag`** 的核心存储结构共有以下 3+1 处：\n1. **第 5 章 · 广义表「头尾链表」`GLNode`**（教材 P144 / Ch5 PPT S49）：`tag` 区分原子 `ATOM(0)` 与子表 `LIST(1)`，`union { AtomType atom; struct { GList hp, tp; } htp; } atom_htp;`。\n2. **第 5 章 · 广义表「同层结点链」`GLNode`**（教材 P146）：`tp` 移到 `union` 外层，内部仅 `union { AtomType atom; struct GLNode *hp; } atom_hp;`（无论原子还是表结点统一 3 域！）。\n3. **第 6/8 章 · B+ 树结点结构 `BPNode`**（**Ch6 2026版 PPT S193 独有考点！**）：`NodeTag tag` 区分分支索引结点 `branch` 与叶子数据结点 `leaf`，`union pointer { struct BTNode *ptr[M+1]; RecType *recptr[M+1]; } ptrType;`（非叶存子树指针数组，叶子存记录指针数组，互斥共用内存！）。\n4. **经典延伸 · 稀疏矩阵带头结点十字链表变体**：部分教材把头结点的值域与链表指针合写为 `union { ElemType e; struct OLNode *next; }`（注：本校耿国华教材 P141 直接用独立 `row_head[] / col_head[]` 数组，未写 `union`）。',
      },
      {
        label: '横向拓展：「标志位 + 复用内存」同类思想辨析',
        body: '① `union`（广义表、B+ 树）：不同类型成员互斥，靠 `tag` 决定按哪一种成员解释同一块内存；② **线索二叉树**（`Ltag / Rtag`）：孩子指针与线索指针**同为 `BiTNode*` 类型**，无需写 `union`，直接靠 `0/1` 标志复用同一指针域；③ **共享栈**：同一数组两端复用物理内存。',
      },
    ],
    tables: [
      {
        title: '全课程涉及 `union` 共用体（及标志域复用）的数据结构总表',
        headers: ['数据结构', '出处位置', '标志域 `tag`', '共用体 `union` 互斥成员', '设计目的'],
        rows: [
          ['广义表 · 头尾链表 `GLNode`', '教材 P144 · Ch5 PPT S49', '`ElemTag tag` (`ATOM=0 / LIST=1`)', '`atom` vs `struct { *hp, *tp } htp`', '原子只存值，表结点只存表头/表尾指针'],
          ['广义表 · 同层结点链 `GLNode`', '教材 P146', '`ElemTag tag` (`ATOM=0 / LIST=1`)', '`atom` vs `struct GLNode *hp`（`tp`在外）', '所有结点外层均 3 域，同层顺 `tp` 链接'],
          ['B+ 树结点 `BPNode`', '**Ch6 2026版 PPT S193**（易漏！）', '`NodeTag tag` (`branch / leaf`)', '`*ptr[M+1]` 子树指针 vs `*recptr[M+1]` 记录指针', '分支结点只存索引子树，叶子只存记录地址'],
          ['稀疏矩阵循环十字链表（拓展）', '严版变体（耿版 P141 用头数组）', '头结点 vs 非零元结点', '`ElemType e` vs `struct OLNode *next`', '表头结点与非零元结点复用同一结构'],
        ],
      },
    ],
    codeBlanks: [
      {
        id: 'cb-glist-bplus-union',
        title: '高频代码挖空 · 广义表头尾链表（P144）& B+ 树 `BPNode`（Ch6 2026版 PPT S193）共用体定义',
        caption: '记住访问共用体成员的完整层级路径（如 `L->atom_htp.htp.hp`），这是广义表递归代码的头号挖空点！',
        pieces: [
          { code: '// 1. 广义表头尾链表结构（教材 P144）\ntypedef enum { ATOM, LIST } ElemTag; // ATOM=0, LIST=1\ntypedef struct GLNode {\n    ElemTag tag;\n    ' },
          { blank: { id: 'un1', label: '① 共用体关键字', answer: 'union', explain: '原子值域与表指针域互斥，用 union 节省内存' } },
          { code: ' {\n        AtomType atom;\n        struct { struct GLNode *hp, *tp; } htp;\n    } atom_htp;\n} GLNode, *GList;\n\n// 访问非空表 L 的表头指针：\nGList headPtr = ' },
          { blank: { id: 'un2', label: '② 取表头指针路径', answer: 'L->atom_htp.htp.hp', explain: '先经共用体名 atom_htp，再进结构 htp，最后取 hp' } },
          { code: ';\n\n// 2. B+ 树结点结构（Ch6 PPT S194）\ntypedef struct BPNode {\n    NodeTag tag;   // branch(非叶) 或 leaf(叶)\n    int keynum;\n    KeyType key[M + 1];\n    union pointer {\n        struct BPNode *ptr[M + 1];   // 非叶：' },
          { blank: { id: 'un3', label: '③ 非叶成员含义', answer: '子树指针向量', explain: '非叶索引结点存放指向 M 棵子树的指针' } },
          { code: '\n        RecType *recptr[M + 1];      // 叶子：' },
          { blank: { id: 'un4', label: '④ 叶子成员含义', answer: '数据记录指针向量', explain: '只有 B+ 树的叶子结点才存放指向实际数据记录的指针' } },
          { code: '\n    } ptrType;\n} BPNode;' },
        ],
      },
    ],
    pitfalls: [
      '二维数组下标不一定从 0 或 1 开始！若题干给 `A[-2..5][1..6]`，总行数 $= 5-(-2)+1 = 8$、总列数 $= 6-1+1 = 6$，代入通式绝不出错。',
      '广义表头尾链表的表结点 3 域 `(tag, hp, tp)`、原子结点 2 域 `(tag, atom)`；同层结点链无论原子还是表结点均 3 域！',
    ],
    textbookCorpusIds: ['tb-05001', 'tb-05041', 'tb-05090', 'tb-05523', 'tb-05545', 'tb-05099'],
    pptRef: { docFile: 'ch05-array-glist.ppt', slideNum: 49, label: 'Ch5 PPT S49 广义表共用体' },
    relatedProblemIds: ['exam654-comp-1', 'exam654-comp-3', 'exam592-fill-bt-glist'],
    drillRule: {
      label: '矩阵偏移与广义表共用体专练',
      chapters: ['ch5'],
      pattern: '行优先|列优先|以行为主|以列为主|广义表|头尾链|同层|下三角|对称矩阵|三对角|稀疏矩阵',
      maxCount: 28,
    },
  },

  // ==================== TREE TOPICS (4 dedicated topics!) ====================
  {
    id: 'topic-bt-props-unique',
    num: 4,
    group: 'tree',
    groupLabel: '树与图重镇（65%）· 树专题 1',
    examWeight: '选择 + 填空 + 10 分大题',
    title: '二叉树五大性质、一般树度数与「3 选 2」唯一确定二叉树',
    shortTitle: '二叉树性质 & 3选2还原',
    subtitle: '一般树双方程校验、完全二叉树编号与度统计，彻底讲透先序/中序/后序 3 选 2 能否唯一确定二叉树',
    keyTakeaways: [
      {
        label: '一般树与二叉树核心计数公式',
        body: '- **一般树**：总结点 $n = \\sum n_i = 1 + \\sum i\\cdot n_i \\implies n_0 = 1 + \\sum_{i\\ge 2}(i-1)n_i$（A卷654 选8 度为 3 的树直接代 $n_0 = 1 + n_2 + 2n_3$ 验存在性！）。\n- **完全二叉树（$n$ 结点）**：高度 $h = \\lfloor\\log_2 n\\rfloor + 1$；度 1 结点 $n_1 = 1$（$n$ 偶）或 $0$（$n$ 奇）；叶子数 $n_0 = \\lceil n/2\\rceil$；最后非叶结点编号 $\\lfloor n/2\\rfloor$。\n- **二叉链表**：$n$ 结点必有 $2n$ 个指针域，其中 $n-1$ 非空、**$n+1$ 个空链域**。',
      },
      {
        label: '先序 / 中序 / 后序「3 选 2」能否唯一确定一棵二叉树？',
        body: '核心规律只有四个字：**必须含中序！**\n- ✅ **先序 + 中序**：先序第 1 个必为根，用根切分中序得左/右子树，**唯一确定**。\n- ✅ **后序 + 中序**：后序最后 1 个必为根，用根切分中序得左/右子树，**唯一确定**。\n- ✅ **层序 + 中序**：层序首元素定当前子树根，配合中序切分左右，**唯一确定**。\n- ❌ **先序 + 后序**：**不能唯一确定！** 仅能确定祖先—子孙关系，**无法区分单孩子结点是左孩子还是右孩子**！\n  - **必背最小反例**：2 结点树（根 `A` 仅左孩 `B` vs 根 `A` 仅右孩 `B`），先序均为 `AB`、后序均为 `BA`！\n  - **特殊追问**：若额外限定「每个非叶结点都有 2 个孩子（正则/哈夫曼/满二叉树）」，则先序 + 后序**可以**唯一确定！',
      },
    ],
    tables: [
      {
        title: '遍历序列组合「能否唯一确定二叉树」速查表',
        headers: ['已知遍历序列组合', '能否唯一确定', '原因与定位方法', '考场高频陷阱'],
        rows: [
          ['先序 + 中序', '✅ **能**', '先序首元素定根，中序以根切分左右子树', '注意单枝左斜（先=中逆序）与右斜（先=中）'],
          ['后序 + 中序', '✅ **能**', '后序末元素定根，中序以根切分左右子树', '先建右子树还是左子树都行，别数错段长'],
          ['层序 + 中序', '✅ **能**', '按层序逐个取最靠前节点定子树根，中序分左右', '容易遗漏中序子树为空的分支'],
          ['先序 + 后序', '❌ **不能**', '只能定父子关系，无法区分单孩子是左还是右', '若题干说「每个分支结点度均为 2」则变为 ✅ 能！'],
          ['单个「扩展先序」（含空标记 `.`/`#`）', '✅ **能**', '空子树显式占位，递归直接唯一建树', '普通无空标记的单序列绝不能唯一确定！'],
        ],
      },
    ],
    pitfalls: [
      '已知叶子数 $n_0=50$ 问「总结点至少多少」：由 $n_0=n_2+1$ 得 $n_2=49$，取最少必令 $n_1=0$，故最少 $2n_0-1=99$ 个（A卷592 填12 原题！）。',
      '还原二叉树画完后，**务必自己按画好的图默读一遍先序和中序**，100% 吻合再写后序答案！',
    ],
    textbookCorpusIds: ['tb-05815', 'tb-05998', 'tb-06024', 'tb-06051', 'tb-06212', 'tb-06687', 'tb-06656'],
    pptRef: { docFile: 'ch06-tree.ppt', slideNum: 132, label: 'Ch6 2026版 PPT S132 两遍历还原二叉树' },
    relatedProblemIds: ['exam654-mcq-tree-deg', 'exam654-mcq-bt-trav', 'exam654-comp-5', 'exam592-fill-bt-glist'],
    drillRule: {
      label: '二叉树性质与 3 选 2 还原专练',
      chapters: ['ch6'],
      pattern: '完全二叉树|满二叉树|叶子|度为|空链域|空指针|唯一确定|先序.*中序|中序.*后序|先序.*后序|还原二叉树',
      maxCount: 30,
    },
  },
  {
    id: 'topic-tree-traversal-code',
    num: 5,
    group: 'tree',
    groupLabel: '树与图重镇（65%）· 树专题 2',
    examWeight: '代码填空 + 转换必考',
    title: '树的遍历、树/森林转换对应铁律 & 递归/非递归指针挖空',
    shortTitle: '树遍历 · 转换 · 指针挖空',
    subtitle: '牢记「树先根=二叉树先序、树后根=二叉树中序」，吃透递归程序调用栈、非递归遍历与考场高频指针挖空',
    keyTakeaways: [
      {
        label: '树 / 森林与对应二叉树遍历铁律（必须背死！）',
        body: '用**孩子兄弟表示法**（`FirstChild` 作左孩子、`NextSibling` 作右孩子）把树/森林转成二叉树后：\n- **树的先根遍历（先序） ＝ 对应二叉树的先序遍历**\n- **树的后根遍历（后序） ＝ 对应二叉树的中序遍历**（⚠️ 头号送分也是头号丢分点：绝不是二叉树的后序！）\n- **森林的先序遍历 ＝ 对应二叉树的先序遍历**\n- **森林的中序遍历 ＝ 对应二叉树的中序遍历**\n- **形态规律**：单棵树转成的二叉树，**根结点必无右孩子**；含 $k$ 棵树的森林转成的二叉树，从根出发沿右指针走共有 $k$ 个结点；树中无孩子的叶子数 $=$ 对应二叉树中**左指针为空**的结点数！',
      },
      {
        label: '递归遍历的程序调用栈过程（如何进层/退层）',
        body: '调用 `PreOrder(root)` 时，系统工作栈压入当前帧 `(root指针, 返回地址)`：\n1. 首次到达结点 `root`（第 1 次经过）→ **先序**输出；\n2. 递归左子树 `PreOrder(root->LChild)`，左子树全部退栈返回 `root`（第 2 次经过）→ **中序**输出；\n3. 递归右子树 `PreOrder(root->RChild)`，右子树全部退栈返回 `root`（第 3 次经过）→ **后序**输出，释放本层栈帧回到双亲。\n因此任意递归遍历中**每个结点都经过 3 次**，时间复杂度 $O(n)$，递归工作栈深度 $=$ 树高 $O(h)$（最坏斜树 $O(n)$）。',
      },
    ],
    tables: [
      {
        title: '树、森林与对应二叉树遍历精确对照表',
        headers: ['一般树', '森林', '对应二叉树（孩子兄弟法）', '记忆要诀'],
        rows: [
          ['**先根遍历**（先序）', '**先序遍历**', '**先序遍历（DLR）**', '三者完全一致，都是先序！'],
          ['**后根遍历**（后序）', '**中序遍历**', '**中序遍历（LDR）**', '树无中根，树后根 = 森林中序 = 二叉树中序！'],
          ['—（无对应）', '后序遍历（按树顺序）', '后序遍历（LRD）', '一般教材重点只考前两行！'],
        ],
      },
    ],
    codeBlanks: [
      {
        id: 'cb-bt-preorder-create',
        title: '高频指针挖空 1 · 先序递归遍历与扩展先序建树 `CreateBiTree`（注意二级指针 `*bt`！）',
        caption: '递归建树要修改调用者的根指针本身，C 语言必须传二级指针 `BiTree *bt`！',
        pieces: [
          { code: '// 1. 先序遍历（中序/后序仅调整 Visit 位置）\nvoid PreOrder(BiTree root) {\n    if (root != NULL) {\n        Visit(root->data);          // 第1次经过：先序\n        PreOrder(' },
          { blank: { id: 'tr1', label: '① 递归左子树', answer: 'root->LChild', explain: '先一路向左压栈深入' } },
          { code: ');\n        PreOrder(' },
          { blank: { id: 'tr2', label: '② 递归右子树', answer: 'root->RChild', explain: '左子树全部退栈后再进右子树' } },
          { code: ');\n    }\n}\n\n// 2. 扩展先序序列建树（`.` 表示空子树）\nvoid CreateBiTree(BiTree *bt) {\n    char ch = getchar();\n    if (ch == \'.\') ' },
          { blank: { id: 'tr3', label: '③ 空子树赋值', answer: '*bt = NULL', explain: '切忌写成 bt = NULL，必须解引用修改外部指针！' } },
          { code: ';\n    else {\n        *bt = (BiTree)malloc(sizeof(BiTNode));\n        (*bt)->data = ch;\n        CreateBiTree(' },
          { blank: { id: 'tr4', label: '④ 传左孩子指针地址', answer: '&((*bt)->LChild)', explain: '取左孩子指针域的地址传入下一层递归' } },
          { code: ');\n        CreateBiTree(&((*bt)->RChild));\n    }\n}' },
        ],
      },
      {
        id: 'cb-bt-nonrec-width',
        title: '高频指针挖空 2 · 非递归中序/后序遍历（工作栈）& A卷592 最大宽度 `calculatewide`',
        caption: '非递归后序的最大坑：必须用指针 `q` 记录刚访问过的结点，防止右子树被反复压栈死循环！',
        pieces: [
          { code: '// 1. 非递归后序遍历（用 q 记录刚访问的结点）\nwhile (p != NULL || !IsEmpty(&S)) {\n    while (p != NULL) { Push(&S, p); p = p->LChild; }\n    GetTop(&S, &p);\n    if (p->RChild == NULL || ' },
          { blank: { id: 'nr1', label: '① 右子树已访问判别', answer: 'p->RChild == q', explain: '右孩子为空或刚访问过，才允许弹出并访问当前根 p' } },
          { code: ') {\n        Pop(&S, &p); Visit(p->data);\n        ' },
          { blank: { id: 'nr2', label: '② 更新刚访问标记', answer: 'q = p; p = NULL', explain: '记下刚访问的 p，并置 p=NULL 防止下轮再向左压栈！' } },
          { code: ';\n    } else p = p->RChild;\n}\n\n// 2. A卷592 填24-25：递归求二叉树最大宽度\nvoid calculatewide(BiTree bt, int w) {\n    if (bt != NULL) {\n        wide[w]++;\n        calculatewide(bt->LChild, w + 1);\n        calculatewide(' },
          { blank: { id: 'nr3', label: '③ 右子树与层号+1', answer: 'bt->RChild, w + 1', explain: '进入下一层时层号 w 必加 1' } },
          { code: ');\n    }\n}' },
        ],
      },
    ],
    pitfalls: [
      '非递归先序/中序/后序中，后序遍历最难：必须加 `q` 记录最近访问结点，区分是从左子树还是右子树退回根结点！',
      '递归求高度 `PostTreeDepth` 本质是后序分治：空树返 `0`，非空返 `max(hl, hr) + 1`；层序遍历借助**队列**，每层出队同时把左右非空孩子入队。',
    ],
    textbookCorpusIds: ['tb-06235', 'tb-06476', 'tb-06352', 'tb-06531', 'tb-06767', 'tb-06804', 'tb-06840', 'tb-06925', 'tb-07425'],
    pptRef: { docFile: 'ch06-tree.ppt', slideNum: 89, label: 'Ch6 2026版 PPT 树与森林转换遍历' },
    relatedProblemIds: ['exam592-fill-btwidth', 'exam654-comp-5'],
    drillRule: {
      label: '树遍历、转换与代码挖空专练',
      chapters: ['ch6'],
      pattern: '先序|中序|后序|先根|后根|森林|孩子兄弟|非递归|层次遍历|最大宽度|扩展',
      maxCount: 30,
    },
  },
  {
    id: 'topic-threaded-bt',
    num: 11,
    group: 'tree',
    groupLabel: '树与二叉树核心',
    examWeight: '双向必考（线索化 + 还原二叉树）',
    title: '线索二叉树双向专题（给二叉树线索化 + 给线索还原二叉树）',
    shortTitle: '线索二叉树（正向+还原）',
    subtitle: '严格统一 `0=亲孩子 / 1=线索`，完整演练「正向：给二叉树手工线索化」与「逆向：给线索表/线索图还原原二叉树」两类核心题型',
    keyTakeaways: [
      {
        label: '一、全站与教材绝对统一的 `0 / 1` 标志位规范（教材 P174）',
        body: '每个线索结点共 5 个域：`[ Ltag | LChild | data | RChild | Rtag ]`。\n- **`Ltag = 0`**：`LChild` 指向**左孩子**（实边）；**`Ltag = 1`**：`LChild` 指向**前驱线索**（虚线）。\n- **`Rtag = 0`**：`RChild` 指向**右孩子**（实边）；**`Rtag = 1`**：`RChild` 指向**后继线索**（虚线）。\n- **一句话铁律：`0` 代表亲孩子（原树真边），`1` 代表线索（利用空链域连出的前驱/后继）！**',
      },
      {
        label: '二、正向题型：给一棵二叉树手工进行中序 / 先序 / 后序线索化',
        body: '四步表格 + 几何画图法：\n1. 按题目要求的遍历次序（最常考**中序**）写出完整顶点序列；\n2. 凡原树有左/右孩子者，标 `tag = 0` 并用**实线**保留原边；\n3. 凡原树左/右孩子为空者，标 `tag = 1`：空 `LChild` 用**虚线**指向序列中紧挨它的前驱，空 `RChild` 用**虚线**指向紧挨它的后继；\n4. **空指针数自检**：$n$ 结点中序线索树（不带头结点）中，中序首结点前驱为空、末结点后继为空，剩余空链域恒为 **2 个**（共连出 $n - 1$ 条有效虚线线索）。\n```text\n示例二叉树（中序序列 D B E A C）：             中序线索化后实虚线对照：\n        A                                      D: Ltag=1(^)     Rtag=1(->B)\n       / \\       (实线 tag=0，虚线 tag=1)      B: Ltag=0(->D)   Rtag=0(->E)\n      B   C      ======================>       E: Ltag=1(->B)   Rtag=1(->A)\n     / \\                                       A: Ltag=0(->B)   Rtag=0(->C)\n    D   E                                      C: Ltag=1(->A)   Rtag=1(^)\n```',
      },
      {
        label: '三、逆向题型：给线索二叉树（静态表或实虚线图）还原原二叉树！',
        body: '遇到「给出带 `Ltag/Rtag` 的静态存储表或含实虚线的线索图，要求还原原二叉树并写出先/中/后序序列」时，严格按四步走：\n1. **留 `0` 删 `1` 提骨架**：扫描全表，**只提取 `Ltag == 0` 的左孩子边与 `Rtag == 0` 的右孩子边**，所有 `tag == 1` 的线索指针一律先遮掉；\n2. **入度为 0 定树根**：在提取出的所有亲孩子有向边中，**从未作为任何结点的左/右孩子出现**的唯一结点即为原树根；\n3. **由根向下画几何树**：从根结点顺着每条 `tag == 0` 实边逐层画出左右子树，原二叉树骨架唯一确定；\n4. **回代线索复核（100% 验错！）**：对着画好的原树写出中序（或先/后序）序列，逐个核对原表中每一个 `tag == 1` 的指针是否恰好指向该遍历序里的直接前驱/后继！',
      },
      {
        label: '四、中序线索树找前驱 `InPre(p)` 与找后继 `InNext(p)` 速记',
        body: '- **找前驱**：若 `p->Ltag == 1` 直接返回 `p->LChild`；若 `p->Ltag == 0`，进入左孩子后一路沿 **`Rtag == 0`** 走到**最右下端**！\n- **找后继**：若 `p->Rtag == 1` 直接返回 `p->RChild`；若 `p->Rtag == 0`，进入右孩子后一路沿 **`Ltag == 0`** 走到**最左下端**！\n- **拓展陷阱**：后序线索树找后继仍可能需要栈或双亲指针（当 `Rtag == 0` 且处于左子树时无法直接回双亲）！',
      },
    ],
    tables: [
      {
        title: '统一 `0/1` 标志位与三类线索树找前驱/后继难度对照',
        headers: ['线索类型', 'Ltag=0 / Rtag=0', 'Ltag=1 / Rtag=1', '找前驱', '找后继'],
        rows: [
          ['**中序线索树（最常考）**', '左孩子 / 右孩子', '中序前驱 / 中序后继', '直接或左最右下（不用栈 ✅）', '直接或右最左下（不用栈 ✅）'],
          ['先序线索树', '左孩子 / 右孩子', '先序前驱 / 先序后继', '需知双亲（困难）', '`Ltag==0` 为左孩否则 `RChild`（简单 ✅）'],
          ['后序线索树', '左孩子 / 右孩子', '后序前驱 / 后序后继', '`Rtag==0` 为右孩否则 `LChild`（简单 ✅）', '需知双亲/栈（**作业二选53高频坑！**）'],
        ],
      },
    ],
    codeBlanks: [
      {
        id: 'cb-inthread',
        title: '高频指针挖空 · 中序线索化 `Inthread(BiTree root)` & 找中序后继 `InNext(p)`',
        caption: '盯住全局前驱指针 `pre` 的 3 处操作，以及 `InNext` 里千万别把 `Ltag == 0` 误写成 `LChild != NULL`！',
        pieces: [
          { code: '// 全局前驱指针初值：BiTree pre = NULL;\nvoid Inthread(BiTree root) {\n    if (root != NULL) {\n        Inthread(root->LChild);\n        if (root->LChild == NULL) { // 置前驱线索\n            root->Ltag = 1;\n            root->LChild = ' },
          { blank: { id: 'th1', label: '① 当前结点前驱', answer: 'pre', explain: '空左链域指向中序刚访问过的前驱结点 pre' } },
          { code: ';\n        }\n        if (pre != NULL && ' },
          { blank: { id: 'th2', label: '② 前驱右链空判定', answer: 'pre->RChild == NULL', explain: '前驱右指针为空时，才将当前 root 设为 pre 的后继线索' } },
          { code: ') {\n            pre->Rtag = 1;\n            pre->RChild = ' },
          { blank: { id: 'th3', label: '③ 前驱后继指向', answer: 'root', explain: '当前结点 root 正是 pre 的中序直接后继' } },
          { code: ';\n        }\n        ' },
          { blank: { id: 'th4', label: '④ 推进 pre 指针', answer: 'pre = root', explain: '千万别漏！处理完当前结点后更新 pre 供下一结点使用' } },
          { code: ';\n        Inthread(root->RChild);\n    }\n}\n\n// 中序线索树找结点 p 的后继\nBiTree InNext(BiTree p) {\n    if (p->Rtag == 1) return p->RChild;\n    BiTree q = p->RChild;\n    while ( ' },
          { blank: { id: 'th5', label: '⑤ 沿真左孩子下探', answer: 'q->Ltag == 0', explain: '绝对不能写 q->LChild != NULL！因为线索化后 LChild 可能是前驱线索！' } },
          { code: ' ) q = q->LChild;\n    return q;\n}' },
        ],
      },
    ],
    pitfalls: [
      '头号指针陷阱：在已线索化的树里判断有无左孩子，**只能用 `q->Ltag == 0`**，绝不能用 `q->LChild != NULL`（否则顺着前驱线索直接死循环！）。',
      '整个 `Inthread(root)` 递归结束后，中序遍历的最后一个结点 `pre` 若无右孩子，别忘在主调函数末尾补设 `pre->Rtag = 1; pre->RChild = NULL;`！',
    ],
    textbookCorpusIds: ['tb-06564', 'tb-06596', 'tb-06633', 'tb-06212'],
    pptRef: { docFile: 'ch06-tree.ppt', slideNum: 77, label: 'Ch6 2026版 PPT 线索二叉树' },
    relatedProblemIds: [],
    drillRule: {
      label: '线索二叉树（0/1标志位）专练',
      chapters: ['ch6'],
      pattern: '线索|Ltag|Rtag|前驱.*线索|后继.*线索',
      maxCount: 25,
    },
  },
  {
    id: 'topic-huffman',
    num: 7,
    group: 'tree',
    groupLabel: '树与图重镇（65%）· 树专题 4',
    examWeight: 'A卷654 综6 + A卷592 设1 必考',
    title: '哈夫曼树与哈夫曼编码独立专题（规范建树 + 静态三叉链挖空）',
    shortTitle: '哈夫曼树与编码',
    subtitle: '整合 PPT P124–P132 规范哈夫曼树铁律、放回重排两大拐点、10 秒四检法及静态三叉链表 `HT[1..2n-1]` 建树代码',
    keyTakeaways: [
      {
        label: 'PPT P127「规范哈夫曼树」唯一形态铁律',
        body: '- **权值不同**：**左小右大**（权值小的作左子树，大的作右子树）；\n- **权值相等**：**浅左深右**（深度小的放左，深度大的放右；同深度按原序左前右后）；\n- **防错两招**：① 小数频率**统一乘 100 化整**建树（算 WPL 再除 100）；② **每次合并放回森林必重新排序**（切忌顺着旧树斜挂到底！）。',
      },
      {
        label: '10 秒考场四项自检 + 0/1 规定避坑',
        body: '1. **点数验算**：无度 1 结点（正则二叉树），总结点 $m = 2n - 1$；\n2. **编码约定避坑**：教材例题习惯「左 1 右 0」，但 **Ch6 PPT P126 与广工 A卷654 标答统一用「左 0 右 1」**！大题第一行务必写明约定，并从**根向叶子**顺读；\n3. **树高秒算**：$h = \\max(l_i) + 1$（最长码长 $+1$）；\n4. **WPL 双法互验**：$\\mathrm{WPL} = \\sum w_i l_i$（叶子加权）$=$ 所有非叶分支结点权值之和！',
      },
      {
        label: 'PPT P116–P118 信息论补充（最小码长方差 $\\sigma^2$）',
        body: '当出现同概率符号时，将合并后的新符号排在**同概率最靠前位置**可得到码长方差 $\\sigma^2 = \\sum P(s_i)(l_i-\\bar{L})^2$ 更小的编码方案，工程实现更均衡。',
      },
    ],
    codeBlanks: [
      {
        id: 'cb-huffman-static',
        title: '高频代码挖空 · 静态三叉链表 `HT[1..2n-1]` 构造哈夫曼树（Ch6 PPT P129–130 & 教材 P191）',
        caption: '记住 `1..n` 存叶子、`n+1..2n-1` 存非叶分支结点，每次只在 `parent == 0` 的未合并结点中选最小两个！',
        pieces: [
          { code: 'typedef struct { int weight, parent, lchild, rchild; } HTNode;\nvoid Create_Huffman(HTNode HT[], int w[], int n) {\n    int m = ' },
          { blank: { id: 'hf1', label: '① 总结点数', answer: '2 * n - 1', explain: 'n 个叶子合并 n-1 次，总计 2n-1 个结点' } },
          { code: ';\n    for (int i = 1; i <= n; i++) HT[i] = { w[i], 0, 0, 0 };\n    for (int i = n + 1; i <= m; i++) HT[i] = { 0, 0, 0, 0 };\n    for (int i = n + 1; i <= m; i++) {\n        int s1, s2;\n        // 在 HT[1..i-1] 中挑选 ' },
          { blank: { id: 'hf2', label: '② 候选结点条件', answer: 'HT[j].parent == 0', explain: '只有尚无双亲（未被合并）的树根才留在当前森林 F 中' } },
          { code: ' 且权值最小的两棵树 s1, s2\n        Select(HT, i - 1, &s1, &s2);\n        HT[i].weight = HT[s1].weight + HT[s2].weight;\n        HT[i].lchild = s1;  HT[i].rchild = s2;\n        ' },
          { blank: { id: 'hf3', label: '③ 回填双亲域', answer: 'HT[s1].parent = i; HT[s2].parent = i', explain: '标记 s1、s2 已合并（等价于从森林 F 中删除两旧树）' } },
          { code: ';\n    }\n}' },
        ],
      },
    ],
    pitfalls: [
      'A卷654 综6 两大放回重排拐点：第 2 步合成 `(11)` 必须排到 `A(7), H(10)` 后面；第 4 步合成 `(28)` 必须排到 `B(19), G(21)` 后面！',
      '哈夫曼编码绝不能从叶子往根倒着写，若是沿 `parent` 逆推，必须把字符先倒存入临时缓冲区再正序拷贝输出！',
    ],
    textbookCorpusIds: ['tb-06943', 'tb-06984', 'tb-06989', 'tb-07000', 'tb-07019', 'tb-07097', 'tb-07098', 'tb-07100', 'tb-07104'],
    pptRef: { docFile: 'ch06-tree.ppt', slideNum: 126, label: 'Ch6 2026版 PPT S126 规范哈夫曼树' },
    relatedProblemIds: ['exam654-comp-6', 'exam592-design-1-huffman'],
    drillRule: {
      label: '哈夫曼树与前缀编码专练',
      chapters: ['ch6'],
      pattern: '哈夫曼|赫夫曼|Huffman|WPL|前缀码|前缀编码|带权路径',
      maxCount: 25,
    },
  },

  // ==================== GRAPH TOPICS ====================
  {
    id: 'topic-graph-storage-trav',
    num: 12,
    group: 'graph',
    groupLabel: '图论核心算法',
    examWeight: '2025 作业 Ch7 综2 必考大题',
    title: 'DFS 深度优先遍历、邻接矩阵画图与 DFS 生成树专题',
    shortTitle: 'DFS 深度优先遍历',
    subtitle: '专攻 2025 作业 Ch7 综2：由邻接矩阵画几何图、递归栈追踪表求 DFS 序列与深度优先生成树，对比四种图存储复杂度',
    keyTakeaways: [
      {
        label: 'DFS 与 BFS 时间复杂度只看存储结构、辅助空间均为 $O(n)$！',
        body: '- **邻接矩阵存储**：遍历需扫描每行 $n$ 个元素，DFS 与 BFS 时间复杂度均为 **$O(n^2)$**；\n- **邻接表存储**：每个顶点访问 1 次、每条边扫描 1 次（无向 2 次），DFS 与 BFS 时间复杂度均为 **$O(n + e)$**；\n- **辅助空间复杂度**：二者均需标志数组 `visited[n]`（$O(n)$）+ DFS 递归系统栈（最坏 $O(n)$）/ BFS 辅助队列（最坏 $O(n)$），故**辅助空间均为 $O(n)$**（注意区别于图本身存储空间 $O(n^2)$ 或 $O(n+e)$！）。',
      },
      {
        label: '无向图连通分量与遍历序列唯一性',
        body: '- 非连通图外层 `for (v = 0; v < n; v++) if (!visited[v]) DFS(G, v);` 调用 DFS/BFS 的次数 $=$ **无向图连通分量个数**！\n- 邻接矩阵表示唯一 ⇒ 给定起点 DFS/BFS 序列唯一；**邻接表边表次序不唯一** ⇒ 同图同起点可有不同遍历序列！',
      },
    ],
    tables: [
      {
        title: '图的四种存储结构空间、判边、求度与遍历复杂度全景对比',
        headers: ['存储结构', '适用图类', '存储空间', '判边 $(u,v)$', '求顶点的度', 'DFS/BFS 时间', 'DFS/BFS 辅助空间'],
        rows: [
          ['**邻接矩阵**', '稠密图（无向对称）', '$O(n^2)$', '$O(1)$', '无向扫行 $O(n)$；有向「行出列入」', '**$O(n^2)$**', '$O(n)$'],
          ['**邻接表**', '稀疏图（表示不唯一）', '$O(n+e)$（无向 $2e$ 边结点）', '$O(d(u))$', '无向 $O(d)$；有向出度 $O(d)$、入度 $O(n+e)$', '**$O(n+e)$**', '$O(n)$'],
          ['**十字链表**', '**专用于有向图**', '$O(n+e)$（每弧仅 1 结点）', '$O(\\mathrm{OD}(u))$', '同时 $O(d)$ 求入度与出度', '$O(n+e)$', '$O(n)$'],
          ['**邻接多重表**', '**专用于无向图**', '$O(n+e)$（每边仅 1 结点）', '$O(d(u))$', '$O(d)$，删边只需改 1 个结点', '$O(n+e)$', '$O(n)$'],
        ],
      },
    ],
    codeBlanks: [
      {
        id: 'cb-dfs-bfs',
        title: '高频指针挖空 · 邻接表 DFS 递归遍历 & BFS 队列遍历（防重复入队！）',
        caption: '记住：BFS 必须在**入队前**立即置 `visited[w] = 1`；外层 `for` 循环保证非连通图全覆盖！',
        pieces: [
          { code: '// 1. 邻接表 DFS（时间 O(n+e)，辅助空间 O(n)）\nvoid DFS(ALGraph *G, int v) {\n    Visit(v);  visited[v] = 1;\n    for (ArcNode *p = G->vertices[v].firstarc; p != NULL; p = ' },
          { blank: { id: 'gr1', label: '① 推进下一邻接边', answer: 'p->nextarc', explain: '顺着顶点 v 的边表指针链扫描所有邻接点' } },
          { code: ') {\n        int w = p->adjvex;\n        if ( ' },
          { blank: { id: 'gr2', label: '② 未访问判别防死循环', answer: '!visited[w]', explain: '图可能含环，必须检查 visited[w]==0 再递归' } },
          { code: ' ) DFS(G, w);\n    }\n}\n\n// 2. 邻接表 BFS（时间 O(n+e)，辅助空间 O(n)）\nvoid BFS(ALGraph *G, int v0) {\n    Visit(v0); visited[v0] = 1; EnQueue(&Q, v0);\n    while (!IsEmpty(&Q)) {\n        int v = DeQueue(&Q);\n        for (ArcNode *p = G->vertices[v].firstarc; p; p = p->nextarc) {\n            int w = p->adjvex;\n            if (!visited[w]) {\n                Visit(w);\n                ' },
          { blank: { id: 'gr3', label: '③ 入队前立即标记！', answer: 'visited[w] = 1', explain: '若拖到出队再置 1，同一邻接点会被多个顶点重复压入队列！' } },
          { code: ';\n                EnQueue(&Q, w);\n            }\n        }\n    }\n}' },
        ],
      },
    ],
    pitfalls: [
      '「辅助空间」与「存储空间」绝不可混淆：邻接矩阵存图占 $O(n^2)$，但 DFS/BFS 算法本身**额外辅助空间**依然只是 `visited[n]` + 栈/队列 $= O(n)$！',
      '有向图邻接矩阵口诀：**行出列入**（第 $i$ 行非 0/非 $\\infty$ 元素个数 $=$ 出度，第 $i$ 列 $=$ 入度）。',
    ],
    textbookCorpusIds: ['tb-10105', 'tb-10107', 'tb-10141', 'tb-10182', 'tb-10199', 'tb-10270', 'tb-10313', 'tb-10461', 'tb-10487', 'tb-10518'],
    pptRef: { docFile: 'ch07-graph.ppt', slideNum: 61, label: 'Ch7 2026版 PPT 图的遍历 DFS/BFS' },
    relatedProblemIds: ['exam592-calc-2-maze'],
    drillRule: {
      label: '图存储与 DFS/BFS 复杂度专练',
      chapters: ['ch7'],
      pattern: '邻接矩阵|邻接表|逆邻接表|十字链表|邻接多重表|DFS|BFS|深度优先|广度优先|连通分量|时间复杂度',
      maxCount: 30,
    },
  },
  {
    id: 'topic-mst-prim-kruskal',
    num: 16,
    group: 'graph',
    groupLabel: '图论核心算法',
    examWeight: '2025 作业 Ch7 综1/综5/综6 三连必考',
    title: 'Prim 最小生成树独立专题（邻接矩阵 / 加点法 + closedge 演化表）',
    shortTitle: 'Prim 最小生成树',
    subtitle: '专攻 2025 作业 Ch7 综1/综5/综6：由带权邻接矩阵或几何网执行 Prim 加点法，表格追踪 `closedge` 每轮松弛与 $O(n^2)$ 稠密图优势',
    keyTakeaways: [
      {
        label: 'Prim 算法（加点法 · 适合稠密图 · $O(n^2)$）',
        body: '- **核心思想**：维护已选顶点集 $U$（初始仅含起点 $u_0$），辅助数组 `closedge[v]` 记录每个未选点 $v\\in V-U$ 到 $U$ 的最短边权 `lowcost` 及在 $U$ 中的端点 `adjvex`。\n- **每轮三步**（共 $n-1$ 轮）：① 扫 `closedge[]` 挑出 `lowcost > 0` 的最小顶点 $k$；② 将 $k$ 并入 $U$（置 `closedge[k].lowcost = 0`）；③ 用新加入的 $k$ 检查能否缩短其他未选点 $j$ 到 $U$ 的距离 `G.arcs[k][j] < closedge[j].lowcost`。\n- **复杂度**：两重循环时间 **$O(n^2)$**（与边数 $e$ 无关，稠密图首选！），辅助空间 **$O(n)$**。',
      },
      {
        label: 'Kruskal 算法（加边法 · 适合稀疏图 · $O(e\\log_2 e)$）',
        body: '- **核心思想**：初始 $n$ 个顶点各自成一连通分量，将全部 $e$ 条边按权值**从小到大排序**，依次考察每条边 $(u,v)$：\n  - 若 `Find(u) != Find(v)`（不在同一连通分量，**不构成环**）→ 选入 MST 并执行 `Union(u, v)`；\n  - 若已同属一集合（会构成环）→ 舍弃；集满 **$n-1$ 条边**即结束！\n- **复杂度**：排序/堆取边 + 并查集判环，总时间 **$O(e\\log_2 e)$**（稀疏图首选！）。',
      },
      {
        label: 'Prim vs Kruskal 选边差异 + 2026 新版第 7 章课件新增两道必做题',
        body: '- Prim 生长过程中始终保持**单棵连通树**，每步只能挑跨越 $(U, V-U)$ 的边；Kruskal 中间过程可以是**多棵互不相连的树（森林）**，直接挑选全局最轻安全边！\n- **2026 新版 Ch7 S117 Prim 矩阵大题**：给定 $5 \\times 5$ 对称邻接矩阵（$8$ 条边），从 $v_1$ 出发依次选入 $(v_1,v_2)=1 \\to (v_1,v_4)=6 \\to (v_4,v_5)=4 \\to (v_5,v_3)=2$，总权值 $= 13$。\n- **2026 新版 Ch7 S122 Kruskal + 并查集例题**：$7$ 顶点 $9$ 边网，并查集判环舍弃 $(3,6):18$ 与 $(4,6):24$，选出 $6$ 条边总权值 $= 99$（两题均已收入「在线刷题」第 29 卷！）。',
      },
    ],
    tables: [
      {
        title: 'Prim 算法 vs Kruskal 算法全景对照表',
        headers: ['维度', 'Prim（普里姆 · 加点法）', 'Kruskal（克鲁斯卡尔 · 加边法）'],
        rows: [
          ['生长形态', '始终是一棵连通子树逐步吸纳新顶点', '多棵子树（森林）逐步合并为单棵树'],
          ['核心辅助结构', '`closedge[n]`（`adjvex, lowcost`）', '边表排序 / 小根堆 + **并查集**（`parent[]` 判环）'],
          ['时间复杂度', '**$O(n^2)$**（与边数 $e$ 无关）', '**$O(e\\log_2 e)$**（与顶点数关系弱）'],
          ['辅助空间', '$O(n)$', '$O(n + e)$'],
          ['最佳适用图', '**稠密图**（边极多）', '**稀疏图**（边较少）'],
          ['MST 唯一性', '若各边权值**互不相同**，MST 唯一；存在等权边时可能不唯一，但最小总权值和恒唯一！', '同左'],
        ],
      },
    ],
    codeBlanks: [
      {
        id: 'cb-prim',
        title: '高频代码挖空 · Prim 算法 `closedge[]` 选点与更新（教材 P233）',
        caption: '记住 `closedge[k].lowcost = 0` 即代表顶点 `k` 已正式并入生成树顶点集 $U$！',
        pieces: [
          { code: 'struct { int adjvex; int lowcost; } closedge[MAXVEX];\n// 初始化后执行 n-1 轮：\nfor (int i = 1; i < G.vexnum; i++) {\n    int k = MinEdge(closedge, G.vexnum); // 找 lowcost > 0 的最小边端点\n    printf("(%d, %d)\\n", closedge[k].adjvex, k);\n    ' },
          { blank: { id: 'pr1', label: '① 标记 k 并入 U', answer: 'closedge[k].lowcost = 0', explain: 'lowcost 置 0 标志顶点 k 已归入 U，后续不再被选' } },
          { code: ';\n    for (int j = 0; j < G.vexnum; j++) {\n        if ( ' },
          { blank: { id: 'pr2', label: '② 跨割更轻边松弛判定', answer: 'G.arcs[k][j] < closedge[j].lowcost', explain: '新点 k 到未选点 j 的边比原来到 U 的最短边更轻（且因 lowcost[已选]=0 不会误更新 U 内点）' } },
          { code: ' ) {\n            closedge[j].lowcost = G.arcs[k][j];\n            closedge[j].adjvex = ' },
          { blank: { id: 'pr3', label: '③ 更新最近端点', answer: 'k', explain: '记录 j 当前到 U 的最轻边由新加入的顶点 k 引出' } },
          { code: ';\n        }\n    }\n}' },
        ],
      },
    ],
    pitfalls: [
      '极易混：`Prim` 更新的是「未选点 $j$ 到**已选集合 $U$** 的单条边权 `G.arcs[k][j]`」；而 `Dijkstra` 更新的是「从**源点 $v_0$ 累加**到 $j$ 的路径总长 `dist[k] + G.arcs[k][j]`」！两者代码结构几乎一模一样，唯独差这一个 `dist[k] +`！',
      '画完 MST 务必数边数：含 $n$ 个顶点的图，最小生成树必恰有 **$n - 1$ 条边**且无环！',
    ],
    textbookCorpusIds: ['tb-10549', 'tb-10560', 'tb-10611', 'tb-10616', 'tb-10618', 'tb-07212'],
    pptRef: { docFile: 'ch07-graph.ppt', slideNum: 117, label: 'Ch7 2026版 PPT S117 Prim大题 / S122 并查集' },
    relatedProblemIds: ['exam592-fill-stack-mst'],
    drillRule: {
      label: 'Prim 与 Kruskal 最小生成树专练',
      chapters: ['ch7'],
      pattern: 'Prim|普里姆|Kruskal|克鲁斯卡尔|最小生成树|MST|closedge|并查集',
      maxCount: 25,
    },
  },
  {
    id: 'topic-sp-dijkstra-floyd',
    num: 17,
    group: 'graph',
    groupLabel: '图论核心算法',
    examWeight: '2025 作业 Ch7 综4/综12 压轴必考',
    title: 'Dijkstra 单源最短路径专题（S/dist/path 迭代表与路径树）',
    shortTitle: 'Dijkstra 最短路径',
    subtitle: '专攻 2025 作业 Ch7 综4 & 综12：逐轮填表追踪 `S / dist[] / path[]` 松弛拐点，对比 Prim 差异及 Floyd 全源算法',
    keyTakeaways: [
      {
        label: 'Dijkstra 算法（单源最短路 · 非负权 · $O(n^2)$）',
        body: '- **三件套辅助数组**（辅助空间 $O(n)$）：\n  1. `S[n]`：标记顶点是否已求出最终最短路（初值仅 `S[v0]=1`）；\n  2. `dist[n]`：当前从 $v_0$ 到 $v_i$ 的最短路长（有弧为权值，无弧为 $\\infty$，`dist[v0]=0`）；\n  3. `path[n]`：最短路上 $v_i$ 的前驱顶点（用于逆向回溯打印完整路径！）。\n- **核心贪心松弛**：每轮从 $V-S$ 选最小 `dist[k]` 纳入 $S$，借 $k$ 中转检查所有未确定邻点 `j`：若 **`dist[k] + w(k,j) < dist[j]`** 则更新 `dist[j]` 并置 `path[j] = k`。\n- **致命前提**：要求全图**边权非负**！一旦出现负权边，已纳入 $S$ 的顶点后续可能被绕路缩短，算法失效！',
      },
      {
        label: '广工 A卷592 设2「入口 → 必经 A 点 → 出口」满分套路',
        body: '公园 24 景点、正权连通无向网：用 `24×24` 对称邻接矩阵存储，将路径拆为两段单源最短路：`Dijkstra(入口→A) + Dijkstra(A→出口)`（无向图对称，甚至只需以 `A` 为源跑**一次** Dijkstra 同时得 `A→入口` 与 `A→出口` 再反转拼接！）。',
      },
      {
        label: 'Floyd 算法（每对顶点全源最短路 · $O(n^3)$）',
        body: '允许负权边（但不能有负权回路），维护二维距离矩阵 `D[n][n]` 与中转矩阵 `Path[n][n]`，辅助空间 $O(n^2)$；三重循环**必须把中转顶点 `k` 放在最外层**！',
      },
    ],
    tables: [
      {
        title: '三类最短路径算法选型对照（BFS / Dijkstra / Floyd）',
        headers: ['算法', '问题类型', '边权要求', '时间复杂度', '辅助空间'],
        rows: [
          ['**BFS（队列）**', '单源最短路径', '**无权图**（每边权均为 1）', '邻接表 $O(n+e)$ / 矩阵 $O(n^2)$', '$O(n)$'],
          ['**Dijkstra**', '单源最短路径', '**非负权图**（无负权边）', '邻接矩阵 **$O(n^2)$**', '$O(n)$'],
          ['**Floyd**', '任意两点间全源最短路径', '允许负权边（无负权回路）', '**$O(n^3)$**', '$O(n^2)$'],
        ],
      },
    ],
    codeBlanks: [
      {
        id: 'cb-dijkstra-floyd',
        title: '高频代码挖空 · Dijkstra 松弛核心（教材 P248）& Floyd 三重循环（教材 P251）',
        caption: '盯紧 Dijkstra 的 `dist[k] + G.arcs[k][j]`（与 Prim 对比！）以及 Floyd 的最外层循环变量 `k`！',
        pieces: [
          { code: '// 1. Dijkstra 核心循环（共 n-1 轮）\nfor (int step = 1; step < n; step++) {\n    int k = FindMinDist(dist, S, n); // 选 V-S 中最小 dist[k]\n    S[k] = 1;\n    for (int j = 0; j < n; j++) {\n        if (!S[j] && ' },
          { blank: { id: 'dj1', label: '① 中转松弛条件', answer: 'dist[k] + G.arcs[k][j] < dist[j]', explain: '经新并入点 k 中转的路径总长更短时触发松弛（切忌忘加 dist[k] 写成 Prim！）' } },
          { code: ') {\n            dist[j] = dist[k] + G.arcs[k][j];\n            ' },
          { blank: { id: 'dj2', label: '② 记录前驱回溯路径', answer: 'path[j] = k', explain: '记下 j 的最短路前驱是 k，结束后沿 path[] 逆推得完整路线' } },
          { code: ';\n        }\n    }\n}\n\n// 2. Floyd 全源最短路\nfor (int ' },
          { blank: { id: 'fl1', label: '③ 最外层中转点变量', answer: 'k = 0; k < n; k++', explain: '中转顶点 k 必须在最外层！表示依次允许前 k 个顶点作中转' } },
          { code: ')\n  for (int i = 0; i < n; i++)\n    for (int j = 0; j < n; j++)\n      if (D[i][k] + D[k][j] < D[i][j]) {\n          D[i][j] = ' },
          { blank: { id: 'fl2', label: '④ 更新最短距离', answer: 'D[i][k] + D[k][j]', explain: '动态规划状态转移：借 k 中转缩短 i 到 j 距离' } },
          { code: ';\n          Path[i][j] = Path[i][k];\n      }' },
        ],
      },
    ],
    pitfalls: [
      '选择题必坑：问「以下哪项**不能**用 Dijkstra 求最短路」→ 只要图中有**负权边**立刻淘汰 Dijkstra！',
      '手算 Dijkstra 填表时，每轮划掉并入 $S$ 的最小列后，只看该点**发出的有向弧**去松弛其余未划掉的列，按最短路长度递增顺序产生！',
    ],
    textbookCorpusIds: ['tb-11022', 'tb-11029', 'tb-11033', 'tb-11034', 'tb-11091', 'tb-11432', 'tb-10105'],
    pptRef: { docFile: 'ch07-graph.ppt', slideNum: 138, label: 'Ch7 2026版 PPT 最短路径 Dijkstra/Floyd' },
    relatedProblemIds: ['exam592-design-2-park'],
    drillRule: {
      label: 'Dijkstra 与 Floyd 最短路径专练',
      chapters: ['ch7'],
      pattern: 'Dijkstra|迪杰斯特拉|Floyd|弗洛伊德|最短路径|单源最短',
      maxCount: 25,
    },
  },
  {
    id: 'topic-aov-aoe',
    num: 20,
    group: 'graph',
    groupLabel: '图论核心算法',
    examWeight: 'A卷592 计1 10 分压轴大题',
    title: 'AOE 网关键路径与关键活动独立专题（ve/vl/e/l 五步填表）',
    shortTitle: 'AOE 网关键路径',
    subtitle: '掌握单源单汇 AOE 网事件最早/最晚 `ve/vl` 与活动最早/最晚 `e/l/TF` 五步填表法，及活动延期对总工期影响计算',
    keyTakeaways: [
      {
        label: 'AOV 网（顶点表活动）与拓扑排序',
        body: '- **结构定义**：无权有向无环图（DAG），**顶点表示活动**，有向弧 $\\langle u,v\\rangle$ 表示 $u$ 必须先于 $v$ 完成（如课程先修关系）。\n- **三步求拓扑序列**：① 统计每个顶点入度 `indegree[]`，将所有入度为 0 的顶点入栈/队；② 弹出顶点 $v$ 输出（计数 `count++`），遍历其所有出边邻接点 $w$ 令 `indegree[w]--`，若归 0 则入栈；③ 栈空结束，若 **`count < n`** 说明图中**存在有向回路**！\n- **复杂度**：邻接表 $O(n+e)$、邻接矩阵 $O(n^2)$，辅助空间 $O(n)$；拓扑序列一般**不唯一**。',
      },
      {
        label: 'AOE 网（边表活动）关键路径与关键活动五步求取法',
        body: 'AOE 是单源点（唯一入度 0）单汇点（唯一出度 0）的带权 DAG：**顶点表示事件，有向边表示活动，边权表示持续时间**。\n1. **定拓扑序**：按依赖关系排定拓扑序列（顺便核查无环）；\n2. **正推事件最早 `ve`（取 $\\max$）**：源点 $ve(0)=0$，按拓扑序 $ve(j) = \\max\\{ve(i) + \\mathrm{dut}(\\langle i,j\\rangle)\\}$；\n3. **逆推事件最晚 `vl`（取 $\\min$）**：令汇点 $vl(n-1)=ve(n-1)$，按逆拓扑序 $vl(i) = \\min\\{vl(j) - \\mathrm{dut}(\\langle i,j\\rangle)\\}$；\n4. **算活动四量**：对每条弧 $a_k = \\langle i,j\\rangle$，最早开始 **$e(k) = ve(i)$**（$ES$），最晚开始 **$l(k) = vl(j) - \\mathrm{dut}(\\langle i,j\\rangle)$**（$LS$）；\n5. **定关键活动与关键路径**：计算松弛时间（总时差）**$\\mathrm{TF}(k) = l(k) - e(k)$**；凡 **$\\mathrm{TF} = 0$（即 $e(k) = l(k)$）的活动为关键活动**，由关键活动贯通源点到汇点的**最长路径**即为**关键路径**！',
      },
      {
        label: '延期影响与加速工期两大压轴追问（A卷592 计算1）',
        body: '- **某活动延期 $\\Delta t$ 天**：若 $\\Delta t \\le \\mathrm{TF}$（未超总时差），总工期不变；若 $\\Delta t > \\mathrm{TF}$，总工期延长 **$\\Delta t - \\mathrm{TF}$ 天**，且该活动跃升为新的关键活动！\n- **想缩短总工期**：若存在多条并行关键路径，必须同时加快**所有关键路径上的公共关键活动**（或每条关键路径各加速一条活动），只加速单条支路无效！',
      },
    ],
    tables: [
      {
        title: 'AOV 网 vs AOE 网核心辨析表',
        headers: ['对比项', 'AOV 网（Activity On Vertex）', 'AOE 网（Activity On Edge）'],
        rows: [
          ['顶点含义', '**活动**（如一门课/一道工序）', '**事件**（某些活动完成、另些活动开始的瞬间）'],
          ['有向边含义', '活动间先后优先关系（无权）', '**活动**，边权 = 活动持续时间（带权）'],
          ['核心求解问题', '拓扑排序（判断工程能否顺利排期、有无环）', '求**关键路径**（源到汇最长路径）与**关键活动**（$l-e=0$）'],
          ['是否允许回路', '❌ 必须有向无环（DAG）', '❌ 必须有向无环（单源单汇 DAG）'],
        ],
      },
    ],
    codeBlanks: [
      {
        id: 'cb-aov-topo',
        title: '高频代码挖空 · AOV 拓扑排序与有环检测（教材 P239）',
        caption: '盯紧入度减 1 后归零入栈，以及最终 `count < n` 判环铁律！',
        pieces: [
          { code: 'int TopoSort(ALGraph *G) {\n    int indegree[MAXVEX] = {0}, count = 0;\n    FindInDegree(G, indegree);\n    for (int i = 0; i < G->vexnum; i++)\n        if ( ' },
          { blank: { id: 'tp1', label: '① 初始入栈条件', answer: 'indegree[i] == 0', explain: '所有无前驱（入度为 0）的顶点率先入栈' } },
          { code: ' ) Push(&S, i);\n    while (!IsEmpty(&S)) {\n        int v = Pop(&S);  printf("%d ", v);  count++;\n        for (ArcNode *p = G->vertices[v].firstarc; p; p = p->nextarc) {\n            int w = p->adjvex;\n            if ( ' },
          { blank: { id: 'tp2', label: '② 删边减入度并判0', answer: '--indegree[w] == 0', explain: '输出 v 等价于删去 v 的所有出边，邻接点入度减 1 后归零即刻入栈' } },
          { code: ' ) Push(&S, w);\n        }\n    }\n    return ' },
          { blank: { id: 'tp3', label: '③ 无环成功判定', answer: 'count == G->vexnum', explain: '若 count < vexnum 则说明剩余顶点入度均 >0，图中必存在有向回路！' } },
          { code: ';\n}' },
        ],
      },
    ],
    pitfalls: [
      '关键路径是源点到汇点的**最长路径**（不是最短路径！），它决定整个工程能完成的**最短总工期**——这两个「最」字最容易在选择题里绕晕！',
      '算活动最晚开始时间 $l(k)$ 时，务必用**箭头终点**的 $vl(j)$ 减去持续时间 $w_{ij}$，切忌错用箭尾 $vl(i)$！',
    ],
    textbookCorpusIds: ['tb-10696', 'tb-10731', 'tb-10738', 'tb-10807', 'tb-10823', 'tb-10828', 'tb-10834', 'tb-10835', 'tb-10836', 'tb-10995'],
    pptRef: { docFile: 'ch07-graph.ppt', slideNum: 148, label: 'Ch7 2026版 PPT AOV 拓扑与 AOE 关键路径' },
    relatedProblemIds: ['exam592-calc-1-aoe'],
    drillRule: {
      label: 'AOE 网关键路径与关键活动专练',
      chapters: ['ch7'],
      pattern: 'AOE|关键路径|关键活动|松弛|ve\\(|vl\\(|总时差',
      maxCount: 25,
    },
  },
];

// Assemble all 22 classified special topics in clean display order across 5 categories
const ORDERED_TOPIC_IDS = [
  // Category 1: Tree & Binary Tree (5)
  'topic-bt-props-unique',
  'topic-tree-edge-forest',
  'topic-tree-traversal-code',
  'topic-threaded-bt',
  'topic-huffman',
  // Category 2: Graph Core Algorithms (9)
  'topic-graph-storage-trav',
  'topic-graph-bfs',
  'topic-union-find',
  'topic-kruskal',
  'topic-mst-prim-kruskal',
  'topic-sp-dijkstra-floyd',
  'topic-aov-net',
  'topic-toposort',
  'topic-aov-aoe',
  // Category 3: Matrix, Triple Table, Orthogonal List & GList (3)
  'topic-triple-table',
  'topic-orthogonal-list',
  'topic-matrix-union',
  // Category 4: Linear, Stack, Queue & String (4)
  'topic-complexity-linear',
  'topic-stack-pop-capacity',
  'topic-cqueue-overflow',
  'topic-kmp-bf',
  // Category 5: Search & Hashing (1)
  'topic-search-hash',
];

const ALL_RAW_TOPICS = [...BASE_SPECIAL_TOPICS, ...EXTRA_SPECIAL_TOPICS];
const RAW_BY_ID = new Map(ALL_RAW_TOPICS.map((t) => [t.id, t]));

export const SPECIAL_TOPICS: SpecialTopic[] = ORDERED_TOPIC_IDS
  .map((id) => RAW_BY_ID.get(id))
  .filter((t): t is SpecialTopic => Boolean(t))
  .map((t, idx) => ({ ...t, num: idx + 1 }));
