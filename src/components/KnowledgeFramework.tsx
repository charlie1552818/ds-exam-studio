import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  Network,
  Presentation,
  Search,
} from 'lucide-react';
import type {
  Chapter,
  ContextDrawerTarget,
  KnowledgeCard,
  MaterialsManifest,
  Problem,
} from '../types';
import { RichInline } from './RichExamContent';
import { InteractiveMindMapStage } from './InteractiveMindMapStage';

type PdfOpenTarget = Extract<ContextDrawerTarget, { kind: 'pdf' }>;

interface MindMapItem {
  id: string;
  label: string;
  file: string;
  chapterId: string;
  caption: string;
}

const MIND_MAPS: MindMapItem[] = [
  {
    id: 'overview',
    label: '全书总纲',
    file: 'overview-mindmap.svg',
    chapterId: 'all',
    caption: '《算法与数据结构》第 1–9 章核心知识框架全景（R 4.6.1 svglite 矢量绘制）',
  },
  {
    id: 'ch1',
    label: '第1章 绪论',
    file: 'ch1-mindmap.svg',
    chapterId: 'ch1',
    caption: '第 1 章：数据层次/ADT、逻辑与存储结构、算法 5 特性、时间/空间复杂度与大 O 增长率',
  },
  {
    id: 'ch2',
    label: '第2章 线性表',
    file: 'ch2-mindmap.svg',
    chapterId: 'ch2',
    caption: '第 2 章：顺序表随机存取与增删移动、单链表头插/尾插、双链表/循环链表、约瑟夫环',
  },
  {
    id: 'ch3',
    label: '第3章 栈与队列',
    file: 'ch3-mindmap.svg',
    chapterId: 'ch3',
    caption: '第 3 章：LIFO/FIFO、共享栈、出栈序列卡特兰数、循环队列公式、递归/迷宫/关键词栈',
  },
  {
    id: 'ch4',
    label: '第4章 串与KMP',
    file: 'ch4-mindmap.svg',
    chapterId: 'ch4',
    caption: '第 4 章：空串与空格串、定长/堆/块链、BF 暴力回溯 vs KMP 无回溯原理与 next 数组手算',
  },
  {
    id: 'ch5',
    label: '第5章 数组广义表',
    file: 'ch5-mindmap.svg',
    chapterId: 'ch5',
    caption: '第 5 章：行/列优先地址映射、对称与下三角压缩、稀疏矩阵三元组与快速转置、广义表 head/tail',
  },
  {
    id: 'ch6',
    label: '第6章 树二叉树',
    file: 'ch6-mindmap.svg',
    chapterId: 'ch6',
    caption: '第 6 章：一般树度数公式、二叉树 5 性质、遍历与唯一还原、线索化、森林转换、哈夫曼树与前缀码',
  },
  {
    id: 'ch7',
    label: '第7章 图',
    file: 'ch7-mindmap.svg',
    chapterId: 'ch7',
    caption: '第 7 章：完全图边数、邻接矩阵/邻接表、DFS/BFS、最小生成树 Prim/Kruskal、Dijkstra、AOV/AOE',
  },
  {
    id: 'ch8',
    label: '第8–9章 查排拓展',
    file: 'ch8-9-mindmap.svg',
    chapterId: 'ch8',
    caption: '教材第 8–9 章：顺序/折半查找、BST/散列表、八大内部排序时间空间复杂度与稳定性速查',
  },
];

interface ChapterBlueprint {
  chapterId: string;
  layerTag: string;
  sections: string[];
  formulas: string[];
  examTraps: string;
  pptFile: string;
  textbookDoc: string;
}

