import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Download,
  ExternalLink,
  FileArchive,
  FileText,
  Image as ImageIcon,
  Layers,
  Lock,
  Network,
  Play,
  Presentation,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Chapter,
  ContextDrawerTarget,
  MaterialsManifest,
  MockPracticeState,
  UserAnnotationState,
} from '../types';
import type { StudyCardSummary, StudyProblemSummary } from '../data/studyIndex.generated';
import { RENDERED_CHAPTER_BLUEPRINTS } from '../data/blueprintHtml.generated';
import { formatRelativeTime } from '../utils/resumeStore';
import type { ResumeState } from '../utils/resumeStore';
import { stripMarkdownPlain } from '../utils/markdownPlain';
import { InteractiveMindMapStage } from './InteractiveMindMapStage';
import { EmptyState, ScrollStrip, SkeletonCards, UsageTipPopover } from './UiPrimitives';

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
  cardIndex: StudyCardSummary[];
  problemIndex: StudyProblemSummary[];
  userState: UserAnnotationState;
  mockPractice: MockPracticeState;
  resumeState: ResumeState;
  dueSrsCount: number;
  inWeChat: boolean;
  manifest: MaterialsManifest | null;
  manifestLoading: boolean;
  manifestError: string | null;
  onRetryManifest: () => void;
  onClearResume: () => void;
  onExportNotesMd: () => void;
  onSwitchView: (view: 'framework' | 'knowledge' | 'problems' | 'mockbank' | 'reader') => void;
  onJumpToCard: (cardId: string) => void;
  onJumpToProblem: (problemId: string) => void;
  onJumpToChapterCards: (chapterId: string) => void;
  onJumpToChapterProblems: (chapterId: string) => void;
  onJumpToChapterQuiz: (chapterId: string) => void;
  onJumpToPaper: (paperId: number, questionIdx?: number) => void;
  onJumpToSrsReview: () => void;
  onJumpToReaderDoc: (docFile: string, isPpt: boolean) => void;
  onOpenPptRef: (docFile: string, slideNum: number) => void;
  onOpenPdf: (target: PdfOpenTarget) => void;
}

