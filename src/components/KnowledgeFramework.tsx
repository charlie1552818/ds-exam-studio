import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Download,
  FileArchive,
  FileText,
  Flame,
  Layers,
  Network,
  Play,
  Presentation,
  Printer,
  Search,
  Sigma,
  Target,
  Trash2,
  Zap,
} from 'lucide-react';
import type {
  Chapter,
  ContextDrawerTarget,
  MaterialsManifest,
  MockPracticeState,
  UserAnnotationState,
} from '../types';
import type { StudyCardSummary, StudyProblemSummary } from '../data/studyIndex.generated';
import { MIND_MAP_HOTSPOTS } from '../data/mindMapLinks.generated';
import type { CramCategoryId } from '../data/examCramData';
import type { MindMapHotspot } from '../data/mindMapLinks.generated';
import {
  RENDERED_CHAPTER_BLUEPRINTS,
  RENDERED_SORT_COMPARE_ROWS,
  RENDERED_STRUCTURE_COMPARE_ROWS,
} from '../data/blueprintHtml.generated';
import { formatRelativeTime } from '../utils/resumeStore';
import type { ResumeState } from '../utils/resumeStore';
import { stripMarkdownPlain } from '../utils/markdownPlain';
import { InteractiveMindMapStage } from './InteractiveMindMapStage';
import { ScrollStrip, UsageTipPopover } from './UiPrimitives';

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