const CHAPTER_BLUEPRINTS: ChapterBlueprint[] = [
  {
    chapterId: 'ch1',
    layerTag: '全书基础 · 概念与复杂度',
    sections: [
      '数据 > 数据对象 > 数据元素（基本单位）> 数据项（最小不可分割单位）；ADT = (D, S, P)',
      '四大逻辑结构（集合 / 线性 / 树 / 图）与两大存储结构（顺序隐式连续 vs 链式显式指针）',
      '算法 5 特性（有穷性 / 确定性 / 可行性 / 输入 / 输出）与「算法 ≠ 程序」',
      '时间复杂度估算：对数循环、平方根循环、三角二重循环与常见阶增长率排序',
    ],
    formulas: [
      '增长率：$O(1) < O(\\log_2 n) < O(n) < O(n\\log_2 n) < O(n^2) < O(n^3) < O(2^n) < O(n!)$',
      '常见循环：`while(i<=n) i*=k` $\\Rightarrow O(\\log_k n)$；`while(s<n){i++;s+=i;}` $\\Rightarrow O(\\sqrt{n})$',
    ],
    examTraps: '作业一第 10 题原卷漏印 $O(\\sqrt{n})$（已订正）；高效性同时包含时间与空间两维，算法复杂度与硬件配置无关。',
    pptFile: 'ch01-intro.ppt',
    textbookDoc: 'Data_Structures_Textbook_Ch1-2.docx',
  },
  {
    chapterId: 'ch2',
    layerTag: '线性结构核心 · 顺序表与链表',
    sections: [
      '顺序表随机存取 $O(1)$、按位插入/删除元素移动次数与平均复杂度推导（A卷654 综2）',
      '单链表头插法（逆序）vs 尾插法（顺序）、定位 Locate、集合并 Union 代码填空（A卷654 填1–3）',
      '单链表插删防断链顺序（先接后继再改前驱）与双向链表 4 步指针修改',
      '循环单链表判空/遍历终止与约瑟夫环代码填空（A卷592 填18–20）',
    ],
    formulas: [
      '顺序表地址：$\\text{LOC}(a_i) = \\text{LOC}(a_1) + (i - 1) \\times L$',
      '插入平均移 $n/2$（第 $i$ 位移 $n-i+1$）；删除平均移 $(n-1)/2$（第 $i$ 位移 $n-i$）',
    ],
    examTraps: '带头结点单链表判空为 `head->next == NULL`，不带头结点才是 `head == NULL`；约瑟夫环更新密码是 `rear->key` 而非 `rear->id`！',
    pptFile: 'ch02-linear-list.ppt',
    textbookDoc: 'Data_Structures_Textbook_Ch1-2.docx',
  },
  {
    chapterId: 'ch3',
    layerTag: '受限线性表 · 栈、队列与递归',
    sections: [
      '顺序栈/两栈共享空间（`top1+1==top2`）/链栈（链头为栈顶）与合法出栈序列判伪（A卷654 选3）',
      '循环队列（顺序存储）判空、判满、入队/出队取模与元素个数公式（A卷654 选2/5/填4）',
      '数制转换（2007→八进制 3727）、表达式转换求值、成对关键词语法检查（A卷592 设3）',
      '递归系统工作栈与 4×4 迷宫机器人按东南西北顺序的栈模拟填表（A卷592 计2）',
    ],
    formulas: [
      '循环队列（容量 $M$）：队空 `front==rear`；队满 `(rear+1)%M==front`；队长 `(rear-front+M)%M`',
      '出栈总数卡特兰数：$C_n = \\frac{1}{n+1}\\binom{2n}{n}$；迷宫欲「东南西北」出栈必「北西南东」入栈',
    ],
    examTraps: '数组 `A[0..m]` 共 $m+1$ 个单元，取模必用 `%(m+1)`！链队列删唯一结点需同时修改头、尾指针。',
    pptFile: 'ch03-stack-queue.ppt',
    textbookDoc: 'Data_Structures_Textbook_Ch3.docx',
  },
  {
    chapterId: 'ch4',
    layerTag: '字符线性表 · 串与 KMP 模式匹配',
    sections: [
      '空串 vs 空格串、字典序比较（`"abd" > "abcd"`）、子串操作 `con/len/subs`（A卷592 填3/15）',
      '串的三种存储结构：定长顺序、堆分配动态存储、块链存储',
      '朴素模式匹配 BF 算法回溯（`i = i - j + 1`，最坏 $O(mn)$）',
      'KMP 无回溯思想与模式串 `\'abaabcabc\'` 逐位手算 `next` 数组（A卷654 综4）',
    ],
    formulas: [
      'KMP 匹配时间复杂度 $O(n+m)$，附加空间 $O(m)$',
      '`abaabcabc` 1-based `next = [0,1,1,2,2,3,1,2,3]`（0-based 全体减 1）',
    ],
    examTraps: '`next[j]` 只统计前 $j-1$ 个字符（不含第 $j$ 位本身）的最长相等真前后缀！审题注意子串下标从 1 开始还是从 0 开始。',
    pptFile: 'ch04-kmp.ppt',
    textbookDoc: 'Data_Structures_Textbook_Ch4-5.docx',
  },
  {
    chapterId: 'ch5',
    layerTag: '线性表推广 · 数组、稀疏矩阵与广义表',
    sections: [
      '多维数组按行优先与按列优先地址公式、正整数矩阵鞍点代码（A卷592 填21–23）',
      '对称矩阵与 0-based 下三角矩阵一维压缩映射（A卷654 综1）',
      '稀疏矩阵三元组表与快速转置 `num[]` / `cpot[]` 箭路追踪（A卷654 综3）',
      '广义表长度/深度与 `head()` / `tail()` 链式提取原子（A卷592 填13）',
    ],
    formulas: [
      '0-based 下三角（$i\\ge j$）：$k = i(i+1)/2 + j$；上三角常量 $c \\to M[n(n+1)/2]$',
      '快速转置：`cpot[1]=1`，`cpot[col]=cpot[col-1]+num[col-1]`，时间 $O(nu+tu)$',
    ],
    examTraps: '作业一数组选 2/3 原 PDF 黄色高亮有两处错（已勘误）：列优先需乘「行数」，三元组转置对换行列后还必须重新排序！',
    pptFile: 'ch05-array-glist.ppt',
    textbookDoc: 'Data_Structures_Textbook_Ch4-5.docx',
  },
  {
    chapterId: 'ch6',
    layerTag: '期末核心重镇 · 树、二叉树与哈夫曼',
    sections: [
      '一般树度数公式（A卷654 选8）与二叉树 5 大性质、二叉链表 $n+1$ 空链（A卷654 选10 / 592 填12）',
      '先/中/后/层序遍历、由（先+中）或（中+后）唯一还原二叉树（A卷654 选9/综5）与最大宽度递归（592 填24–25）',
      '线索二叉树（中序/先序/后序特点）与树、森林 ↔ 二叉树相互转换（孩子兄弟法）',
      '哈夫曼树规范建树、8 字母前缀编码（A卷654 综6）与文件压缩算法设计（A卷592 设1）',
    ],
    formulas: [
      '一般树叶子：$n_0 = 1 + \\sum(i-1)n_i$；二叉树：$n_0 = n_2 + 1$；完全树高 $= \\lfloor\\log_2 n\\rfloor + 1$',
      '哈夫曼树总结点数 $= 2n_0 - 1$，$\\text{WPL} = \\sum w_i l_i =$ 所有分支结点权值之和',
    ],
    examTraps: '树后根遍历 = 对应二叉树**中序**遍历（不是后序！）；后序线索树求后继仍需栈或双亲；50 叶子二叉树最少 $2\\times 50-1=99$ 结点。',
    pptFile: 'ch06-tree.ppt',
    textbookDoc: 'Data_Structures_Textbook_Ch6_Part1.docx',
  },
  {
    chapterId: 'ch7',
    layerTag: '多对多非线性 · 图、MST、最短路与 AOE',
    sections: [
      '完全图边数、简单回路（2 个相同顶点）、连通分量 vs 生成树、邻接矩阵与邻接表',
      '图的 DFS（递归/栈）与 BFS（队列，无权图最短路）遍历与复杂度',
      '最小生成树 Prim（加点法 $O(n^2)$）vs Kruskal（加边法 $O(e\\log e)$）步骤差异（A卷592 填17）',
      '单源最短路径 Dijkstra（公园必经 A 点设计，A卷592 设2）与 12 工序 AOE 关键路径（A卷592 计1）',
    ],
    formulas: [
      '无向完全图 $e=n(n-1)/2$；有向完全图 $e=n(n-1)$；无向图 $\\sum TD(v_i)=2e$',
      'AOE：$ES=\\max(\\text{前驱}EF)$，$LF=\\min(\\text{后继}LS)$，$TF=LS-ES=0$ 为关键活动',
    ],
    examTraps: '注意复习 S107 误写有向图邻接矩阵对称（实际不一定对称）；Dijkstra 严禁负权边；关键活动迟滞 $\\Delta$ 直接使总工期增加 $\\Delta$！',
    pptFile: 'ch07-graph.ppt',
    textbookDoc: 'Data_Structures_Textbook_Ch7_Part1.docx',
  },
  {
    chapterId: 'ch8',
    layerTag: '教材拓展 · 查找与内部排序',
    sections: [
      '顺序查找 ASL 与折半查找（仅限有序顺序表，判定树为平衡 BST，最多 $\\lfloor\\log_2 n\\rfloor+1$ 次）',
      '二叉排序树 BST（中序有序）与散列表（除留余数、线性探测聚集 vs 拉链法）',
      '简单排序（直插/冒泡/简单选择）vs 高效排序（希尔/快排/堆排/归并）复杂度与稳定性对比',
    ],
    formulas: [
      '折半查找：$O(\\log_2 n)$；装填因子：$\\alpha = n / m$',
      '不稳定排序口诀：「快些选堆」（快速、希尔、简单选择、堆排序），其余插/冒/归/基皆稳定',
    ],
    examTraps: '基本有序时直接插入最优 $O(n)$，而快速排序反而退化为最坏 $O(n^2)$；Top-K 问题首选堆排序。',
    pptFile: 'final-review.pptx',
    textbookDoc: 'Data_Structures_Textbook_Ch8.docx',
  },
];