export function KnowledgeFramework({
  chapters,
  cardIndex,
  problemIndex,
  userState,
  mockPractice,
  resumeState,
  dueSrsCount,
  inWeChat,
  manifest,
  manifestLoading,
  manifestError,
  onRetryManifest,
  onClearResume,
  onExportNotesMd,
  onSwitchView,
  onJumpToCard,
  onJumpToProblem,
  onJumpToChapterCards,
  onJumpToChapterProblems,
  onJumpToChapterQuiz,
  onJumpToPaper,
  onJumpToSrsReview,
  onJumpToReaderDoc,
  onOpenPptRef,
  onOpenPdf,
}: KnowledgeFrameworkProps) {
  const [activeMapId, setActiveMapId] = useState<string>('overview');
  const [matCategory, setMatCategory] = useState<string>('all');
  const [matQuery, setMatQuery] = useState<string>('');
  const [showCollectionDetails, setShowCollectionDetails] = useState(false);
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
        cards: cardIndex.filter((c) => c.chapterId === ch.id).length,
        problems: problemIndex.filter((p) => p.chapterId === ch.id).length,
      };
    });
    return map;
  }, [chapters, cardIndex, problemIndex]);

  const chapterMasteryRows = useMemo(() => {
    const subs = mockPractice.paperSubmissions;
    const latestQuizAcc = subs.length > 0 ? subs[0].accuracyPct : null;
    const rows = chapters.map((ch) => {
      const chCards = cardIndex.filter((c) => c.chapterId === ch.id);
      let anchorsTotal = 0;
      let anchorsDone = 0;
      for (const c of chCards) {
        anchorsTotal += c.anchorCount;
        for (let idx = 0; idx < c.anchorCount; idx += 1) {
          if (userState.checkedIds[`${c.id}-a-${idx}`]) anchorsDone += 1;
        }
      }
      const cardPct = anchorsTotal > 0 ? Math.round((anchorsDone / anchorsTotal) * 100) : 0;

      const chProbs = problemIndex.filter((p) => p.chapterId === ch.id);
      const probsDone = chProbs.filter((p) => Boolean(userState.solvedProblems[p.id])).length;
      const probPct = chProbs.length > 0 ? Math.round((probsDone / chProbs.length) * 100) : null;

      const chTitleShort = ch.title.slice(0, 2);
      const chSubs = subs.filter(
        (s) =>
          s.paperTitle?.includes(`第${ch.num}章`) ||
          s.paperTitle?.includes(chTitleShort) ||
          s.paperTitle?.toLowerCase().includes(ch.id),
      );
      const quizPct =
        chSubs.length > 0
          ? Math.round(chSubs.reduce((sum, s) => sum + s.accuracyPct, 0) / chSubs.length)
          : null;

      const parts = [cardPct];
      if (probPct !== null) parts.push(probPct);
      if (quizPct !== null) parts.push(quizPct);
      const overallPct = Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
      const started = anchorsDone > 0 || probsDone > 0 || quizPct !== null;

      let weakestKind: 'cards' | 'problems' | 'quiz' = 'cards';
      let weakestLabel = '补强考点卡';
      if (probPct !== null && probPct <= cardPct) {
        weakestKind = 'problems';
        weakestLabel = '练本章真题';
      } else if (quizPct !== null && quizPct < 80) {
        weakestKind = 'quiz';
        weakestLabel = '刷本章客观题';
      } else if (cardPct === 100 && (probPct === null || probPct === 100)) {
        weakestKind = 'quiz';
        weakestLabel = '冲刺章节刷题';
      }

      return {
        ch,
        anchorsDone,
        anchorsTotal,
        cardPct,
        probsDone,
        probsTotal: chProbs.length,
        probPct,
        quizPct: quizPct ?? latestQuizAcc,
        hasDirectQuiz: quizPct !== null,
        started,
        overallPct,
        weakestKind,
        weakestLabel,
      };
    });

    const anyStarted = rows.some((r) => r.started);
    if (anyStarted) {
      return [...rows].sort((a, b) => a.overallPct - b.overallPct || a.ch.num - b.ch.num);
    }
    return rows;
  }, [chapters, cardIndex, problemIndex, userState, mockPractice.paperSubmissions]);

  const hasAnyMasteryData = useMemo(
    () => chapterMasteryRows.some((r) => r.started),
    [chapterMasteryRows],
  );

  const hasResume = Boolean(
    resumeState.knowledgeCardId || resumeState.problemId || resumeState.paperId || dueSrsCount > 0,
  );
  const resumeRelTime = formatRelativeTime(resumeState.updatedAt);

  return (
    <div className="framework-page">
      {/* Print-only A4 Header for Open-Book A卷592 */}
      <header className="print-only-header">
        <h1>广工《算法与数据结构》开卷速查纸（A4 双栏打印版）</h1>
        <p>覆盖第 1–9 章高频公式、真题避坑、数据结构选型与八大内部排序复杂度 · 数据结构工作台</p>
      </header>

      {/* Hero Panel */}
      <section className="hero-panel no-print" aria-label="数据结构复习总览">
        <div className="hero-panel__top">
          <div className="hero-panel__copy">
            <div className="hero-panel__eyebrow">
              <span className="badge badge--accent">广工《算法与数据结构》期末备考工作台</span>
              <div className="btn-group">
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => window.print()}
                  title="将 8 章高频公式、真题避坑与两张速查表排成 A4 双栏黑白打印版（适合 A卷592 开卷考场）"
                >
                  <Printer size={14} aria-hidden="true" />
                  <span>打印 A4 速查纸</span>
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={onExportNotesMd}
                  title="汇总导出所有考点个人笔记、已掌握打卡与错题本（Markdown）"
                >
                  <FileText size={14} aria-hidden="true" />
                  <span>导出我的笔记</span>
                </button>
                <UsageTipPopover
                  label="使用说明"
                  summary="本页集成 9 张无损矢量思维导图、8 章考点蓝图、核心速查表与 41 份原始资料；顶部导航或 Ctrl/⌘ K 可直达考点精读、真题精讲、1,074 题在线刷题（含 9 份 PPT 全量例题习题）与全文检索，按 ? 查看快捷键。"
                />
              </div>
            </div>
            <h1 className="hero-panel__title">导图与资料总览</h1>
            <p className="hero-panel__lead">
              一站汇聚课程课件、两套广工 A 卷真题、西北大学 MOOC 全套讲义与 1,074 道在线刷题库（含 9 份本地 PPT 全量例题、原题配图与解答）。
            </p>
            <button
              type="button"
              className="btn btn--ghost btn--xs hero-expander-btn"
              aria-expanded={showCollectionDetails}
              onClick={() => setShowCollectionDetails((v) => !v)}
            >
              <span>{showCollectionDetails ? '收起收录详情' : '查看收录详情'}</span>
              <ChevronDown
                size={14}
                aria-hidden="true"
                style={{
                  transform: showCollectionDetails ? 'rotate(180deg)' : 'none',
                  transition: 'transform 160ms var(--ease-out)',
                }}
              />
            </button>
            {showCollectionDetails && (
              <p className="hero-panel__details">
                完整收录本地全部 30 份课程原件（9 份 2025 课堂与总复习 PPT 共 980 页，已逐页提取全部 225 道例题、思考题、课堂习题与 284 张高清题干/解答配图；2022–2023 两套广工 A 卷真题、两次作业 419 题、9 份教材 Word）以及中国大学 MOOC 西北大学《数据结构》第 15/21 次开课 100% 全套资源：73 份原版讲义（322 页）、期末考试 30 题（150 分）、全部 8/8 套单元测验 110 题（含官方标答）及 63 个随堂测验 185 题，配套 9 张 R 矢量思维导图、26 道真题精讲与 30 套 1,074 题循环刷题程序。
              </p>
            )}
          </div>
        </div>

        <div className="kpi-grid" aria-label="资料统计">
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--accent" aria-hidden="true">
              <Network size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">9</span>
              <span className="kpi-tile__label">矢量思维导图</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--success" aria-hidden="true">
              <Layers size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">1,074</span>
              <span className="kpi-tile__label">题库总题（675 自动判分）</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--info" aria-hidden="true">
              <Presentation size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">1,302</span>
              <span className="kpi-tile__label">页课件与讲义</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--warn" aria-hidden="true">
              <FileArchive size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">{manifest?.totalFiles ?? 41}</span>
              <span className="kpi-tile__label">份可查可下资料</span>
            </div>
          </div>
        </div>
      </section>

      {/* Continue Learning (继续学习) Strip */}
      {hasResume && (
        <section className="resume-strip no-print" aria-label="继续上次学习">
          <div className="resume-strip__head">
            <Clock size={15} aria-hidden="true" />
            <strong>继续学习</strong>
            {resumeRelTime && <span className="resume-strip__time">{resumeRelTime}</span>}
          </div>
          <div className="resume-strip__actions">
            {dueSrsCount > 0 && (
              <button type="button" className="btn btn--primary btn--sm" onClick={onJumpToSrsReview}>
                <Play size={13} aria-hidden="true" />
                <span>今日错题待复习（{dueSrsCount} 题）</span>
              </button>
            )}
            {resumeState.paperId && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onJumpToPaper(resumeState.paperId!, resumeState.questionIdx)}
              >
                <Layers size={13} aria-hidden="true" />
                <span>
                  续刷：{resumeState.paperTitle?.slice(0, 14) ?? `套卷 ${resumeState.paperId}`} 第{' '}
                  {(resumeState.questionIdx ?? 0) + 1} 题
                  {resumeState.paperUpdatedAt
                    ? ` · ${formatRelativeTime(resumeState.paperUpdatedAt)}`
                    : ''}
                </span>
              </button>
            )}
            {resumeState.problemId && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onJumpToProblem(resumeState.problemId!)}
              >
                <ClipboardCheck size={13} aria-hidden="true" />
                <span>
                  续看真题：{stripMarkdownPlain(resumeState.problemTitle ?? '').slice(0, 14)}
                  {resumeState.problemUpdatedAt
                    ? ` · ${formatRelativeTime(resumeState.problemUpdatedAt)}`
                    : ''}
                </span>
              </button>
            )}
            {resumeState.knowledgeCardId && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onJumpToCard(resumeState.knowledgeCardId!)}
              >
                <BookOpen size={13} aria-hidden="true" />
                <span>
                  续读考点：{stripMarkdownPlain(resumeState.knowledgeCardTitle ?? '').slice(0, 14)}
                  {resumeState.knowledgeCardUpdatedAt
                    ? ` · ${formatRelativeTime(resumeState.knowledgeCardUpdatedAt)}`
                    : ''}
                </span>
              </button>
            )}
            {(resumeState.paperId || resumeState.problemId || resumeState.knowledgeCardId) && (
              <button
                type="button"
                className="btn btn--ghost btn--xs"
                onClick={onClearResume}
                title="清除最近学习记录"
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>清除</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* 4 Balanced Module Entry Cards (h3 titles, no redundant self-link card) */}
      <section className="module-grid no-print" aria-label="四大工作区模块入口">
        <a
          href="?view=knowledge"
          className="module-card"
          onClick={(e) => {
            e.preventDefault();
            onSwitchView('knowledge');
          }}
        >
          <div className="module-card__top">
            <span className="module-card__icon">
              <BookOpen size={18} aria-hidden="true" />
            </span>
            <span className="badge num">24 卡 · 216 处勾书</span>
          </div>
          <h3 className="module-card__title">考点精读 · 勾教材</h3>
          <p className="module-card__desc">全书第 1–9 章 P1–P357 金橙高亮勾画、书旁批注与逐页带过</p>
          <span className="module-card__go">
            开始勾教材 <ArrowRight size={14} aria-hidden="true" />
          </span>
        </a>

        <a
          href="?view=problems"
          className="module-card"
          onClick={(e) => {
            e.preventDefault();
            onSwitchView('problems');
          }}
        >
          <div className="module-card__top">
            <span className="module-card__icon">
              <ClipboardCheck size={18} aria-hidden="true" />
            </span>
            <span className="badge num">26 道 A 卷</span>
          </div>
          <h3 className="module-card__title">真题精讲</h3>
          <p className="module-card__desc">分步解题演练、交互图解、逐项排除与满分答案</p>
          <span className="module-card__go">
            看真题精讲 <ArrowRight size={14} aria-hidden="true" />
          </span>
        </a>

        <a
          href="?view=mockbank"
          className="module-card"
          onClick={(e) => {
            e.preventDefault();
            onSwitchView('mockbank');
          }}
        >
          <div className="module-card__top">
            <span className="module-card__icon">
              <Layers size={18} aria-hidden="true" />
            </span>
            <span className="badge num">30 卷 · 1,074 题</span>
          </div>
          <h3 className="module-card__title">在线刷题</h3>
          <p className="module-card__desc">即时判分、模考计时、错题间隔复习与走势图</p>
          <span className="module-card__go">
            开始刷题 <ArrowRight size={14} aria-hidden="true" />
          </span>
        </a>

        <a
          href="?view=reader"
          className="module-card"
          onClick={(e) => {
            e.preventDefault();
            onSwitchView('reader');
          }}
        >
          <div className="module-card__top">
            <span className="module-card__icon">
              <Search size={18} aria-hidden="true" />
            </span>
            <span className="badge num">18,179 单元</span>
          </div>
          <h3 className="module-card__title">全文检索</h3>
          <p className="module-card__desc">秒搜 9 册教材 Word、980 页 PPT 与 375 页 PDF</p>
          <span className="module-card__go">
            打开检索 <ArrowRight size={14} aria-hidden="true" />
          </span>
        </a>
      </section>

      {/* Quick Start Shortcuts + Resource Links */}
      <section className="quick-start-panel no-print" aria-label="快速开始">
        <div className="quick-start-panel__head">
          <h2 className="section-label">快速开始</h2>
          <span className="section-hint">一键进入高频真题与官方标答测验</span>
        </div>

        <div className="shortcut-grid">
          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(1)}>
            <div className="shortcut-card__top">
              <span className="badge badge--accent">广工 A 卷</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">2022–2023 A卷闭卷（654）</strong>
            <span className="shortcut-card__meta num">26 题 · 单选 / 填空 / 综合应用</span>
          </button>

          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(2)}>
            <div className="shortcut-card__top">
              <span className="badge badge--accent">广工 A 卷</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">2022–2023 A卷开卷（592）</strong>
            <span className="shortcut-card__meta num">30 题 · 填空 / 代码 / 计算 / 设计</span>
          </button>

          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(14)}>
            <div className="shortcut-card__top">
              <span className="badge badge--success">MOOC 期末</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">西北大学 MOOC 期末考试</strong>
            <span className="shortcut-card__meta num">30 题 · 150 分 · 自动判分</span>
          </button>

          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(15)}>
            <div className="shortcut-card__top">
              <span className="badge badge--success">官方标答</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">MOOC 全部 8 套单元测验</strong>
            <span className="shortcut-card__meta num">110 题 · Ch1–Ch9 含平台解析</span>
          </button>
        </div>

        <div className="quick-resources-row" aria-label="常用原件直达">
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => onSwitchView('knowledge')}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>金橙色带过教材（P1–P357 · 216 处）</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onJumpToPaper(23)}
          >
            <Layers size={14} aria-hidden="true" />
            <span>课堂 PPT 例题习题刷题（8 套 · 225 题）</span>
          </button>
          <a
            className="btn btn--secondary btn--sm"
            href={`${baseUrl}materials/mooc-nwu/nwu-mooc-handouts-and-quizzes.docx`}
            download="西北大学MOOC_数据结构_第15与21次开课讲义与习题汇总.docx"
          >
            <Download size={14} aria-hidden="true" />
            <span>MOOC 讲义 Word 下载</span>
          </a>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onOpenPptRef('final-review.pptx', 1)}
          >
            <Presentation size={14} aria-hidden="true" />
            <span>总复习 PPT 在线翻阅（126页）</span>
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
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
            <span>A卷654 原卷 PDF</span>
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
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
            <span>A卷592 原卷 PDF</span>
          </button>
        </div>
      </section>

      {/* Section 1: 9 R Vector SVG Mind Maps with Native ViewBox Zoom */}
      <section id="mindmap-section" className="fw-section no-print" aria-label="全书与分章矢量思维导图">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">全书与分章矢量思维导图</h2>
            <p className="fw-section__sub">
              9 张纯矢量 SVG，滚轮缩放至 800% 依然锐利，支持拖拽平移、双击定点放大与全屏查看。
            </p>
          </div>
          <span className="badge badge--accent num">9 张纯矢量 SVG</span>
        </div>

        <ScrollStrip role="tablist" ariaLabel="切换思维导图" className="fw-strip">
          {MIND_MAPS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              className={activeMapId === m.id ? 'chip chip--active' : 'chip'}
              aria-selected={activeMapId === m.id}
              onClick={() => setActiveMapId(m.id)}
            >
              {m.label}
            </button>
          ))}
        </ScrollStrip>

        <InteractiveMindMapStage
          src={`${baseUrl}mindmaps/${activeMap.file}`}
          alt={activeMap.caption}
          downloadName={activeMap.file}
          title={activeMap.label}
          subtitle={activeMap.caption}
        />

        <div className="mindmap-caption">
          <span>{activeMap.caption}</span>
          {activeMap.chapterId !== 'all' && (
            <div className="btn-group">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => onJumpToChapterCards(activeMap.chapterId)}
              >
                <BookOpen size={14} aria-hidden="true" />
                <span>本章精读</span>
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => onJumpToChapterProblems(activeMap.chapterId)}
              >
                <ClipboardCheck size={14} aria-hidden="true" />
                <span>本章真题</span>
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => onJumpToChapterQuiz(activeMap.chapterId)}
              >
                <Layers size={14} aria-hidden="true" />
                <span>本章刷题</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Chapter Mastery Map (各章掌握热力图) */}
      <section className="fw-section no-print" aria-label="各章掌握度分布">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">各章掌握热力图</h2>
            <p className="fw-section__sub">
              {hasAnyMasteryData
                ? '已按薄弱程度从低到高排序，优先攻克排在最前的章节。'
                : '尚未记录复习进度，推荐先从第 1 章考点卡起步，或直接刷一套广工 A 卷摸底。'}
            </p>
          </div>
          {!hasAnyMasteryData && (
            <div className="btn-group">
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => onJumpToChapterCards('ch1')}
              >
                <span>从第 1 章考点卡开始</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onJumpToPaper(1)}
              >
                <span>先刷 A卷654 摸底</span>
              </button>
            </div>
          )}
        </div>

        <div className="mastery-map">
          {chapterMasteryRows.map((row, idx) => {
            const tone = !row.started
              ? 'mastery-row__pct--idle'
              : row.overallPct >= 80
                ? 'mastery-row__pct--ok'
                : row.overallPct >= 40
                  ? 'mastery-row__pct--mid'
                  : 'mastery-row__pct--low';
            const isPriorityWeak = hasAnyMasteryData && idx === 0 && row.overallPct < 80;
            return (
              <div key={row.ch.id} className="mastery-row">
                <div className="mastery-row__name">
                  <div className="mastery-row__title-line">
                    <strong>
                      {row.ch.num === 8 ? '第8–9章' : `第${row.ch.num}章`} {row.ch.title}
                    </strong>
                    {isPriorityWeak && <span className="badge badge--warning">优先补强</span>}
                  </div>
                  <span className="mastery-row__stats num">
                    考点 {row.anchorsDone}/{row.anchorsTotal}
                    {row.probsTotal > 0 ? ` · 真题 ${row.probsDone}/${row.probsTotal}` : ''}
                    {row.hasDirectQuiz && row.quizPct !== null ? ` · 刷题 ${row.quizPct}%` : ''}
                  </span>
                </div>
                <div className="mastery-row__bar-wrap">
                  <div className="mini-progress mini-progress--md">
                    <span
                      className={`mini-progress__fill ${tone}`}
                      style={{ width: row.started ? `${Math.max(4, row.overallPct)}%` : '0%' }}
                    />
                  </div>
                  <span className={`mastery-row__pct num ${tone}`}>
                    {row.started ? `${row.overallPct}%` : '未开始'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--secondary btn--xs"
                  onClick={() => {
                    if (!row.started) onJumpToChapterCards(row.ch.id);
                    else if (row.weakestKind === 'cards') onJumpToChapterCards(row.ch.id);
                    else if (row.weakestKind === 'problems') onJumpToChapterProblems(row.ch.id);
                    else onJumpToChapterQuiz(row.ch.id);
                  }}
                >
                  <span>{row.started ? row.weakestLabel : '开始本章'}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Chapter Blueprint Cards (2-column grid, build-time pre-rendered KaTeX, printable A4) */}
      <section className="fw-section print-section" aria-label="分章知识框架蓝图">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">分章考点蓝图与高频公式</h2>
            <p className="fw-section__sub">
              每章汇总核心考点、必背公式与真题避坑，一键联动精读、真题、刷题、课件与教材。
            </p>
          </div>
        </div>

        <div className="blueprint-grid">
          {RENDERED_CHAPTER_BLUEPRINTS.map((bp) => {
            const ch = chapters.find((c) => c.id === bp.chapterId);
            const st = chapterStats[bp.chapterId] ?? { cards: 0, problems: 0 };
            return (
              <article key={bp.chapterId} className="blueprint-card">
                <header className="blueprint-card__head">
                  <div className="blueprint-card__title-group">
                    <span className="blueprint-card__eyebrow">{bp.layerTag}</span>
                    <h3 className="blueprint-card__title">
                      {ch?.num === 8 ? '第 8–9 章 ' : `第 ${ch?.num} 章 `}
                      {ch?.title}
                    </h3>
                  </div>
                  <span className="badge num">
                    {st.cards} 卡 · {st.problems} 精讲
                  </span>
                </header>

                <ul className="blueprint-list">
                  {bp.sectionsHtml.map((html, idx) => (
                    <li key={idx} dangerouslySetInnerHTML={{ __html: html }} />
                  ))}
                </ul>

                <div className="blueprint-formulas">
                  <div className="blueprint-formulas__label">高频公式与速算结论</div>
                  {bp.formulasHtml.map((html, idx) => (
                    <div
                      key={idx}
                      className="blueprint-formula-line"
                      dangerouslySetInnerHTML={{ __html: html }}
                    />
                  ))}
                </div>

                <div className="callout callout--warning">
                  <AlertTriangle size={15} className="callout__icon" aria-hidden="true" />
                  <div className="callout__body">
                    <strong>真题避坑：</strong>
                    <span dangerouslySetInnerHTML={{ __html: bp.examTrapsHtml }} />
                  </div>
                </div>

                <footer className="blueprint-actions">
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs"
                    onClick={() => onJumpToChapterCards(bp.chapterId)}
                  >
                    <BookOpen size={13} aria-hidden="true" />
                    <span>考纲精读</span>
                  </button>
                  {st.problems > 0 && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--xs"
                      onClick={() => onJumpToChapterProblems(bp.chapterId)}
                    >
                      <ClipboardCheck size={13} aria-hidden="true" />
                      <span>真题精讲</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs btn--ghost-accent"
                    onClick={() => onJumpToChapterQuiz(bp.chapterId)}
                  >
                    <Layers size={13} aria-hidden="true" />
                    <span>章节刷题</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs"
                    onClick={() => onOpenPptRef(bp.pptFile, 1)}
                  >
                    <Presentation size={13} aria-hidden="true" />
                    <span>看课件</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs"
                    onClick={() => onJumpToReaderDoc(bp.textbookDoc, false)}
                  >
                    <Search size={13} aria-hidden="true" />
                    <span>查教材</span>
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Reference Cheat-Sheet Tables (printable A4) */}
      <section className="fw-section print-section" aria-label="核心结构与排序复杂度速查表">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">数据结构选型与排序速查表</h2>
            <p className="fw-section__sub">考前 3 分钟速览：存储特性对比与八大内部排序复杂度。</p>
          </div>
          <button
            type="button"
            className="btn btn--secondary btn--sm no-print"
            onClick={() => window.print()}
          >
            <Printer size={14} aria-hidden="true" />
            <span>打印 A4 速查纸</span>
          </button>
        </div>

        <div className="table-card">
          <div className="table-card__head">
            <h3>数据结构选型对比</h3>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>数据结构</th>
                  <th>逻辑关系</th>
                  <th>典型存储与密度</th>
                  <th>访问效率</th>
                  <th>增删 / 关键算法</th>
                  <th>高频考场应用</th>
                </tr>
              </thead>
              <tbody>
                {STRUCTURE_COMPARE_ROWS.map((r) => (
                  <tr key={r.struct}>
                    <td>
                      <strong>{r.struct}</strong>
                    </td>
                    <td>{r.relation}</td>
                    <td>{r.storage}</td>
                    <td>
                      <code className="inline-code">{r.access}</code>
                    </td>
                    <td>
                      <code className="inline-code">{r.mutate}</code>
                    </td>
                    <td>{r.examUse}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="table-card" style={{ marginTop: 'var(--space-5)' }}>
          <div className="table-card__head">
            <h3>内部排序复杂度与稳定性</h3>
          </div>
          <div className="table-scroll">
            <table className="data-table">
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
                    <td>
                      <strong>{r.name}</strong>
                    </td>
                    <td>
                      <code className="inline-code num">{r.avg}</code>
                    </td>
                    <td>
                      <code className="inline-code num">{r.best}</code>
                    </td>
                    <td>
                      <code className="inline-code num">{r.worst}</code>
                    </td>
                    <td>
                      <code className="inline-code num">{r.space}</code>
                    </td>
                    <td>
                      <span
                        className={
                          r.stable === '稳定' ? 'badge badge--success' : 'badge badge--error'
                        }
                      >
                        {r.stable}
                      </span>
                    </td>
                    <td>{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 4: Full Course Materials Center */}
      <section className="fw-section no-print" aria-label="全套课程资料档案库">
        <div className="fw-section__head">
          <div>
            <h2 className="fw-section__title">资料中心</h2>
            <p className="fw-section__sub">
              全部课件、真题、作业、教材 Word 与 MOOC 讲义均支持站内预览与原件下载。
            </p>
          </div>
          {manifest && (
            <span className="badge badge--accent num">
              {manifest.totalFiles} 份 · {manifest.totalSizeMB} MB
            </span>
          )}
        </div>

        {manifestLoading && <SkeletonCards count={6} label="正在读取资料清单…" />}
        {manifestError && (
          <div className="callout callout--error">
            <AlertTriangle size={16} className="callout__icon" aria-hidden="true" />
            <div className="callout__body">
              <p>资料清单加载失败：{manifestError}</p>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                style={{ marginTop: '8px' }}
                onClick={onRetryManifest}
              >
                重试加载
              </button>
            </div>
          </div>
        )}

        {manifest && (
          <>
            <div className="materials-toolbar">
              <ScrollStrip role="group" ariaLabel="按资料类型筛选" className="materials-toolbar__chips">
                <button
                  type="button"
                  className={matCategory === 'all' ? 'chip chip--active' : 'chip'}
                  aria-pressed={matCategory === 'all'}
                  onClick={() => setMatCategory('all')}
                >
                  全部 <span className="chip__count num">{manifest.totalFiles}</span>
                </button>
                {categories.map(([cat, cnt]) => (
                  <button
                    key={cat}
                    type="button"
                    className={matCategory === cat ? 'chip chip--active' : 'chip'}
                    aria-pressed={matCategory === cat}
                    onClick={() => setMatCategory(cat)}
                  >
                    {cat} <span className="chip__count num">{cnt}</span>
                  </button>
                ))}
              </ScrollStrip>

              <div className="search-field materials-toolbar__search">
                <Search size={15} className="search-field__icon" aria-hidden="true" />
                <input
                  type="search"
                  className="search-field__input"
                  placeholder="筛选文件名或关键词…"
                  value={matQuery}
                  onChange={(e) => setMatQuery(e.target.value)}
                />
                {matQuery && (
                  <button
                    type="button"
                    className="icon-btn icon-btn--xs"
                    aria-label="清空资料筛选词"
                    onClick={() => setMatQuery('')}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {filteredFiles.length === 0 ? (
              <EmptyState
                icon={<FileText size={24} />}
                title="没有找到匹配的资料"
                description="试试切换资料分类或更换文件名关键词。"
                action={
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => {
                      setMatCategory('all');
                      setMatQuery('');
                    }}
                  >
                    重置筛选
                  </button>
                }
              />
            ) : (
              <div className="materials-grid">
                {filteredFiles.map((f) => {
                  const isImg = f.ext === 'png' || f.ext === 'jpg';
                  const isPpt = f.ext === 'ppt' || f.ext === 'pptx';
                  const isDocx = f.ext === 'docx';
                  const isPdf = f.ext === 'pdf';
                  const isEncrypted = /密码|加密/.test(`${f.title} ${f.note}`);
                  const ftClass = isPdf
                    ? 'ft-badge--pdf'
                    : isPpt
                      ? 'ft-badge--ppt'
                      : isDocx
                        ? 'ft-badge--docx'
                        : 'ft-badge--img';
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
                        <div className="material-card__badges">
                          <span className={`ft-badge ${ftClass}`}>{f.ext.toUpperCase()}</span>
                          <span className="badge">{f.category}</span>
                          {isEncrypted && (
                            <span className="badge badge--warning">
                              <Lock size={11} aria-hidden="true" />
                              需课程密码
                            </span>
                          )}
                        </div>
                        <span className="material-card__size num">{f.sizeLabel}</span>
                      </div>

                      <h3 className="material-card__title" title={f.title}>
                        {f.title}
                      </h3>
                      <p className="material-card__file" title={f.fileName}>
                        {f.fileName}
                      </p>
                      <p className="material-card__note" title={f.note}>
                        {f.note}
                      </p>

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
                            <Presentation size={14} aria-hidden="true" />
                            <span>在线预览（{f.pages}页）</span>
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
                            <FileText size={14} aria-hidden="true" />
                            <span>站内翻页（{f.pages}页）</span>
                          </button>
                        )}
                        {isDocx && f.indexed && (
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() => onJumpToReaderDoc(f.fileName, false)}
                          >
                            <Search size={14} aria-hidden="true" />
                            <span>全文检索</span>
                          </button>
                        )}
                        {isImg && (
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() =>
                              setPreviewImgUrl({ url: `${baseUrl}${f.urlPath}`, title: f.title })
                            }
                          >
                            <ImageIcon size={14} aria-hidden="true" />
                            <span>查看大图</span>
                          </button>
                        )}

                        <a
                          className="btn btn--secondary btn--sm"
                          href={`${baseUrl}${f.urlPath}`}
                          download={f.fileName}
                        >
                          <Download size={14} aria-hidden="true" />
                          <span>下载原件</span>
                        </a>
                        {inWeChat && (
                          <span className="wechat-dl-tip">微信内无法下载，请点右上角 ··· 在浏览器打开</span>
                        )}

                        {(isPdf || isImg) && (
                          <a
                            className="icon-btn icon-btn--sm"
                            href={`${baseUrl}${f.urlPath}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`在新窗口打开 ${f.title}`}
                            title="新窗口打开"
                          >
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* Lightbox Modal for Exam 592 original scans */}
      {previewImgUrl && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={previewImgUrl.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewImgUrl(null);
          }}
        >
          <div className="viewer-modal viewer-modal--img">
            <header className="viewer-modal__head">
              <strong className="viewer-modal__title">{previewImgUrl.title}</strong>
              <div className="btn-group">
                <a className="btn btn--secondary btn--sm" href={previewImgUrl.url} download>
                  <Download size={14} aria-hidden="true" />
                  <span>下载原图</span>
                </a>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => {
                    setPreviewImgUrl(null);
                    onJumpToPaper(2);
                  }}
                >
                  <span>去刷 A卷 592</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="关闭大图预览"
                  onClick={() => setPreviewImgUrl(null)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </header>
            <div className="viewer-modal__canvas">
              <img src={previewImgUrl.url} alt={previewImgUrl.title} className="viewer-modal__img" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