interface KnowledgeFrameworkProps {
  chapters: Chapter[];
  cardIndex: StudyCardSummary[];
  problemIndex: StudyProblemSummary[];
  userState: UserAnnotationState;
  mockPractice: MockPracticeState;
  resumeState: ResumeState;
  dueSrsCount: number;
  manifest: MaterialsManifest | null;
  initialMindMapId?: string;
  mindMapReturnNonce?: number;
  onClearResume: () => void;
  onExportNotesMd: () => void;
  onSwitchView: (
    view: 'framework' | 'knowledge' | 'formulas' | 'cram' | 'problems' | 'mockbank' | 'reader',
  ) => void;
  onOpenFormulasView: (sub: 'topics' | 'formulas', topicId?: string) => void;
  onOpenCramView: (cat?: 'all' | CramCategoryId) => void;
  cramMemorizedCount: number;
  cramTotalCount: number;
  onLaunchTreeGraph65: () => void;
  onJumpToCard: (cardId: string) => void;
  onJumpToProblem: (problemId: string) => void;
  onJumpToChapterCards: (chapterId: string) => void;
  onJumpToChapterProblems: (chapterId: string) => void;
  onJumpToChapterQuiz: (chapterId: string) => void;
  onJumpToPaper: (paperId: number, questionIdx?: number) => void;
  onJumpToSrsReview: () => void;
  onJumpToReaderDoc: (docFile: string, isPpt: boolean) => void;
  onJumpToMaterials: () => void;
  onJumpToTeacherPicked: () => void;
  onJumpToTopicPractice: (topicId?: string) => void;
  onSelectMindMapNode: (hotspot: MindMapHotspot) => void;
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
  manifest,
  initialMindMapId,
  mindMapReturnNonce,
  onClearResume,
  onExportNotesMd,
  onSwitchView,
  onOpenFormulasView,
  onOpenCramView,
  cramMemorizedCount,
  cramTotalCount,
  onLaunchTreeGraph65,
  onJumpToCard,
  onJumpToProblem,
  onJumpToChapterCards,
  onJumpToChapterProblems,
  onJumpToChapterQuiz,
  onJumpToPaper,
  onJumpToSrsReview,
  onJumpToReaderDoc,
  onJumpToMaterials,
  onJumpToTeacherPicked,
  onJumpToTopicPractice,
  onSelectMindMapNode,
  onOpenPptRef,
  onOpenPdf,
}: KnowledgeFrameworkProps) {
  const [activeMapId, setActiveMapId] = useState<string>(() => {
    if (!initialMindMapId) return 'overview';
    return initialMindMapId === 'ch8-9' ? 'ch8' : initialMindMapId;
  });
  const [showCollectionDetails, setShowCollectionDetails] = useState(false);
  const baseUrl = import.meta.env.BASE_URL;

  useEffect(() => {
    if (!mindMapReturnNonce) return;
    if (initialMindMapId) {
      setActiveMapId(initialMindMapId === 'ch8-9' ? 'ch8' : initialMindMapId);
    }
    window.setTimeout(() => {
      document.getElementById('mindmap-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, [initialMindMapId, mindMapReturnNonce]);

  const activeMap = MIND_MAPS.find((m) => m.id === activeMapId) ?? MIND_MAPS[0];
  const activeHotspots = useMemo(() => {
    const key = activeMap.file.replace('-mindmap.svg', '');
    return MIND_MAP_HOTSPOTS[key] ?? [];
  }, [activeMap.file]);
  const totalBookHighlights = useMemo(
    () => cardIndex.reduce((acc, c) => acc + c.anchorCount, 0),
    [cardIndex],
  );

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

      {/* Hero Panel (Suncoast Coastal Stationery Card + Colorful KPI Strip) */}
      <section className="hero-panel no-print" aria-label="数据结构复习总览">
        <div className="hero-panel__top hero-panel__note">
          <span className="hero-panel__tape" aria-hidden="true" />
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
                  summary="集成 9 张可点框格的无损矢量思维导图（点击任意节点直达对应教材金橙高亮批注）、8 章考点蓝图与核心速查表；48 份原始资料中心（含广工 2022A/2021B/2019秋真题、2025 全书作业、2024 复习课件与 2026 随堂笔记合集）已并入「检索与资料」板块。顶部导航或 Ctrl/⌘ K 可全局直达，按 ? 查看快捷键。"
                />
              </div>
            </div>
            <h1 className="hero-panel__title">
              导图与考纲<span className="hero-panel__hl">总览</span>
            </h1>
            <p className="hero-panel__lead">
              一站汇聚 2026 最新版课堂课件、2024 精简总复习课件、广工 2026 随堂笔记与考情、五套广工历年真题、2025 全书作业、五套 2025 考风错位 100 分全真整卷（支持导出 PDF）与 1,432 道在线刷题库。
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
                完整收录全部课程原件（含 2026 最新版第 1–7 章与 KMP 课堂课件 + 126 页总复习 PPT + 47 页 2024 精简复习 PPT 共 1,024 页；26 篇广工 2026 任课老师随堂笔记与考情整理合集共 95 页带书签 PDF + 4 张随堂原拍考题；广工历年五套真题：2022–2023 A 卷 654 / 592、2022 闭卷 A 卷、2021 期末 B 卷与 2019 秋试卷；2025 全书作业 105 题、五套 2025 考风错位 100 分全真模拟整卷 130 题、两次官方作业 419 题、老师勾画课后书面作业 9 题、全书细节盲区补漏 46 题与 9 份教材 Word）以及中国大学 MOOC 西北大学《数据结构》第 15/21 次开课全套资源，配套 9 张 R 矢量思维导图、22 个五大分类专题、26 道真题精讲、109 条考前速背与 44 套 1,432 题循环刷题程序。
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
              <span className="kpi-tile__val num">1,432</span>
              <span className="kpi-tile__label">题库总题（1,040 自动判分）</span>
            </div>
          </div>
          <div className="kpi-tile">
            <span className="kpi-tile__icon kpi-tile__icon--info" aria-hidden="true">
              <Presentation size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">1,441</span>
              <span className="kpi-tile__label">页课件、讲义与随堂笔记</span>
            </div>
          </div>
          <button
            type="button"
            className="kpi-tile kpi-tile--interactive"
            onClick={onJumpToMaterials}
            title="前往「检索与资料」板块打开 48 份原件资料中心"
          >
            <span className="kpi-tile__icon kpi-tile__icon--warn" aria-hidden="true">
              <FileArchive size={18} />
            </span>
            <div className="kpi-tile__body">
              <span className="kpi-tile__val num">{manifest?.totalFiles ?? 48}</span>
              <span className="kpi-tile__label">份可查可下资料 ↗</span>
            </div>
          </button>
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
            <span className="badge num">24 卡 · {totalBookHighlights} 处勾书</span>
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
            <span className="badge num">44 卷 · 1,432 题</span>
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
            <span className="badge num">18,360 单元 · 48 份资料</span>
          </div>
          <h3 className="module-card__title">检索与资料中心</h3>
          <p className="module-card__desc">秒搜教材/PPT/随堂笔记/PDF 全文，预览与下载全部 48 份课程原件</p>
          <span className="module-card__go">
            打开检索与资料 <ArrowRight size={14} aria-hidden="true" />
          </span>
        </a>
      </section>

      {/* High-ROI Pre-Exam Cram Vault Banner (考前速背总库) */}
      <section className="cram-home-banner no-print" aria-label="考前高回报速背总库入口">
        <div className="cram-home-banner__copy">
          <div className="badge-row">
            <span className="eyebrow">考前突击 · 死记硬背最高回报率</span>
            <span className="badge badge--accent num">
              已背会 {cramMemorizedCount} / {cramTotalCount} 条
            </span>
          </div>
          <h2 className="cram-home-banner__title">
            考前速背总库：2026 老师考情 · 公式 · 单位换算 · 二级结论 · 结论表 · C 模板 · 大题套路
          </h2>
          <p className="cram-home-banner__desc">
            专门汇总广工 2026 随堂考情口径与所有背下来就能直接换分的硬核内容（共 {cramTotalCount} 条），支持一键「盲背遮挡自测」、已背会/易忘标星打卡、S 级必背筛选、A4 打印与 Markdown 导出。
          </p>
        </div>
        <div className="cram-home-banner__actions">
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => onOpenCramView('all')}
          >
            <Flame size={14} aria-hidden="true" />
            <span>进入考前速背总库</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onOpenCramView('instructor')}
          >
            <span>2026 老师考情（12）</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onOpenCramView('units')}
          >
            <span>单位与 0/1 换算</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onOpenCramView('corollaries')}
          >
            <span>18 条秒杀二级结论</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onOpenCramView('templates')}
          >
            <span>12 套 C 模板</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onOpenCramView('playbooks')}
          >
            <span>10 套大题套路</span>
          </button>
        </div>
      </section>

      {/* Featured Formulas & 22 Classified Special Topics Banner */}
      <section className="ft-home-banner no-print" aria-label="全书公式与高频专题入口">
        <div className="ft-home-banner__copy">
          <span className="eyebrow">五大分类 · 表格法与几何法专题专训</span>
          <h2 className="ft-home-banner__title">
            全书 37 条核心公式大全 · 五大分类 22 个独立专题（贴合 2025 考风）
          </h2>
          <p className="ft-home-banner__desc">
            清晰分类呈现十字链、三元组、Dijkstra、二叉树性质、AOV、拓扑排序、线索二叉树正向与还原、并查集、Kruskal、Prim、DFS/BFS 以及出栈全序列、森林转换、边集还原与折半/AVL/哈希专题。
          </p>
        </div>
        <div className="ft-home-banner__actions">
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => onJumpToTopicPractice()}
          >
            <Target size={14} aria-hidden="true" />
            <span>在线刷题 · 22 分类专题</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onOpenFormulasView('topics')}
          >
            <Sigma size={14} aria-hidden="true" />
            <span>专题精讲与 37 条公式</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={onLaunchTreeGraph65}
          >
            <Zap size={14} aria-hidden="true" />
            <span>树与图 65% 重心专练</span>
          </button>
        </div>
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
            <span className="shortcut-card__meta num">20 题 · 选择10 / 解答10（广工闭卷真题）</span>
          </button>

          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(2)}>
            <div className="shortcut-card__top">
              <span className="badge badge--accent">广工 A 卷</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">2022–2023 A卷开卷（592）</strong>
            <span className="shortcut-card__meta num">30 题 · 选择25 / 解答5（广公开卷真题）</span>
          </button>

          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(35)}>
            <div className="shortcut-card__top">
              <span className="badge badge--accent">新收真题</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">2022–2023 数据结构试卷 A</strong>
            <span className="shortcut-card__meta num">11 题 · 100 分 · 原卷代码与图截图</span>
          </button>

          <button type="button" className="shortcut-card" onClick={() => onJumpToPaper(36)}>
            <div className="shortcut-card__top">
              <span className="badge badge--accent">新收真题</span>
              <ArrowUpRight size={15} className="shortcut-card__arrow" aria-hidden="true" />
            </div>
            <strong className="shortcut-card__title">2021 广工期末试卷 B</strong>
            <span className="shortcut-card__meta num">26 题 · 选择8 / 解答18 · 100 分</span>
          </button>
        </div>

        <div className="quick-resources-row" aria-label="常用原件直达">
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={onJumpToTeacherPicked}
          >
            <Zap size={14} aria-hidden="true" />
            <span>★ 老师勾画必考题（练习7/9/10 · P207 3-1~3-8）</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onJumpToPaper(38)}
          >
            <Layers size={14} aria-hidden="true" />
            <span>2025 全书作业（105 题·含 Ch7 图 47 题）</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onJumpToPaper(37)}
          >
            <FileText size={14} aria-hidden="true" />
            <span>2019 秋考试题（10 大题）</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onJumpToPaper(33)}
          >
            <Target size={14} aria-hidden="true" />
            <span>盲区细节补漏选择题（32 题）</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onJumpToPaper(34)}
          >
            <Layers size={14} aria-hidden="true" />
            <span>盲区综合大题专练（14 题·配图）</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onSwitchView('knowledge')}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>金橙色带过教材（P1–P357 · {totalBookHighlights} 处）</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={onJumpToMaterials}
          >
            <FileArchive size={14} aria-hidden="true" />
            <span>资料中心（{manifest?.totalFiles ?? 48} 份原件预览下载）</span>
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
              9 张纯矢量 SVG，每个框格均为可点击超链接——点进任意框格即直达对应教材完整无死角金橙高亮批注；支持 800% 滚轮缩放与拖拽平移。
            </p>
          </div>
          <span className="badge badge--accent num">9 张纯矢量 · {activeHotspots.length} 框可点</span>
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
          hotspots={activeHotspots}
          onSelectHotspot={onSelectMindMapNode}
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
                {RENDERED_STRUCTURE_COMPARE_ROWS.map((r) => (
                  <tr key={r.struct}>
                    <td>
                      <strong>{r.struct}</strong>
                    </td>
                    <td dangerouslySetInnerHTML={{ __html: r.relationHtml }} />
                    <td dangerouslySetInnerHTML={{ __html: r.storageHtml }} />
                    <td dangerouslySetInnerHTML={{ __html: r.accessHtml }} />
                    <td dangerouslySetInnerHTML={{ __html: r.mutateHtml }} />
                    <td dangerouslySetInnerHTML={{ __html: r.examUseHtml }} />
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
                {RENDERED_SORT_COMPARE_ROWS.map((r) => (
                  <tr key={r.name}>
                    <td>
                      <strong>{r.name}</strong>
                    </td>
                    <td dangerouslySetInnerHTML={{ __html: r.avgHtml }} />
                    <td dangerouslySetInnerHTML={{ __html: r.bestHtml }} />
                    <td dangerouslySetInnerHTML={{ __html: r.worstHtml }} />
                    <td dangerouslySetInnerHTML={{ __html: r.spaceHtml }} />
                    <td>
                      <span
                        className={
                          r.stable === '稳定' ? 'badge badge--success' : 'badge badge--error'
                        }
                      >
                        {r.stable}
                      </span>
                    </td>
                    <td dangerouslySetInnerHTML={{ __html: r.noteHtml }} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