const STRUCTURE_COMPARE_ROWS = [
  {
    struct: '顺序表 / 数组',
    relation: '一对一（线性）',
    storage: '连续数组（密度 = 1）',
    access: '随机存取 O(1)',
    mutate: '插删均摊 O(n)（需移位）',
    examUse: '查找多、长度稳、矩阵压缩',
  },
  {
    struct: '单/双/循环链表',
    relation: '一对一（线性）',
    storage: '离散指针（密度 < 1）',
    access: '顺序存取 O(n)',
    mutate: '已知前驱插删 O(1)',
    examUse: '频繁插删、尾插建表、约瑟夫环',
  },
  {
    struct: '栈 / 队列',
    relation: '一对一（端点受限）',
    storage: '顺序栈/链栈 · 循环/链队',
    access: '仅访问栈顶 / 队头 O(1)',
    mutate: '入栈出栈 / 入队出队 O(1)',
    examUse: '出栈序列、递归、迷宫、关键词校验',
  },
  {
    struct: '二叉树 / 哈夫曼树',
    relation: '一对多（层次有序）',
    storage: '二叉链表（n+1 空链） / 完全树数组',
    access: '遍历 O(n) / 顺序找父子 O(1)',
    mutate: '线索化 / 贪心合并 O(n log n)',
    examUse: '先中序还原、最大宽度、前缀压缩码',
  },
  {
    struct: '图（有向/无向网）',
    relation: '多对多（任意）',
    storage: '邻接矩阵 O(n²) / 邻接表 O(n+e)',
    access: '矩阵查边 O(1) / 邻接表遍历 O(n+e)',
    mutate: 'Prim O(n²) · Kruskal O(e log e)',
    examUse: 'DFS/BFS、MST、Dijkstra、AOE 关键路径',
  },
];

