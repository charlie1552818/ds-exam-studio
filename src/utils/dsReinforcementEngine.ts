import type { MockQuestion } from '../types';

export interface DsKnowledgeNode {
  id: string;
  chapterId: 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6' | 'ch7' | 'ch8';
  label: string;
  patterns: RegExp[];
  coreKeywords: string[];
  sectionHints: string[];
}

/**
 * ============================================================================
 * 数据结构精细知识点分类核心（全书第 1–9 章共 34 个核心考点节点）
 * 用于：
 *   1. 给每道题（题干 + 选项 + 关键词 + 解析 + 教材锚点 + PPT 溯源）打上精确知识点标签；
 *   2. 结合「精细知识点分类 + 教材逐字 corpusId/小节 + 同章 PPT 页码窗口 + 核心术语」
 *      定位全库所有同知识点关联题（客观题不设 3 题截断，全部纳入强化队列）；
 *   3. 错题触发时将 3 遍原题重刷与全部同考点关联题按防连续算法交错追加至答题卡末尾。
 * ============================================================================
 */
export const DS_KNOWLEDGE_TAXONOMY: readonly DsKnowledgeNode[] = [
  // ---------------- 第 1 章 绪论（2 类） ----------------
  {
    id: 'ch1-ds-concepts',
    chapterId: 'ch1',
    label: '数据结构三要素与算法特征',
    patterns: [
      /(逻辑结构|存储结构|物理结构|数据元素|数据项|数据对象|抽象数据类型|ADT\b|顺序存储.*链式存储|非线性结构|线性结构|集合结构|算法.*五个|算法.*特征|有穷性|确定性|可行性|健壮性|正确性|可读性|程序与算法|数据结构.*研究)/i,
    ],
    coreKeywords: ['逻辑结构', '存储结构', '数据元素', '数据项', '抽象数据类型', '有穷性', '确定性', '可行性'],
    sectionHints: ['1.1', '1.2', '1.3', '1.4', '1.6'],
  },
  {
    id: 'ch1-complexity',
    chapterId: 'ch1',
    label: '时间/空间复杂度与语句频度',
    patterns: [
      /(时间复杂度|空间复杂度|语句频度|执行次数|基本操作.*次数|渐近|大\s*O\s*记号|O\(\s*1\s*\)|O\(\s*n|O\(\s*\\?log|O\(\s*2\^|算法性能评价|最坏时间复杂度|原地工作|辅助空间)/i,
    ],
    coreKeywords: ['时间复杂度', '空间复杂度', '语句频度', '执行次数', '渐近', '辅助空间'],
    sectionHints: ['1.5'],
  },

  // ---------------- 第 2 章 线性表（3 类） ----------------
  {
    id: 'ch2-seqlist',
    chapterId: 'ch2',
    label: '顺序表存取与插入删除移动次数',
    patterns: [
      /(顺序表|线性表.*顺序存储|随机存取|平均.*移动|移动.*元素|顺序存储.*插入|顺序存储.*删除|表长.*顺序|第\s*i\s*个.*移动|顺序表.*链表.*比较)/i,
    ],
    coreKeywords: ['顺序表', '随机存取', '移动次数', '顺序存储'],
    sectionHints: ['2.1', '2.2', '2.5'],
  },
  {
    id: 'ch2-single-linked',
    chapterId: 'ch2',
    label: '单链表指针操作与头结点',
    patterns: [
      /(单链表|头结点|头指针|尾指针|首元结点|p->next|q->next|s->next|前驱结点|后继结点|尾插法|头插法|就地逆置|有序链表.*合并|一元多项式|链式存储.*插入|链式存储.*删除)/i,
    ],
    coreKeywords: ['单链表', '头结点', '头指针', '尾插法', '头插法', '前驱', '后继'],
    sectionHints: ['2.3', '2.4'],
  },
  {
    id: 'ch2-double-circ-linked',
    chapterId: 'ch2',
    label: '双链表、循环链表、静态链表与约瑟夫',
    patterns: [
      /(双向链表|双链表|循环链表|循环单链表|循环双链表|prior|静态链表|约瑟夫|Josephus|带尾指针.*循环)/i,
    ],
    coreKeywords: ['双向链表', '双链表', '循环链表', 'prior', '静态链表', '约瑟夫'],
    sectionHints: ['2.3'],
  },

  // ---------------- 第 3 章 栈与队列（4 类） ----------------
  {
    id: 'ch3-stack-seq-link',
    chapterId: 'ch3',
    label: '栈的LIFO、共享栈与出栈合法序列',
    patterns: [
      /(顺序栈|链栈|共享栈|两栈共享|栈顶|栈底|进栈|入栈|出栈|退栈|压栈|弹栈|后进先出|LIFO|卡特兰|Catalan|出栈序列|输出序列.*栈|top\s*==|top\+\+|\-\-top)/i,
    ],
    coreKeywords: ['顺序栈', '链栈', '共享栈', '出栈序列', '后进先出', 'LIFO', '栈顶'],
    sectionHints: ['3.1'],
  },
  {
    id: 'ch3-stack-app',
    chapterId: 'ch3',
    label: '栈的应用（表达式求值/括号匹配/递归）',
    patterns: [
      /(括号匹配|中缀|后缀|前缀|逆波兰|波兰式|表达式求值|运算符栈|操作数栈|数制转换|进制转换|递归.*栈|消除递归|汉诺塔|迷宫)/i,
    ],
    coreKeywords: ['括号匹配', '后缀表达式', '中缀表达式', '逆波兰', '递归', '数制转换'],
    sectionHints: ['3.1'],
  },
  {
    id: 'ch3-queue-basic',
    chapterId: 'ch3',
    label: '队列FIFO、链队列与双端队列',
    patterns: [
      /(链队列|链式队列|带头结点.*队列|队列.*先进先出|FIFO|队头|队尾|入队|出队|双端队列|输出受限|输入受限)/i,
    ],
    coreKeywords: ['链队列', '先进先出', 'FIFO', '双端队列', '队头', '队尾'],
    sectionHints: ['3.2'],
  },
  {
    id: 'ch3-circular-queue',
    chapterId: 'ch3',
    label: '循环队列（顺序存储/假溢出/队空队满/元素个数）',
    patterns: [
      /(循环队列|环形队列|假溢出|假上溢|front\s*==\s*rear|\(rear\s*\+\s*1\)\s*%|rear\s*-\s*front|\(rear\s*-\s*front\s*\+|取模|少用一个|标志位.*tag|循环.*队满|循环.*队空)/i,
    ],
    coreKeywords: ['循环队列', '假溢出', '队满', '队空', '取模', 'front', 'rear'],
    sectionHints: ['3.2'],
  },

  // ---------------- 第 4 章 串（2 类） ----------------
  {
    id: 'ch4-string-basic',
    chapterId: 'ch4',
    label: '串的概念、子串与存储表示',
    patterns: [
      /(空串|空格串|子串|主串|串长|串相等|串的.*存储|定长顺序|堆分配|块链|存储密度.*串|StrAssign|SubString|Concat)/i,
    ],
    coreKeywords: ['空串', '空格串', '子串', '块链', '堆分配', '串长'],
    sectionHints: ['4.1', '4.2'],
  },
  {
    id: 'ch4-pattern-kmp',
    chapterId: 'ch4',
    label: '串模式匹配（BF 与 KMP / next 数组）',
    patterns: [
      /(模式匹配|KMP|BF\s*算法|朴素.*匹配|布鲁特|next\s*数组|next\s*\[|nextval|部分匹配|回溯.*指针|主串指针不回溯|匹配趟数)/i,
    ],
    coreKeywords: ['KMP', 'BF', '模式匹配', 'next', 'nextval', '不回溯'],
    sectionHints: ['4.2', '4.3'],
  },

  // ---------------- 第 5 章 数组与广义表（4 类） ----------------
  {
    id: 'ch5-array-addr',
    chapterId: 'ch5',
    label: '数组定义、顺序存储与行列优先地址偏移',
    patterns: [
      /(行优先|列优先|按行存储|按列存储|以行为主|以列为主|LOC\(|基地址|起始地址|首地址|二维数组|三维数组|多维数组|数组是.*线性表|定长线性表|数组的.*推广|每个元素占.*字节|下标从.*开始.*地址)/i,
    ],
    coreKeywords: ['行优先', '列优先', '多维数组', '二维数组', '地址', '偏移', 'LOC'],
    sectionHints: ['5.1', '5.2'],
  },
  {
    id: 'ch5-special-matrix',
    chapterId: 'ch5',
    label: '特殊矩阵（对称/三角/三对角）压缩存储',
    patterns: [
      /(对称矩阵|上三角|下三角|三角矩阵|三对角|带状矩阵|特殊矩阵.*压缩|压缩存储.*矩阵|n\(n\+1\)\/2|i\(i-1\)\/2|2i\+j|3i-2)/i,
    ],
    coreKeywords: ['对称矩阵', '三角矩阵', '上三角', '下三角', '三对角', '压缩存储'],
    sectionHints: ['5.3'],
  },
  {
    id: 'ch5-sparse-matrix',
    chapterId: 'ch5',
    label: '稀疏矩阵三元组、快速转置与十字链表',
    patterns: [
      /(稀疏矩阵|三元组|快速转置|普通转置|num\s*\[|cpot\s*\[|十字链表.*矩阵|非零元|TSMatrix)/i,
    ],
    coreKeywords: ['稀疏矩阵', '三元组', '快速转置', 'num', 'cpot', '十字链表'],
    sectionHints: ['5.3'],
  },
  {
    id: 'ch5-glist',
    chapterId: 'ch5',
    label: '广义表长度/深度、表头表尾与共用体',
    patterns: [
      /(广义表|表头|表尾|Head\(|Tail\(|GetHead|GetTail|广义表.*深度|广义表.*长度|原子|子表|共用体|union|tag\s*=\s*0|头尾链表|扩展线性链表)/i,
    ],
    coreKeywords: ['广义表', '表头', '表尾', 'Head', 'Tail', '深度', '长度', '共用体'],
    sectionHints: ['5.4'],
  },

  // ---------------- 第 6 章 树与二叉树（6 类） ----------------
  {
    id: 'ch6-tree-basic',
    chapterId: 'ch6',
    label: '树的基本术语、度与结点边数关系',
    patterns: [
      /(树的度|结点的度|双亲|孩子|兄弟|祖先|子孙|路径长度|分支结点|度为.*的树|k\s*叉树|m\s*叉树|树中结点总数|树的.*层次|树的高度|树的深度|并查集)/i,
    ],
    coreKeywords: ['树的度', '分支结点', '叶子结点', '双亲', '孩子', 'k叉树', '并查集'],
    sectionHints: ['6.1', '6.6'],
  },
  {
    id: 'ch6-bt-props',
    chapterId: 'ch6',
    label: '二叉树性质、完全/满二叉树与存储',
    patterns: [
      /(完全二叉树|满二叉树|正则二叉树|二叉树.*性质|n_?0\s*=\s*n_?2\s*\+\s*1|叶子结点.*度为\s*2|度为\s*2.*叶子|空指针域|空链域|n\s*\+\s*1\s*个空|2\^\{?k-1\}?|2\^\{?h\}?-1|\lfloor.*log|顺序存储.*二叉树|二叉链表|三叉链表|第\s*i\s*层.*最多|2i\b|2i\+1)/i,
    ],
    coreKeywords: ['完全二叉树', '满二叉树', '二叉树性质', '空链域', '二叉链表', '叶子结点'],
    sectionHints: ['6.2'],
  },
  {
    id: 'ch6-bt-traversal',
    chapterId: 'ch6',
    label: '二叉树遍历（先/中/后/层次）与序列还原',
    patterns: [
      /(先序遍历|前序遍历|中序遍历|后序遍历|层次遍历|层序遍历|先根遍历|后根遍历|唯一确定.*二叉树|由.*遍历.*确定|重构二叉树|表达式树|PreOrder|InOrder|PostOrder|LevelOrder|非递归.*遍历|计算.*宽度|calculatewide|叶子结点数.*递归|统计.*结点)/i,
    ],
    coreKeywords: ['先序遍历', '中序遍历', '后序遍历', '层次遍历', '唯一确定', '非递归'],
    sectionHints: ['6.3'],
  },
  {
    id: 'ch6-threaded-bt',
    chapterId: 'ch6',
    label: '线索二叉树与 LTag/RTag 0/1 标志位',
    patterns: [
      /(线索二叉树|线索化|中序线索|先序线索|后序线索|前驱线索|后继线索|LTag|RTag|ltag|rtag|标志位.*线索|线索.*标志|线索.*前驱|线索.*后继)/i,
    ],
    coreKeywords: ['线索二叉树', '线索化', 'LTag', 'RTag', '前驱', '后继'],
    sectionHints: ['6.3'],
  },
  {
    id: 'ch6-tree-forest',
    chapterId: 'ch6',
    label: '树、森林与二叉树的转换及遍历对应',
    patterns: [
      /(森林|孩子兄弟|左孩子右兄弟|树.*转换.*二叉树|二叉树.*还原.*树|森林.*转换.*二叉树|森林.*先序|森林.*中序|树.*后根.*中序|双亲表示法|孩子表示法|右指针域为空)/i,
    ],
    coreKeywords: ['森林', '孩子兄弟', '转换', '先根', '后根', '双亲表示法'],
    sectionHints: ['6.4'],
  },
  {
    id: 'ch6-huffman',
    chapterId: 'ch6',
    label: '哈夫曼树、WPL 计算与前缀编码',
    patterns: [
      /(哈夫曼|霍夫曼|赫夫曼|Huffman|最优二叉树|带权路径长度|WPL|前缀编码|前缀码|平均码长|2n-1|2n\s*-\s*1|无度为\s*1|规范哈夫曼|左小右大|左\s*0\s*右\s*1)/i,
    ],
    coreKeywords: ['哈夫曼', 'Huffman', 'WPL', '带权路径长度', '前缀编码', '2n-1'],
    sectionHints: ['6.5'],
  },

  // ---------------- 第 7 章 图（6 类） ----------------
  {
    id: 'ch7-graph-basic',
    chapterId: 'ch7',
    label: '图的基本概念、度、连通性与生成树',
    patterns: [
      /(无向图|有向图|完全图|有向完全图|无向完全图|简单图|入度|出度|顶点.*度.*之和|2e\b|连通图|连通分量|强连通|极大连通|极小连通|生成树|生成森林|n-1\s*条边|n\(n-1\)\/2|稀疏图|稠密图|网\b|权值.*图)/i,
    ],
    coreKeywords: ['无向图', '有向图', '完全图', '入度', '出度', '连通分量', '强连通', '生成树'],
    sectionHints: ['7.1'],
  },
  {
    id: 'ch7-graph-storage',
    chapterId: 'ch7',
    label: '图的存储结构（邻接矩阵/邻接表/十字链表）',
    patterns: [
      /(邻接矩阵|邻接表|逆邻接表|十字链表.*图|邻接多重表|对称矩阵.*无向图|边表结点|顶点表|存储结构.*图|图.*存储)/i,
    ],
    coreKeywords: ['邻接矩阵', '邻接表', '逆邻接表', '边表', '图的存储'],
    sectionHints: ['7.2'],
  },
  {
    id: 'ch7-graph-traversal',
    chapterId: 'ch7',
    label: '图的 DFS/BFS 遍历序列与复杂度',
    patterns: [
      /(深度优先|广度优先|DFS|BFS|图的遍历|生成树.*DFS|生成树.*BFS|visited\s*\[|借助.*队列.*图|借助.*栈.*图|O\(n\^2\).*邻接矩阵|O\(n\+e\).*邻接表)/i,
    ],
    coreKeywords: ['深度优先', '广度优先', 'DFS', 'BFS', '图的遍历', 'visited'],
    sectionHints: ['7.3'],
  },
  {
    id: 'ch7-mst',
    chapterId: 'ch7',
    label: '最小生成树（Prim 与 Kruskal 算法）',
    patterns: [
      /(最小生成树|最小代价生成树|MST|Prim|普里姆|Kruskal|克鲁斯卡尔|加点法|加边法|避圈法|O\(n\^2\).*Prim|O\(e\s*\\?log|并查集.*最小生成树)/i,
    ],
    coreKeywords: ['最小生成树', 'Prim', 'Kruskal', '普里姆', '克鲁斯卡尔'],
    sectionHints: ['7.4'],
  },
  {
    id: 'ch7-shortest-path',
    chapterId: 'ch7',
    label: '最短路径（Dijkstra 与 Floyd 算法）',
    patterns: [
      /(最短路径|Dijkstra|迪杰斯特拉|狄克斯特拉|Floyd|弗洛伊德|单源最短|每对顶点|负权边|dist\s*\[|path\s*\[|O\(n\^3\))/i,
    ],
    coreKeywords: ['最短路径', 'Dijkstra', 'Floyd', '迪杰斯特拉', '弗洛伊德'],
    sectionHints: ['7.4'],
  },
  {
    id: 'ch7-aov-aoe',
    chapterId: 'ch7',
    label: '拓扑排序（AOV）与关键路径（AOE）',
    patterns: [
      /(拓扑排序|拓扑序列|AOV|有向无环图|DAG|判环|入度为\s*0|关键路径|关键活动|AOE|事件最早|事件最迟|活动最早|活动最迟|ve\s*\(|vl\s*\(|e\s*\(|l\s*\(|时间余量|缩短工期)/i,
    ],
    coreKeywords: ['拓扑排序', 'AOV', 'AOE', '关键路径', '关键活动', '有向无环图'],
    sectionHints: ['7.4'],
  },

  // ---------------- 第 8 章 查找（3 类） ----------------
  {
    id: 'ch8-linear-search',
    chapterId: 'ch8',
    label: '顺序查找、折半查找（判定树/ASL）与分块查找',
    patterns: [
      /(顺序查找|哨兵|监视哨|折半查找|二分查找|判定树|分块查找|索引顺序|平均查找长度|ASL|查找成功|查找失败|有序顺序表|low.*high.*mid)/i,
    ],
    coreKeywords: ['顺序查找', '折半查找', '二分查找', '判定树', '分块查找', 'ASL'],
    sectionHints: ['8.1', '8.2'],
  },
  {
    id: 'ch8-tree-search',
    chapterId: 'ch8',
    label: '二叉排序树（BST）、平衡二叉树（AVL）与 B 树',
    patterns: [
      /(二叉排序树|二叉查找树|BST|平衡二叉树|AVL|平衡因子|LL|RR|LR|RL|右旋|左旋|B\s*树|B-\s*树|B\+\s*树|多路平衡|中序遍历.*有序)/i,
    ],
    coreKeywords: ['二叉排序树', 'BST', '平衡二叉树', 'AVL', '平衡因子', 'B树'],
    sectionHints: ['8.3'],
  },
  {
    id: 'ch8-hash',
    chapterId: 'ch8',
    label: '散列表（哈希函数/冲突处理/装填因子）',
    patterns: [
      /(散列|哈希|Hash|除留余数|直接定址|平方取中|冲突|同义词|开放定址|线性探测|二次探测|再散列|链地址法|拉链法|装填因子|负载因子|堆积|聚集)/i,
    ],
    coreKeywords: ['散列', '哈希', '除留余数', '线性探测', '拉链法', '装填因子', '冲突'],
    sectionHints: ['8.4'],
  },

  // ---------------- 第 9 章 内部排序（4 类，存于 ch8） ----------------
  {
    id: 'ch9-insert-sort',
    chapterId: 'ch8',
    label: '插入类排序（直接插入/折半插入/希尔排序）',
    patterns: [
      /(直接插入|折半插入|希尔排序|Shell|增量序列|缩小增量|插入排序|基本有序.*插入)/i,
    ],
    coreKeywords: ['直接插入', '折半插入', '希尔排序', '增量'],
    sectionHints: ['9.2'],
  },
  {
    id: 'ch9-swap-sort',
    chapterId: 'ch8',
    label: '交换类排序（冒泡排序与快速排序）',
    patterns: [
      /(冒泡排序|起泡排序|快速排序|快排|枢轴|基准|Partition|划分.*快排|交换类排序|一趟快排|最坏.*O\(n\^2\).*快排)/i,
    ],
    coreKeywords: ['冒泡排序', '快速排序', '基准', '枢轴', '划分'],
    sectionHints: ['9.3'],
  },
  {
    id: 'ch9-select-heap',
    chapterId: 'ch8',
    label: '选择类排序（简单选择排序与堆排序）',
    patterns: [
      /(简单选择|直接选择|选择类排序|堆排序|大根堆|大顶堆|小根堆|小顶堆|初始建堆|筛选|调整堆|前\s*k\s*个.*最小|前\s*k\s*个.*最大)/i,
    ],
    coreKeywords: ['简单选择', '堆排序', '大根堆', '小根堆', '建堆'],
    sectionHints: ['9.4'],
  },
  {
    id: 'ch9-merge-radix-cmp',
    chapterId: 'ch8',
    label: '归并排序、基数排序与排序稳定性/复杂度综合',
    patterns: [
      /(归并排序|二路归并|2-路归并|基数排序|分配.*收集|桶排序|稳定性|稳定.*排序|不稳定.*排序|内部排序|外部排序|排序方法.*比较|初始排列无关|比较次数.*无关|与初始状态无关)/i,
    ],
    coreKeywords: ['归并排序', '基数排序', '稳定性', '不稳定', '内部排序', '综合比较'],
    sectionHints: ['9.1', '9.5', '9.6', '9.7'],
  },
] as const;

const NODE_BY_ID: Record<string, DsKnowledgeNode> = Object.fromEntries(
  DS_KNOWLEDGE_TAXONOMY.map((n) => [n.id, n]),
);

const STOP_KWS = new Set([
  'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch9',
  '数据结构', '算法', '概念', '总结与提高', '基本概念', '单元测验', '单元测试', '期末考试',
  '西北大学mooc', '第15次开课', '定义与实现', '应用', '综合比较',
]);

export interface DsClassificationProfile {
  categories: string[];
  categoryLabels: string[];
  corpusIds: Set<string>;
  sections: Set<string>;
  pptRefs: Array<{ docFile: string; slideNum: number }>;
  keywords: Set<string>;
}

function normalizeSectionPrefix(sec?: string): string | null {
  if (!sec) return null;
  const m = sec.match(/(\d+\.\d+(?:\.\d+)?)/);
  return m ? m[1] : null;
}

function extractTokens(text: string): Set<string> {
  const out = new Set<string>();
  const parts = text
    .split(/[\s/、，,：:；;·\-—()（）【】《》「」+=*]+/)
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length >= 2 && !STOP_KWS.has(t) && !/^\d+$/.test(t));
  for (const p of parts) {
    if (p.includes('西北大学') || p.includes('单元测') || p.includes('第15次')) continue;
    out.add(p);
  }
  return out;
}

export function isObjectiveQuestion(q: MockQuestion): boolean {
  return (
    Boolean(q.answerKeys && q.answerKeys.length > 0) &&
    (q.type === '单选题' || q.type === '多选题' || q.type === '判断题')
  );
}

/**
 * Classifies any Data Structures question into our 34-node taxonomy + 4D provenance profile.
 */
export function classifyDsQuestion(q: MockQuestion): DsClassificationProfile {
  const hay = [
    q.stemMarkdown,
    q.options.map((o) => o.text).join(' '),
    q.searchKeyword ?? '',
    q.sourceLabel ?? '',
    q.answerMarkdown.slice(0, 380),
  ].join(' ');

  const corpusIds = new Set<string>();
  const sections = new Set<string>();
  for (const a of q.anchors ?? []) {
    if (a.corpusId) corpusIds.add(a.corpusId);
    const sp = normalizeSectionPrefix(a.section);
    if (sp) sections.add(sp);
  }
  for (const r of q.textbookRefs ?? []) {
    if (r.corpusId) corpusIds.add(r.corpusId);
  }

  const pptRefs = (q.pptAnchors ?? []).map((p) => ({
    docFile: p.docFile,
    slideNum: p.slideNum,
  }));

  const scored: Array<{ id: string; score: number }> = [];
  for (const node of DS_KNOWLEDGE_TAXONOMY) {
    let sc = 0;
    for (const pat of node.patterns) {
      if (pat.test(hay)) sc += 6;
    }
    if (q.chapterId === node.chapterId && sc > 0) {
      sc += 4;
    }
    let secHit = false;
    for (const sh of node.sectionHints) {
      for (const sec of sections) {
        if (sec === sh || sec.startsWith(`${sh}.`) || sh.startsWith(`${sec}.`)) {
          secHit = true;
          break;
        }
      }
      if (secHit) break;
    }
    if (secHit) {
      sc += sc > 0 ? 3 : q.chapterId === node.chapterId ? 3 : 0;
    }
    // Bonus for subtype precision when keyword directly names the topic
    const kwLower = (q.searchKeyword ?? '').toLowerCase();
    for (const ck of node.coreKeywords) {
      if (kwLower && kwLower.includes(ck.toLowerCase())) {
        sc += 3;
        break;
      }
    }
    if (sc >= 3) {
      scored.push({ id: node.id, score: sc });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const topScore = scored[0]?.score ?? 0;

  // Keep the primary sharpest node (and at most a 2nd node ONLY if tied within 1 pt at high confidence)
  const categories = scored
    .filter((c, i) => i === 0 || (i < 2 && c.score >= Math.max(12, topScore - 1)))
    .map((c) => c.id);

  // Fallback by chapter if nothing matched at all
  if (categories.length === 0) {
    const chFallback: Record<string, string> = {
      ch1: 'ch1-ds-concepts',
      ch2: 'ch2-single-linked',
      ch3: 'ch3-stack-seq-link',
      ch4: 'ch4-string-basic',
      ch5: 'ch5-array-addr',
      ch6: 'ch6-bt-props',
      ch7: 'ch7-graph-basic',
      ch8: 'ch8-linear-search',
    };
    const fb = chFallback[q.chapterId];
    if (fb) categories.push(fb);
  }

  const keywords = extractTokens(`${q.searchKeyword ?? ''}`);
  const hayLower = hay.toLowerCase();
  for (const cid of categories) {
    const node = NODE_BY_ID[cid];
    if (!node) continue;
    for (const kw of node.coreKeywords) {
      if (hayLower.includes(kw.toLowerCase())) {
        keywords.add(kw.toLowerCase());
      }
    }
  }

  return {
    categories,
    categoryLabels: categories.map((id) => NODE_BY_ID[id]?.label ?? id),
    corpusIds,
    sections,
    pptRefs,
    keywords,
  };
}

export interface RelatedDsMatch {
  question: MockQuestion;
  score: number;
  reasons: string[];
}

/**
 * Finds ALL genuinely same-knowledge-point questions across the entire 1,084-question bank:
 *   1) Shared fine-grained DS taxonomy node (+44)
 *   2) Shared exact textbook corpusId (+36 each, up to 3)
 *   3) Shared PPT slide window within +-8 slides in same chapter (+30)
 *   4) Core DS keyword overlap (+8 each, up to 24)
 *
 * For objective misses (单选/多选/判断): returns ALL matching objective questions (UNCAPPED!).
 * For subjective misses (填空/问答): returns ALL high-precision matching questions across bank.
 */
export function findAllRelatedDsQuestions(
  missed: MockQuestion,
  allQuestions: MockQuestion[],
  excludeDedupeKeys: Set<string>,
  profileCache?: Map<string, DsClassificationProfile>,
): { triggerProfile: DsClassificationProfile; matches: RelatedDsMatch[] } {
  const getProfile = (q: MockQuestion) => {
    const cached = profileCache?.get(q.dedupeKey);
    if (cached) return cached;
    const p = classifyDsQuestion(q);
    profileCache?.set(q.dedupeKey, p);
    return p;
  };

  const triggerProfile = getProfile(missed);
  const triggerCatSet = new Set(triggerProfile.categories);
  const missedIsObj = isObjectiveQuestion(missed);
  const seen = new Set<string>(excludeDedupeKeys);
  seen.add(missed.dedupeKey);

  const matches: RelatedDsMatch[] = [];

  for (const cand of allQuestions) {
    if (seen.has(cand.dedupeKey)) continue;
    if (missedIsObj && !isObjectiveQuestion(cand)) continue;

    const cp = getProfile(cand);
    let score = 0;
    const reasons: string[] = [];

    // 1. Shared fine-grained DS knowledge taxonomy category
    const sharedCats = cp.categories.filter((c) => triggerCatSet.has(c));
    if (sharedCats.length > 0) {
      score += 44 * sharedCats.length;
      reasons.push(`同知识点：${sharedCats.map((id) => NODE_BY_ID[id]?.label ?? id).join(' / ')}`);
    }

    // 2. Exact shared textbook verbatim anchor corpusId (within same chapter to avoid generic ch1 links)
    const sharedCorpus: string[] = [];
    if (cand.chapterId === missed.chapterId) {
      for (const cid of cp.corpusIds) {
        if (triggerProfile.corpusIds.has(cid)) sharedCorpus.push(cid);
      }
    }
    if (sharedCorpus.length > 0) {
      score += 36 * Math.min(3, sharedCorpus.length);
      reasons.push(`同教材溯源（${sharedCorpus.length} 处）`);
    }

    // 3. Shared PPT slide window (tight +-2 for final-review summary deck, +-6 for chapter decks)
    if (cand.chapterId === missed.chapterId) {
      let pptHit = false;
      for (const p1 of triggerProfile.pptRefs) {
        const maxGap = /final-review/i.test(p1.docFile) ? 2 : 6;
        for (const p2 of cp.pptRefs) {
          if (p1.docFile === p2.docFile && Math.abs(p1.slideNum - p2.slideNum) <= maxGap) {
            score += 30;
            reasons.push(`同 PPT 溯源（${p1.docFile} P${p2.slideNum}）`);
            pptHit = true;
            break;
          }
        }
        if (pptHit) break;
      }
    }

    // 4. Core keyword overlap
    const sharedKws: string[] = [];
    for (const kw of cp.keywords) {
      if (triggerProfile.keywords.has(kw)) sharedKws.push(kw);
    }
    if (sharedKws.length > 0) {
      score += Math.min(24, sharedKws.length * 8);
      if (reasons.length === 0 || sharedKws.length >= 2) {
        reasons.push(`关键词交叉：${sharedKws.slice(0, 3).join(' / ')}`);
      }
    }

    // High-precision inclusion: exact shared fine-grained DS taxonomy node OR strong multi-anchor provenance match
    const passes =
      sharedCats.length > 0 ||
      (cand.chapterId === missed.chapterId && sharedCorpus.length >= 2 && sharedKws.length >= 1);
    if (passes) {
      seen.add(cand.dedupeKey);
      const sortBonus = !missedIsObj && !isObjectiveQuestion(cand) ? 12 : 0;
      matches.push({ question: cand, score: score + sortBonus, reasons });
    }
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const sameChA = a.question.chapterId === missed.chapterId ? 1 : 0;
    const sameChB = b.question.chapterId === missed.chapterId ? 1 : 0;
    if (sameChB !== sameChA) return sameChB - sameChA;
    return (b.question.pptAnchors?.length ?? 0) - (a.question.pptAnchors?.length ?? 0);
  });

  // Objective misses: ALL matching objective questions (UNCAPPED!)
  // Subjective misses: ALL direct same-knowledge-point matches (prefer subjective + high-relevance objective, up to 24 if huge)
  const finalMatches = missedIsObj ? matches : matches.slice(0, 24);
  return { triggerProfile, matches: finalMatches };
}