const SORT_COMPARE_ROWS = [
  { name: '直接插入排序', avg: 'O(n²)', best: 'O(n)', worst: 'O(n²)', space: 'O(1)', stable: '稳定', note: '基本有序时最快' },
  { name: '冒泡排序', avg: 'O(n²)', best: 'O(n)', worst: 'O(n²)', space: 'O(1)', stable: '稳定', note: '每趟确定 1 个极值终位' },
  { name: '简单选择排序', avg: 'O(n²)', best: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: '不稳定', note: '比较次数与初态无关，移动最少 O(n)' },
  { name: '希尔排序', avg: 'O(n^1.3)', best: 'O(n)', worst: 'O(n²)', space: 'O(1)', stable: '不稳定', note: '缩小增量分组插排' },
  { name: '快速排序', avg: 'O(n log n)', best: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)', stable: '不稳定', note: '平均最快；基本有序退化 O(n²)' },
  { name: '堆排序', avg: 'O(n log n)', best: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)', stable: '不稳定', note: '最坏仍 O(n log n)，适合 Top-K' },
  { name: '二路归并排序', avg: 'O(n log n)', best: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', stable: '稳定', note: '稳定且最坏 O(n log n)，需 O(n) 空间' },
];

interface KnowledgeFrameworkProps {
  chapters: Chapter[];
  cards: KnowledgeCard[];
  problems: Problem[];
  manifest: MaterialsManifest | null;
  manifestLoading: boolean;
  manifestError: string | null;
  onRetryManifest: () => void;
  onSwitchView: (view: 'framework' | 'knowledge' | 'problems' | 'mockbank' | 'reader') => void;
  onJumpToChapterCards: (chapterId: string) => void;
  onJumpToChapterProblems: (chapterId: string) => void;
  onJumpToChapterQuiz: (chapterId: string) => void;
  onJumpToPaper: (paperId: number) => void;
  onJumpToReaderDoc: (docFile: string, isPpt: boolean) => void;
  onOpenPptRef: (docFile: string, slideNum: number) => void;
  onOpenPdf: (target: PdfOpenTarget) => void;
}

export function KnowledgeFramework({
  chapters,
  cards,
  problems,
  manifest,
  manifestLoading,
  manifestError,
  onRetryManifest,
  onSwitchView,
  onJumpToChapterCards,
  onJumpToChapterProblems,
  onJumpToChapterQuiz,
  onJumpToPaper,
  onJumpToReaderDoc,
  onOpenPptRef,
  onOpenPdf,
}: KnowledgeFrameworkProps) {
  const [activeMapId, setActiveMapId] = useState<string>('overview');
  const [matCategory, setMatCategory] = useState<string>('all');
  const [matQuery, setMatQuery] = useState<string>('');
  const [previewImgUrl, setPreviewImgUrl] = useState<{ url: string; title: string } | null>(null);
  const baseUrl = import.meta.env.BASE_URL;

  const activeMap = MIND_MAPS.find((m) => m.id === activeMapId) ?? MIND_MAPS[0];

  const categories = useMemo(() => {
    if (!manifest) return [];
    const counts: Record<string, number> = {};
    manifest.files.forEach((f) => {
      counts[f.category] = (counts[f.category] ?? 0) + 1;
    });
    return Object.entries(counts);
  }, [manifest]);

  const filteredFiles = useMemo(() => {
    if (!manifest) return [];
    const q = matQuery.trim().toLowerCase();
    return manifest.files.filter((f) => {
      if (matCategory !== 'all' && f.category !== matCategory) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.fileName.toLowerCase().includes(q) ||
        f.note.toLowerCase().includes(q)
      );
    });
  }, [manifest, matCategory, matQuery]);

  const chapterStats = useMemo(() => {
    const map: Record<string, { cards: number; problems: number }> = {};
    chapters.forEach((ch) => {
      map[ch.id] = {
        cards: cards.filter((c) => c.chapterId === ch.id).length,
        problems: problems.filter((p) => p.chapterId === ch.id).length,
      };
    });
    return map;
  }, [chapters, cards, problems]);

  return (
    <div className="framework-page">
      {/* Masthead */}
      <section className="ledger-strip" aria-label="数据结构复习总览">
        <div>
          <h1 className="ledger-strip__title">算法与数据结构 · 思维导图与全套资料工作台</h1>
          <p className="ledger-strip__desc">
            完整收录本地全部 30 份课程原件（9 份 2025 课堂与总复习 PPT 共 980 页、2022–2023 两套广工 A 卷真题、两次作业 419 题、9 份教材 Word）以及中国大学 MOOC 西北大学《数据结构》第 15/21 次开课 100% 全套资源：73 份原版讲义（322 页）、期末考试 30 题（150 分）、全部 8/8 套单元测验 110 题（含官方标答）及 63 个随堂测验 185 题，配套 9 张 R 矢量思维导图、26 道真题精讲与 849 题循环刷题程序。
          </p>
        </div>

        <div className="exam-stats" aria-label="资料统计">
          <div className="exam-stat">
            <span className="exam-stat__val">9</span>
            <span className="exam-stat__label">R 矢量思维导图</span>
          </div>
          <div className="exam-stat">
            <span className="exam-stat__val">849</span>
            <span className="exam-stat__label">题库总题（643 自动判）</span>
          </div>
          <div className="exam-stat">
            <span className="exam-stat__val">1,302</span>
            <span className="exam-stat__label">页 PPT 与 MOOC 讲义</span>
          </div>
          <div className="exam-stat">
            <span className="exam-stat__val">{manifest?.totalFiles ?? 41}</span>
            <span className="exam-stat__label">份可查可下资料</span>
          </div>
        </div>
      </section>

      {/* 5-Card Functional Role Guide — makes all 5 workspace tabs crystal clear at a glance */}
      <section className="role-guide-grid" aria-label="五大核心功能速览">
        <button
          type="button"
          className="role-guide-card role-guide-card--active"
          onClick={() => document.getElementById('mindmap-section')?.scrollIntoView({ behavior: 'smooth' })}
        >
          <div className="role-guide-card__head">
            <span className="role-guide-card__icon"><Network size={15} aria-hidden="true" /></span>
            <span>1. 导图与资料库</span>
          </div>
          <span className="role-guide-card__desc">本页：9 张矢量思维导图滚轮动态放大 + 41 份原始课件/讲义/Word 下载</span>
        </button>

        <button
          type="button"
          className="role-guide-card"
          onClick={() => onSwitchView('knowledge')}
        >
          <div className="role-guide-card__head">
            <span className="role-guide-card__icon"><BookOpen size={15} aria-hidden="true" /></span>
            <span>2. 考点精读卡</span>
          </div>
          <span className="role-guide-card__desc">24 张分章高频考点提炼 + 教材逐字原文左右对照，可写笔记打卡</span>
        </button>

        <button
          type="button"
          className="role-guide-card"
          onClick={() => onSwitchView('problems')}
        >
          <div className="role-guide-card__head">
            <span className="role-guide-card__icon"><ClipboardCheck size={15} aria-hidden="true" /></span>
            <span>3. 真题全题型精讲</span>
          </div>
          <span className="role-guide-card__desc">两套广工 A 卷 26 道真题分步拆解、动态算法图解与考场满分答案</span>
        </button>

        <button
          type="button"
          className="role-guide-card"
          onClick={() => onSwitchView('mockbank')}
        >
          <div className="role-guide-card__head">
            <span className="role-guide-card__icon"><Layers size={15} aria-hidden="true" /></span>
            <span>4. 在线循环刷题</span>
          </div>
          <span className="role-guide-card__desc">22 套卷共 849 题（含 MOOC 期末与全部 8 套单元测验），自动判分+错题本</span>
        </button>

        <button
          type="button"
          className="role-guide-card"
          onClick={() => onSwitchView('reader')}
        >
          <div className="role-guide-card__head">
            <span className="role-guide-card__icon"><Search size={15} aria-hidden="true" /></span>
            <span>5. 全文资料检索</span>
          </div>
          <span className="role-guide-card__desc">秒搜 16,824 段教材 Word、980 页原版 PPT 与 375 页真题/MOOC 讲义</span>
        </button>
      </section>

      {/* Quick Action Strip for Exams & Homework */}
      <section className="quick-launch-strip" aria-label="高频入口直达">
        <button type="button" className="btn btn--primary btn--sm" onClick={() => onJumpToPaper(1)}>
          <Layers size={14} aria-hidden="true" />
          刷 2022–2023 A卷闭卷（654）
        </button>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => onJumpToPaper(2)}>
          <Layers size={14} aria-hidden="true" />
          刷 2022–2023 A卷开卷（592）
        </button>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => onJumpToPaper(14)}>
          <Layers size={14} aria-hidden="true" />
          刷西北大学 MOOC 期末考试（30题·150分）
        </button>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => onJumpToPaper(15)}>
          <Layers size={14} aria-hidden="true" />
          刷 MOOC 全部8套单元测验（110题官方标答）
        </button>
        <a
          className="btn btn--accent-outline btn--sm"
          href={`${baseUrl}materials/mooc-nwu/nwu-mooc-handouts-and-quizzes.docx`}
          download="西北大学MOOC_数据结构_第15与21次开课讲义与习题汇总.docx"
        >
          <Download size={14} aria-hidden="true" />
          下载 MOOC 讲义与习题 Word
        </a>
        <button
          type="button"
          className="btn btn--accent-outline btn--sm"
          onClick={() => onOpenPptRef('final-review.pptx', 1)}
        >
          <Presentation size={14} aria-hidden="true" />
          在线翻阅总复习 PPT（126页）
        </button>
        <button
          type="button"
          className="btn btn--quiet btn--sm"
          onClick={() =>
            onOpenPdf({
              kind: 'pdf',
              pdfUrl: 'materials/exams/exam-2022-a-closed-654.pdf',
              title: '2022–2023 A卷真题（闭卷·654）',
              subtitle: '7 页原卷 PDF',
              pageNum: 1,
              totalPages: 7,
              docKey: 'exam654',
            })
          }
        >
          <FileText size={14} aria-hidden="true" />
          浏览 A卷654 原卷 PDF
        </button>
        <button
          type="button"
          className="btn btn--quiet btn--sm"
          onClick={() =>
            onOpenPdf({
              kind: 'pdf',
              pdfUrl: 'materials/exams/exam-2022-a-open-592.pdf',
              title: '2022–2023 A卷真题（开卷·592原图合集）',
              subtitle: '8 页原图合成高清 PDF',
              pageNum: 1,
              totalPages: 8,
              docKey: 'exam592',
            })
          }
        >
          <FileText size={14} aria-hidden="true" />
          浏览 A卷592 原图合集 PDF
        </button>
      </section>

      {/* Section 1: 9 R Vector SVG Mind Maps with Dynamic Wheel Zoom, Drag Pan & Fullscreen */}
      <section id="mindmap-section" className="fw-section" aria-label="全书与分章矢量思维导图">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">一、全书总纲与分章高清矢量思维导图（9 张 · 支持动态放大）</h2>
            <p className="fw-section__sub">
              直接把鼠标移到图上滚轮即可无级放大（60%–450%）、按住拖拽平移、双击定点放大，或点「全屏放大看细节」沉浸浏览。
            </p>
          </div>
        </div>

        <div className="chapter-tabs" role="tablist" aria-label="切换思维导图" style={{ marginBottom: '12px' }}>
          {MIND_MAPS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              className="chapter-chip"
              aria-selected={activeMapId === m.id}
              aria-pressed={activeMapId === m.id}
              onClick={() => setActiveMapId(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <InteractiveMindMapStage
          src={`${baseUrl}mindmaps/${activeMap.file}`}
          alt={activeMap.caption}
          downloadName={activeMap.file}
          title={activeMap.label}
          subtitle={activeMap.caption}
        />

        <div className="mindmap-caption" style={{ marginTop: '10px', borderRadius: '8px', background: '#ffffff', border: '1px solid var(--color-rule)', padding: '10px 14px' }}>
          <span>{activeMap.caption}</span>
          {activeMap.chapterId !== 'all' && (
            <div className="mock-pager">
              <button
                type="button"
                className="btn btn--quiet btn--sm"
                onClick={() => onJumpToChapterCards(activeMap.chapterId)}
              >
                <BookOpen size={13} aria-hidden="true" />
                本章考点精读
              </button>
              <button
                type="button"
                className="btn btn--quiet btn--sm"
                onClick={() => onJumpToChapterProblems(activeMap.chapterId)}
              >
                <ClipboardCheck size={13} aria-hidden="true" />
                本章真题精讲
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => onJumpToChapterQuiz(activeMap.chapterId)}
              >
                <Layers size={13} aria-hidden="true" />
                本章在线刷题
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Chapter Blueprint Cards (Ch1-Ch8/9) */}
      <section className="fw-section" aria-label="分章知识框架蓝图">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">二、分章考点蓝图、必背公式与考场避坑清单</h2>
            <p className="fw-section__sub">
              每章一键串联「考纲精读卡 / 真题题型回顾 / 章节刷题 / 原版课件预览 / 教材正文检索」。
            </p>
          </div>
        </div>

        <div className="blueprint-grid">
          {CHAPTER_BLUEPRINTS.map((bp) => {
            const ch = chapters.find((c) => c.id === bp.chapterId);
            const st = chapterStats[bp.chapterId] ?? { cards: 0, problems: 0 };
            return (
              <article key={bp.chapterId} className="blueprint-card">
                <header className="blueprint-card__head">
                  <div>
                    <span className="tag tag--accent">{bp.layerTag}</span>
                    <h3 className="blueprint-card__title">
                      {ch?.num === 8 ? '第 8–9 章 ' : `第 ${ch?.num} 章 `}
                      {ch?.title}
                    </h3>
                  </div>
                  <span className="tag num">
                    {st.cards} 卡 · {st.problems} 精讲
                  </span>
                </header>

                <ul className="blueprint-list">
                  {bp.sections.map((s, idx) => (
                    <li key={idx}>
                      <RichInline text={s} />
                    </li>
                  ))}
                </ul>

                <div className="blueprint-formulas">
                  <div className="blueprint-formulas__label">高频公式与速算结论</div>
                  {bp.formulas.map((f, idx) => (
                    <div key={idx} className="blueprint-formula-line">
                      <RichInline text={f} />
                    </div>
                  ))}
                </div>

                <div className="diff-callout">
                  <strong>真题避坑：</strong>
                  <RichInline text={bp.examTraps} />
                </div>

                <footer className="blueprint-actions">
                  <button
                    type="button"
                    className="btn btn--quiet btn--sm"
                    onClick={() => onJumpToChapterCards(bp.chapterId)}
                  >
                    <BookOpen size={13} aria-hidden="true" />
                    考纲精读
                  </button>
                  {st.problems > 0 && (
                    <button
                      type="button"
                      className="btn btn--quiet btn--sm"
                      onClick={() => onJumpToChapterProblems(bp.chapterId)}
                    >
                      <ClipboardCheck size={13} aria-hidden="true" />
                      真题精讲
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => onJumpToChapterQuiz(bp.chapterId)}
                  >
                    <Layers size={13} aria-hidden="true" />
                    章节刷题
                  </button>
                  <button
                    type="button"
                    className="btn btn--accent-outline btn--sm"
                    onClick={() => onOpenPptRef(bp.pptFile, 1)}
                  >
                    <Presentation size={13} aria-hidden="true" />
                    看课件
                  </button>
                  <button
                    type="button"
                    className="btn btn--quiet btn--sm"
                    onClick={() => onJumpToReaderDoc(bp.textbookDoc, false)}
                  >
                    <Search size={13} aria-hidden="true" />
                    查教材
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Reference Comparison Tables */}
      <section className="fw-section" aria-label="核心结构与排序复杂度速查表">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">三、数据结构选型与八大排序复杂度速查表</h2>
            <p className="fw-section__sub">考前 3 分钟必背：存储结构对比 + 内部排序时空复杂度与稳定性对照。</p>
          </div>
        </div>

        <div className="exam-table-scroll">
          <table className="bundle-table">
            <thead>
              <tr>
                <th>数据结构</th>
                <th>逻辑关系</th>
                <th>典型存储与密度</th>
                <th>访问效率</th>
                <th>增删 / 关键算法复杂度</th>
                <th>高频考场应用</th>
              </tr>
            </thead>
            <tbody>
              {STRUCTURE_COMPARE_ROWS.map((r) => (
                <tr key={r.struct}>
                  <td><strong>{r.struct}</strong></td>
                  <td>{r.relation}</td>
                  <td>{r.storage}</td>
                  <td><code>{r.access}</code></td>
                  <td><code>{r.mutate}</code></td>
                  <td>{r.examUse}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="exam-table-scroll" style={{ marginTop: 'var(--space-md)' }}>
          <table className="bundle-table">
            <thead>
              <tr>
                <th>内部排序算法</th>
                <th>平均时间</th>
                <th>最好时间</th>
                <th>最坏时间</th>
                <th>辅助空间</th>
                <th>稳定性</th>
                <th>关键考点</th>
              </tr>
            </thead>
            <tbody>
              {SORT_COMPARE_ROWS.map((r) => (
                <tr key={r.name}>
                  <td><strong>{r.name}</strong></td>
                  <td><code>{r.avg}</code></td>
                  <td><code>{r.best}</code></td>
                  <td><code>{r.worst}</code></td>
                  <td><code>{r.space}</code></td>
                  <td>
                    <span className={r.stable === '稳定' ? 'tag tag--ok' : 'tag tag--warn'}>
                      {r.stable}
                    </span>
                  </td>
                  <td>{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 4: Full Course Materials Archive */}
      <section className="fw-section" aria-label="全套课程资料档案库">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">四、全套课程与 MOOC 讲义资料中心（支持站内预览与原件下载）</h2>
            <p className="fw-section__sub">
              公开托管本地全部课件、真题、作业 PDF、8 张真题原图、9 份教材 Word，以及西北大学 MOOC 第 15/21 次开课全部 73 份原版讲义（9 份分章 PDF 合集 + 讲义与习题汇总 Word），手机/电脑免下载直接翻页预览。
            </p>
          </div>
          {manifest && (
            <span className="tag num">
              共 {manifest.totalFiles} 份 · {manifest.totalSizeMB} MB
            </span>
          )}
        </div>

        {manifestLoading && (
          <div className="state-panel">正在读取资料总清单…</div>
        )}
        {manifestError && (
          <div className="state-panel state-panel--error">
            <p>资料清单加载失败：{manifestError}</p>
            <button type="button" className="btn btn--quiet btn--sm" onClick={onRetryManifest}>
              重试加载
            </button>
          </div>
        )}

        {manifest && (
          <>
            <div className="filter-bar">
              <div className="chapter-tabs" role="group" aria-label="按资料类型筛选">
                <button
                  type="button"
                  className="chapter-chip"
                  aria-pressed={matCategory === 'all'}
                  onClick={() => setMatCategory('all')}
                >
                  全部（{manifest.totalFiles}）
                </button>
                {categories.map(([cat, cnt]) => (
                  <button
                    key={cat}
                    type="button"
                    className="chapter-chip"
                    aria-pressed={matCategory === cat}
                    onClick={() => setMatCategory(cat)}
                  >
                    {cat}（{cnt}）
                  </button>
                ))}
              </div>
              <input
                type="search"
                className="text-input"
                style={{ maxWidth: '240px' }}
                placeholder="筛选文件名或关键词…"
                value={matQuery}
                onChange={(e) => setMatQuery(e.target.value)}
              />
            </div>

            <div className="materials-grid">
              {filteredFiles.map((f) => {
                const isImg = f.ext === 'png' || f.ext === 'jpg';
                const isPpt = f.ext === 'ppt' || f.ext === 'pptx';
                const isDocx = f.ext === 'docx';
                const isPdf = f.ext === 'pdf';
                const docKeyMap: Record<string, string> = {
                  'exam-654': 'exam654',
                  'exam-592-pdf': 'exam592',
                  'hw1-pdf': 'hw1',
                  'hw2-pdf': 'hw2',
                  'mooc-ch01': 'mooc-ch01',
                  'mooc-ch02': 'mooc-ch02',
                  'mooc-ch03': 'mooc-ch03',
                  'mooc-ch04': 'mooc-ch04',
                  'mooc-ch05': 'mooc-ch05',
                  'mooc-ch06': 'mooc-ch06',
                  'mooc-ch07': 'mooc-ch07',
                  'mooc-ch08': 'mooc-ch08',
                  'mooc-ch09': 'mooc-ch09',
                };
                return (
                  <article key={f.id} className="material-card">
                    <div className="material-card__top">
                      <span className="tag tag--accent">{f.category}</span>
                      <span className="tag num">
                        {f.ext.toUpperCase()} · {f.sizeLabel}
                      </span>
                    </div>
                    <h3 className="material-card__title">{f.title}</h3>
                    <p className="material-card__file">{f.fileName}</p>
                    <p className="material-card__note">{f.note}</p>
                    <div className="material-card__actions">
                      {isPpt && f.previewPdfUrl && (
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => {
                            const cleanName = f.urlPath.split('/').pop() ?? '';
                            onOpenPptRef(cleanName, 1);
                          }}
                        >
                          <Presentation size={13} aria-hidden="true" />
                          在线预览（{f.pages}页）
                        </button>
                      )}
                      {isPdf && f.previewPdfUrl && (
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() =>
                            onOpenPdf({
                              kind: 'pdf',
                              pdfUrl: f.previewPdfUrl!,
                              title: f.title,
                              subtitle: f.fileName,
                              pageNum: 1,
                              totalPages: f.pages,
                              downloadUrl: f.urlPath,
                              downloadName: f.fileName,
                              docKey: docKeyMap[f.id],
                            })
                          }
                        >
                          <FileText size={13} aria-hidden="true" />
                          站内翻页（{f.pages}页）
                        </button>
                      )}
                      {isDocx && f.indexed && (
                        <button
                          type="button"
                          className="btn btn--accent-outline btn--sm"
                          onClick={() => onJumpToReaderDoc(f.fileName, false)}
                        >
                          <Search size={13} aria-hidden="true" />
                          全文检索
                        </button>
                      )}
                      {isImg && (
                        <button
                          type="button"
                          className="btn btn--accent-outline btn--sm"
                          onClick={() => setPreviewImgUrl({ url: `${baseUrl}${f.urlPath}`, title: f.title })}
                        >
                          <ImageIcon size={13} aria-hidden="true" />
                          查看大图
                        </button>
                      )}
                      <a
                        className="btn btn--quiet btn--sm"
                        href={`${baseUrl}${f.urlPath}`}
                        download={f.fileName}
                      >
                        <Download size={13} aria-hidden="true" />
                        下载原件
                      </a>
                      {(isPdf || isImg) && (
                        <a
                          className="btn btn--quiet btn--sm"
                          href={`${baseUrl}${f.urlPath}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Simple Lightbox for original Exam 592 PNGs */}
      {previewImgUrl && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={previewImgUrl.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewImgUrl(null);
          }}
        >
          <div className="drawer-panel drawer-panel--wide">
            <header className="drawer-header">
              <h2 className="study-block__title">{previewImgUrl.title}</h2>
              <button
                type="button"
                className="btn btn--quiet btn--sm"
                onClick={() => setPreviewImgUrl(null)}
              >
                关闭
              </button>
            </header>
            <div className="drawer-body">
              <img
                src={previewImgUrl.url}
                alt={previewImgUrl.title}
                style={{ width: '100%', height: 'auto', border: '1px solid var(--color-rule)' }}
              />
              <div style={{ marginTop: 'var(--space-md)', display: 'flex', gap: 'var(--space-xs)' }}>
                <a className="btn btn--primary btn--sm" href={previewImgUrl.url} download>
                  <Download size={14} aria-hidden="true" />
                  下载该原图
                </a>
                <button
                  type="button"
                  className="btn btn--accent-outline btn--sm"
                  onClick={() => {
                    setPreviewImgUrl(null);
                    onJumpToPaper(2);
                  }}
                >
                  去刷 A 卷 592 配套题目
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
