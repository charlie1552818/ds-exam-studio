import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ClipboardCheck,
  Code2,
  Eye,
  EyeOff,
  GitBranch,
  Layers,
  List,
  Network,
  Play,
  Presentation,
  Printer,
  RotateCcw,
  Search,
  Sigma,
  Target,
  X,
} from 'lucide-react';
import {
  ALL_FORMULAS,
  FORMULA_CATEGORY_META,
  SPECIAL_TOPICS,
} from '../data/formulasTopicsData';
import type {
  CodeBlankExercise,
  FormulaCategoryId,
  SpecialTopic,
  TopicGroupId,
} from '../data/formulasTopicsData';
import type { StudyProblemSummary } from '../data/studyIndex.generated';
import type { KnowledgeCard, MockExamDataset, UserAnnotationState } from '../types';
import { RichExamContent, RichInline, stripMarkdownPlain } from './RichExamContent';
import { AnswerTextbookFolioSection, buildLedgerAnchorMap } from './TextbookFolioCard';
import { EmptyState, MobileSheet, ScrollStrip, UsageTipPopover } from './UiPrimitives';

export type FormulasSubTab = 'topics' | 'formulas';

export type TopicDrillSpec =
  | { mode: 'tree_graph_65' }
  | { mode: 'tree_graph_100' }
  | { mode: 'topic'; topicId: string };

interface FormulasTopicsHubProps {
  cards: KnowledgeCard[];
  problemIndex: StudyProblemSummary[];
  userState: UserAnnotationState;
  mockDataset: MockExamDataset | null;
  activeSubTab: FormulasSubTab;
  selectedTopicId: string;
  onChangeSubTab: (tab: FormulasSubTab) => void;
  onSelectTopic: (topicId: string) => void;
  onToggleChecked: (key: string) => void;
  onUpdateCustomNote: (key: string, note: string) => void;
  onOpenContext: (corpusId: string, highlight?: string) => void;
  onOpenPptRef: (docFile: string, slideNum: number, highlight?: string) => void;
  onJumpToProblem: (problemId: string) => void;
  onLaunchDrill: (spec: TopicDrillSpec) => void;
}

const GROUP_DISPLAY_ORDER: Array<{
  id: TopicGroupId;
  title: string;
  shortLabel: string;
  shareBadge: string;
  accent: boolean;
}> = [
  {
    id: 'tree',
    title: '树与二叉树核心（5 专题）',
    shortLabel: '树与二叉树',
    shareBadge: '核心重镇',
    accent: true,
  },
  {
    id: 'graph',
    title: '图论核心算法（9 专题）',
    shortLabel: '图论核心算法',
    shareBadge: '压轴重镇',
    accent: true,
  },
  {
    id: 'matrix',
    title: '矩阵 · 三元组与十字链（3 专题）',
    shortLabel: '矩阵·三元组·十字链',
    shareBadge: '不考转置',
    accent: false,
  },
  {
    id: 'linear',
    title: '线性表 · 栈队与串（4 专题）',
    shortLabel: '线性·栈队·串',
    shareBadge: '2025 作业高频',
    accent: false,
  },
  {
    id: 'search',
    title: '查找判定树与哈希（1 专题）',
    shortLabel: '查找与哈希',
    shareBadge: '不考排序',
    accent: false,
  },
];

function InteractiveCodeBlankCard({ exercise }: { exercise: CodeBlankExercise }) {
  const allBlankIds = useMemo(
    () =>
      exercise.pieces
        .map((p) => p.blank?.id)
        .filter((id): id is string => Boolean(id)),
    [exercise.pieces],
  );

  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setRevealedMap({});
  }, [exercise.id]);

  const revealedCount = allBlankIds.filter((id) => Boolean(revealedMap[id])).length;
  const allRevealed = allBlankIds.length > 0 && revealedCount === allBlankIds.length;

  const toggleOne = (id: string) => {
    setRevealedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAll = () => {
    if (allRevealed) {
      setRevealedMap({});
    } else {
      const next: Record<string, boolean> = {};
      allBlankIds.forEach((id) => {
        next[id] = true;
      });
      setRevealedMap(next);
    }
  };

  const revealedBlanks = exercise.pieces
    .map((p) => p.blank)
    .filter((b): b is NonNullable<typeof b> => Boolean(b && revealedMap[b.id]));

  let blankSeq = 0;

  return (
    <div className="ft-blank-card">
      <div className="ft-blank-card__head">
        <div className="ft-blank-card__title-wrap">
          <span className="ft-blank-card__lang">{(exercise.lang ?? 'c').toUpperCase()} 指针 / 关键行挖空</span>
          <h4 className="ft-blank-card__title">
            <RichInline text={exercise.title} />
          </h4>
        </div>
        <div className="ft-blank-card__controls">
          <span className="badge num">
            已揭晓 {revealedCount} / {allBlankIds.length} 空
          </span>
          <button
            type="button"
            className={allRevealed ? 'btn btn--secondary btn--xs' : 'btn btn--primary btn--xs'}
            onClick={toggleAll}
          >
            {allRevealed ? (
              <>
                <EyeOff size={13} aria-hidden="true" />
                <span>全部重新遮挡</span>
              </>
            ) : (
              <>
                <Eye size={13} aria-hidden="true" />
                <span>全部揭晓答案</span>
              </>
            )}
          </button>
        </div>
      </div>

      <p className="ft-blank-card__caption">
        <RichInline text={exercise.caption} />
      </p>

      <pre className="ft-blank-code">
        <code>
          {exercise.pieces.map((piece, idx) => {
            if (piece.blank) {
              blankSeq += 1;
              const seqNum = blankSeq;
              const b = piece.blank;
              const isOpen = Boolean(revealedMap[b.id]);
              return (
                <button
                  key={`${exercise.id}-${b.id}`}
                  type="button"
                  className={isOpen ? 'ft-blank-slot ft-blank-slot--revealed' : 'ft-blank-slot'}
                  onClick={() => toggleOne(b.id)}
                  aria-expanded={isOpen}
                  title={isOpen ? `点击重新遮挡空 ${seqNum}（${b.label}）` : `点击揭晓空 ${seqNum}（${b.label}）`}
                >
                  {isOpen ? (
                    <>
                      <span className="ft-blank-slot__idx">({seqNum})</span>
                      <span className="ft-blank-slot__ans">{b.answer}</span>
                    </>
                  ) : (
                    <>
                      <span className="ft-blank-slot__idx">空{seqNum}</span>
                      <span className="ft-blank-slot__hint">{b.label} · 点击自测</span>
                    </>
                  )}
                </button>
              );
            }
            return <span key={`${exercise.id}-c-${idx}`}>{piece.code}</span>;
          })}
        </code>
      </pre>

      <div className="ft-blank-explain-box">
        {revealedBlanks.length === 0 ? (
          <div className="ft-blank-explain-empty">
            <Code2 size={14} aria-hidden="true" />
            <span>先在脑中默写每个金橙色槽位的 C 表达式或指针赋值，再点击槽位逐一核对解析。</span>
          </div>
        ) : (
          <ul className="ft-blank-explain-list">
            {exercise.pieces.map((p) => {
              if (!p.blank || !revealedMap[p.blank.id]) return null;
              const b = p.blank;
              const orderIdx = allBlankIds.indexOf(b.id) + 1;
              return (
                <li key={b.id} className="ft-blank-explain-item">
                  <span className="ft-blank-explain-item__tag num">空 {orderIdx}</span>
                  <div className="ft-blank-explain-item__body">
                    <strong>{b.label}：</strong>
                    <code className="inline-code">{b.answer}</code>
                    <span className="ft-blank-explain-item__sep"> — </span>
                    <RichInline text={b.explain} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export function FormulasTopicsHub({
  cards,
  problemIndex,
  userState,
  mockDataset,
  activeSubTab,
  selectedTopicId,
  onChangeSubTab,
  onSelectTopic,
  onToggleChecked,
  onUpdateCustomNote,
  onOpenContext,
  onOpenPptRef,
  onJumpToProblem,
  onLaunchDrill,
}: FormulasTopicsHubProps) {
  const [formulaCategory, setFormulaCategory] = useState<'all' | FormulaCategoryId>('all');
  const [formulaQuery, setFormulaQuery] = useState('');
  const [topicGroupFilter, setTopicGroupFilter] = useState<'all' | TopicGroupId>('all');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const ledgerAnchorMap = useMemo(() => buildLedgerAnchorMap(cards), [cards]);
  const problemById = useMemo(() => {
    const m = new Map<string, StudyProblemSummary>();
    problemIndex.forEach((p) => m.set(p.id, p));
    return m;
  }, [problemIndex]);

  // Display order follows the 5 classified categories (Tree 5, Graph 9, Matrix/Triple/Orthogonal 3, Linear/Stack/Queue/String 4, Search/Hash 1)
  const orderedTopics = useMemo<SpecialTopic[]>(() => {
    const list: SpecialTopic[] = [];
    for (const grp of GROUP_DISPLAY_ORDER) {
      list.push(...SPECIAL_TOPICS.filter((t) => t.group === grp.id));
    }
    return list;
  }, []);

  const visibleTopics = useMemo<SpecialTopic[]>(
    () =>
      topicGroupFilter === 'all'
        ? orderedTopics
        : orderedTopics.filter((t) => t.group === topicGroupFilter),
    [orderedTopics, topicGroupFilter],
  );

  const visibleGroups = useMemo(
    () =>
      topicGroupFilter === 'all'
        ? GROUP_DISPLAY_ORDER
        : GROUP_DISPLAY_ORDER.filter((g) => g.id === topicGroupFilter),
    [topicGroupFilter],
  );

  const activeTopic =
    visibleTopics.find((t) => t.id === selectedTopicId) ??
    orderedTopics.find((t) => t.id === selectedTopicId) ??
    visibleTopics[0] ??
    orderedTopics[0];
  const activeTopicIdx = visibleTopics.findIndex((t) => t.id === activeTopic.id);
  const prevTopic = activeTopicIdx > 0 ? visibleTopics[activeTopicIdx - 1] : null;
  const nextTopic =
    activeTopicIdx >= 0 && activeTopicIdx < visibleTopics.length - 1
      ? visibleTopics[activeTopicIdx + 1]
      : null;

  // Compute exact matched drill count per topic if mockDataset is already loaded
  const topicDrillCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    if (!mockDataset) return counts;
    for (const t of SPECIAL_TOPICS) {
      const chSet = new Set(t.drillRule.chapters);
      let rx: RegExp | null = null;
      try {
        rx = new RegExp(t.drillRule.pattern, 'i');
      } catch {
        rx = null;
      }
      let n = 0;
      for (const q of mockDataset.questions) {
        if (!chSet.has(q.chapterId)) continue;
        if (!rx) {
          n += 1;
          continue;
        }
        const hay = `${q.stemMarkdown} ${q.answerMarkdown} ${q.options.map((o) => o.text).join(' ')}`;
        if (rx.test(hay)) n += 1;
      }
      counts[t.id] = n;
    }
    return counts;
  }, [mockDataset]);

  const formulaCategoryCounts = useMemo(() => {
    const counts: Record<FormulaCategoryId, number> = {
      structure: 0,
      operation: 0,
      algorithm: 0,
    };
    for (const f of ALL_FORMULAS) {
      counts[f.category] += 1;
    }
    return counts;
  }, []);

  const filteredFormulas = useMemo(() => {
    const q = formulaQuery.trim().toLowerCase();
    return ALL_FORMULAS.filter((f) => {
      if (formulaCategory !== 'all' && f.category !== formulaCategory) return false;
      if (!q) return true;
      const hay = `${f.name} ${f.chapterLabel} ${f.formulaLatex} ${f.explanation} ${f.pitfall}`.toLowerCase();
      return hay.includes(q);
    });
  }, [formulaCategory, formulaQuery]);

  const activeTopicRefs = useMemo(
    () => activeTopic.textbookCorpusIds.map((corpusId) => ({ corpusId })),
    [activeTopic.textbookCorpusIds],
  );

  const renderSidebarNav = (closeSheet?: () => void) => (
    <div className="ft-sidebar__groups">
      {visibleGroups.map((grp) => {
        const items = orderedTopics.filter((t) => t.group === grp.id);
        return (
          <div key={grp.id} className="ft-sidebar__group">
            <div className="ft-sidebar__group-head">
              <span className="ft-sidebar__group-title">
                {grp.id === 'tree' && <GitBranch size={13} aria-hidden="true" />}
                {grp.id === 'graph' && <Network size={13} aria-hidden="true" />}
                {(grp.id === 'linear' || grp.id === 'matrix' || grp.id === 'search') && (
                  <Layers size={13} aria-hidden="true" />
                )}
                <span>{grp.title}</span>
              </span>
              <span className={grp.accent ? 'badge badge--accent num' : 'badge num'}>
                {grp.shareBadge}
              </span>
            </div>
            <div className="ft-sidebar__list">
              {items.map((t) => {
                const isActive = t.id === activeTopic.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={isActive ? 'ft-topic-item ft-topic-item--active' : 'ft-topic-item'}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      onSelectTopic(t.id);
                      closeSheet?.();
                    }}
                  >
                    <div className="ft-topic-item__top">
                      <span className="ft-topic-item__num num">
                        {String(t.num).padStart(2, '0')}
                      </span>
                      <span className="ft-topic-item__title">{t.shortTitle}</span>
                    </div>
                    <div className="ft-topic-item__meta">
                      <span className="ft-topic-item__weight">{t.examWeight}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="ft-hub">
      {/* Print-only header for A4 cheat sheet printing */}
      <div className="print-only-header" aria-hidden="true">
        <h1>广工《算法与数据结构》全书公式总览与 {SPECIAL_TOPICS.length} 大分类专题考前速查纸</h1>
        <p>
          涵盖 {ALL_FORMULAS.length} 条核心公式与五大分类共 {SPECIAL_TOPICS.length} 个独立专题（表格法 + 几何法 · 不考排序与转置） · 数据结构工作台
        </p>
      </div>

      {/* Top Page Header */}
      <header className="page-header no-print" aria-label="公式与专题页眉">
        <div className="page-header__main">
          <h1>公式总览与分类专题</h1>
          <p className="page-header__sub">
            五大分类共 {SPECIAL_TOPICS.length} 个独立专题（树与图占 14 专题，涵盖十字链、三元组、Dijkstra、二叉树性质、AOV、拓扑排序、线索化与还原、并查集、Kruskal、Prim、DFS/BFS 及 2025 作业特色题型）+ 全书 {ALL_FORMULAS.length} 条公式总览。
          </p>
        </div>
        <div className="page-header__meta">
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => window.print()}
            title="将当前视图（公式总览或当前专题）排版为 A4 黑白打印版"
          >
            <Printer size={14} aria-hidden="true" />
            <span>打印 A4 速查</span>
          </button>
          <UsageTipPopover
            summary="专题区按五大类清晰分组，全部采用表格法与几何图解呈现（贴合 2025 作业与期末不考写代码、不考排序与转置的考风）。每个专题均配套教材金橙原句批注与一键刷题专练入口；C 语言代码挖空默认折叠为可选拓展。"
            showRoleLegend={false}
          />
        </div>
      </header>

      {/* Tree + Graph 65% Training Weight Banner */}
      <section className="ft-weight-banner no-print" aria-label="树与图 65% 考前重心专练区">
        <div className="ft-weight-banner__top">
          <div className="ft-weight-banner__info">
            <span className="eyebrow">树与图 65%+ 考前重心专训 · 五大分类清晰导航</span>
            <h2 className="ft-weight-banner__title">
              树（5 专题）+ 图（9 专题）共占 14 / {SPECIAL_TOPICS.length} 专题，一键按 65% 树图比重抽卷冲刺
            </h2>
          </div>
          <div className="ft-weight-banner__actions">
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => onLaunchDrill({ mode: 'tree_graph_65' })}
            >
              <Target size={14} aria-hidden="true" />
              <span>开始「树与图 65% 重心」专练（30 题）</span>
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => onLaunchDrill({ mode: 'tree_graph_100' })}
            >
              <Play size={14} aria-hidden="true" />
              <span>纯树与图 100% 猛攻（30 题）</span>
            </button>
          </div>
        </div>

        <div className="ft-ratio-bar" aria-label="专题与重心占比条">
          <div className="ft-ratio-bar__seg ft-ratio-bar__seg--tree" style={{ width: '24%' }}>
            <span>树与二叉树 · 5 专题</span>
          </div>
          <div className="ft-ratio-bar__seg ft-ratio-bar__seg--graph" style={{ width: '41%' }}>
            <span>图论核心算法 · 9 专题（DFS/BFS/并查集/Kruskal/Prim/Dijkstra/AOV/拓扑/AOE）</span>
          </div>
          <div className="ft-ratio-bar__seg ft-ratio-bar__seg--linear" style={{ width: '35%' }}>
            <span>矩阵三元组十字链(3) · 线性栈队串(4) · 查找哈希(1)</span>
          </div>
        </div>
      </section>

      {/* Sub-view Tabs: 22 Classified Special Topics vs Full-Course Formulas */}
      <div className="ft-subtabs-bar no-print" role="tablist" aria-label="公式与专题子视图切换">
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'topics'}
          className={activeSubTab === 'topics' ? 'ft-subtab ft-subtab--active' : 'ft-subtab'}
          onClick={() => onChangeSubTab('topics')}
        >
          <GitBranch size={15} aria-hidden="true" />
          <span>五大分类专题</span>
          <span className="badge num">{SPECIAL_TOPICS.length} 专题 · 表格/几何</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'formulas'}
          className={activeSubTab === 'formulas' ? 'ft-subtab ft-subtab--active' : 'ft-subtab'}
          onClick={() => onChangeSubTab('formulas')}
        >
          <Sigma size={15} aria-hidden="true" />
          <span>全书公式总览</span>
          <span className="badge num">{ALL_FORMULAS.length} 条 · 结构/操作/算法</span>
        </button>
      </div>

      {/* ==================== TAB 1: 22 CLASSIFIED SPECIAL TOPICS ==================== */}
      {activeSubTab === 'topics' && (
        <>
          {/* 5-Category Quick Filter Strip */}
          <div className="ft-cat-filter-bar no-print">
            <ScrollStrip role="group" ariaLabel="按五大分类筛选专题">
              <button
                type="button"
                className={topicGroupFilter === 'all' ? 'chip chip--active' : 'chip'}
                aria-pressed={topicGroupFilter === 'all'}
                onClick={() => setTopicGroupFilter('all')}
              >
                <span>全部分类</span>
                <span className="chip__count num">{SPECIAL_TOPICS.length}</span>
              </button>
              {GROUP_DISPLAY_ORDER.map((grp) => {
                const cnt = orderedTopics.filter((t) => t.group === grp.id).length;
                const active = topicGroupFilter === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    className={active ? 'chip chip--active' : 'chip'}
                    aria-pressed={active}
                    onClick={() => {
                      setTopicGroupFilter(grp.id);
                      const first = orderedTopics.find((t) => t.group === grp.id);
                      if (first) onSelectTopic(first.id);
                    }}
                  >
                    <span>{grp.shortLabel}</span>
                    <span className="chip__count num">{cnt}</span>
                  </button>
                );
              })}
            </ScrollStrip>
          </div>

          <div className="ft-topics-layout">
            {/* Mobile topic picker bar */}
            <div className="ft-mobile-bar no-print">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setMobileNavOpen(true)}
              >
                <List size={15} aria-hidden="true" />
                <span>
                  专题目录（{Math.max(1, activeTopicIdx + 1)}/{visibleTopics.length}）
                </span>
              </button>
              <div className="btn-group">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={!prevTopic}
                  onClick={() => prevTopic && onSelectTopic(prevTopic.id)}
                  aria-label="上一专题"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={!nextTopic}
                  onClick={() => nextTopic && onSelectTopic(nextTopic.id)}
                  aria-label="下一专题"
                >
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>

            <MobileSheet
              open={mobileNavOpen}
              title={`选择分类专题（共 ${visibleTopics.length} 个）`}
              onClose={() => setMobileNavOpen(false)}
            >
              {renderSidebarNav(() => setMobileNavOpen(false))}
            </MobileSheet>

            {/* Desktop sticky sidebar */}
            <aside className="ft-sidebar no-print" aria-label="分类专题导航">
              {renderSidebarNav()}
            </aside>

          {/* Main Active Topic Detail */}
          <article className="ft-detail" aria-label={activeTopic.title}>
            {/* Topic Header */}
            <header className="ft-detail-head">
              <div className="ft-detail-head__meta">
                <span
                  className={
                    activeTopic.group === 'linear' ? 'badge' : 'badge badge--accent'
                  }
                >
                  {activeTopic.groupLabel}
                </span>
                <span className="badge badge--warn">{activeTopic.examWeight}</span>
                <span className="badge num">
                  专题 {String(activeTopic.num).padStart(2, '0')} / {SPECIAL_TOPICS.length}
                </span>
              </div>

              <h2 className="ft-detail-head__title">
                <RichInline text={activeTopic.title} />
              </h2>
              <p className="ft-detail-head__sub">
                <RichInline text={activeTopic.subtitle} />
              </p>

              <div className="ft-detail-head__actions no-print">
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => onLaunchDrill({ mode: 'topic', topicId: activeTopic.id })}
                >
                  <Play size={14} aria-hidden="true" />
                  <span>
                    刷本专题配套题（
                    {topicDrillCounts[activeTopic.id] !== undefined
                      ? `题库命中 ${topicDrillCounts[activeTopic.id]} 题，抽 ${Math.min(
                          topicDrillCounts[activeTopic.id],
                          activeTopic.drillRule.maxCount,
                        )} 题`
                      : `最多 ${activeTopic.drillRule.maxCount} 题`}
                    ）
                  </span>
                </button>

                {activeTopic.pptRef && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() =>
                      onOpenPptRef(activeTopic.pptRef!.docFile, activeTopic.pptRef!.slideNum)
                    }
                  >
                    <Presentation size={14} aria-hidden="true" />
                    <span>直达原版 PPT（{activeTopic.pptRef.label}）</span>
                  </button>
                )}

                <div className="ft-detail-head__pager">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={!prevTopic}
                    onClick={() => prevTopic && onSelectTopic(prevTopic.id)}
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    <span>上一专题</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={!nextTopic}
                    onClick={() => nextTopic && onSelectTopic(nextTopic.id)}
                  >
                    <span>下一专题</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </header>

            {/* Section 1: Key Takeaways */}
            <section className="ft-section" aria-label="核心原理与考场公式拆解">
              <h3 className="ft-section__heading">一、核心原理、公式与考场判断规律</h3>
              <div className="ft-takeaway-grid">
                {activeTopic.keyTakeaways.map((tk, i) => (
                  <div key={i} className="ft-takeaway-card">
                    <div className="ft-takeaway-card__head">
                      <span className="ft-takeaway-card__idx num">{i + 1}</span>
                      <strong className="ft-takeaway-card__label">
                        <RichInline text={tk.label} />
                      </strong>
                    </div>
                    <div className="ft-takeaway-card__body">
                      <RichExamContent markdown={tk.body} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 2: Comparison / Truth Tables */}
            {activeTopic.tables && activeTopic.tables.length > 0 && (
              <section className="ft-section" aria-label="结构化对比与速查表">
                <h3 className="ft-section__heading">二、结构化速查表与考场对照</h3>
                <div className="ft-table-stack">
                  {activeTopic.tables.map((tbl, ti) => (
                    <div key={ti} className="table-card">
                      <div className="table-card__head">
                        <h4>
                          <RichInline text={tbl.title} />
                        </h4>
                      </div>
                      <div className="table-scroll">
                        <table className="data-table">
                          <thead>
                            <tr>
                              {tbl.headers.map((h, hi) => (
                                <th key={hi}>
                                  <RichInline text={h} />
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {tbl.rows.map((row, ri) => (
                              <tr key={ri}>
                                {tbl.headers.map((_, ci) => (
                                  <td key={ci}>
                                    <RichInline text={row[ci] ?? ''} />
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Section 3: Collapsible Optional C Pointer & Algorithm Code Blanks */}
            {activeTopic.codeBlanks && activeTopic.codeBlanks.length > 0 && (
              <section className="ft-section no-print" aria-label="可选拓展代码挖空">
                <details className="ft-optional-code">
                  <summary className="ft-optional-code__summary">
                    <Code2 size={15} aria-hidden="true" />
                    <span>
                      可选拓展：查看 C 语言核心代码与指针挖空（期末不考写代码，可按需展开对照理解）
                    </span>
                  </summary>
                  <div className="ft-blank-stack" style={{ marginTop: 'var(--space-3)' }}>
                    {activeTopic.codeBlanks.map((ex) => (
                      <InteractiveCodeBlankCard key={ex.id} exercise={ex} />
                    ))}
                  </div>
                </details>
              </section>
            )}

            {/* Section 4: Exam Pitfalls */}
            {activeTopic.pitfalls.length > 0 && (
              <section className="ft-section" aria-label="高频失分避坑清单">
                <div className="callout callout--warning">
                  <AlertTriangle size={18} className="callout__icon" aria-hidden="true" />
                  <div className="callout__body">
                    <strong className="ft-pitfall-title">本专题高频失分避坑清单</strong>
                    <ul className="ft-pitfall-list">
                      {activeTopic.pitfalls.map((p, pi) => (
                        <li key={pi}>
                          <RichInline text={p} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* Section 5: Linked Real Exam Problems */}
            {activeTopic.relatedProblemIds.length > 0 && (
              <section className="ft-section no-print" aria-label="关联广工 A 卷真题精讲">
                <h3 className="ft-section__heading">关联广工 A 卷真题精讲直达</h3>
                <div className="ft-linked-problems">
                  {activeTopic.relatedProblemIds.map((pid) => {
                    const prob = problemById.get(pid);
                    if (!prob) return null;
                    return (
                      <button
                        key={pid}
                        type="button"
                        className="ft-prob-link-card"
                        onClick={() => onJumpToProblem(pid)}
                      >
                        <div className="ft-prob-link-card__top">
                          <span className="badge badge--accent">{prob.sourceBadge}</span>
                          <span className="badge">{prob.typeLabel}</span>
                          <ArrowUpRight size={14} className="ft-prob-link-card__arrow" aria-hidden="true" />
                        </div>
                        <strong className="ft-prob-link-card__title">
                          {stripMarkdownPlain(prob.title)}
                        </strong>
                        <span className="ft-prob-link-card__cta">
                          <ClipboardCheck size={13} aria-hidden="true" />
                          <span>打开本题分步精讲与考场满分答案</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Section 6: Synced Golden-Orange Verbatim Textbook Quotes */}
            {activeTopicRefs.length > 0 && ledgerAnchorMap.size > 0 && (
              <section className="ft-section" aria-label="本专题教材金橙原句与书旁批注">
                <AnswerTextbookFolioSection
                  scopeId={`topic-${activeTopic.id}`}
                  refs={activeTopicRefs}
                  anchorMap={ledgerAnchorMap}
                  userState={userState}
                  heading={`本专题教材逐字金橙原句与书旁批注（共 ${activeTopicRefs.length} 处）`}
                  onToggleChecked={onToggleChecked}
                  onUpdateCustomNote={onUpdateCustomNote}
                  onOpenContext={onOpenContext}
                />
              </section>
            )}
          </article>
        </div>
        </>
      )}

      {/* ==================== TAB 2: 37 FULL-COURSE FORMULAS ==================== */}
      {activeSubTab === 'formulas' && (
        <div className="ft-formulas-view">
          {/* Category Filter + Search Toolbar */}
          <div className="ft-formula-toolbar no-print">
            <ScrollStrip ariaLabel="按公式类别筛选">
              <button
                type="button"
                className={formulaCategory === 'all' ? 'chip chip--active' : 'chip'}
                onClick={() => setFormulaCategory('all')}
              >
                <span>全部公式</span>
                <span className="chip__count num">{ALL_FORMULAS.length}</span>
              </button>
              {FORMULA_CATEGORY_META.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={formulaCategory === cat.id ? 'chip chip--active' : 'chip'}
                  onClick={() => setFormulaCategory(cat.id)}
                >
                  <span>{cat.title.replace(/^[一二三]、/, '')}</span>
                  <span className="chip__count num">{formulaCategoryCounts[cat.id]}</span>
                </button>
              ))}
            </ScrollStrip>

            <div className="ft-formula-search">
              <Search size={15} aria-hidden="true" className="ft-formula-search__icon" />
              <input
                type="search"
                className="input ft-formula-search__input"
                placeholder="搜公式名、章节或关键词（如 行优先 / 假溢出 / KMP / 线索 / Dijkstra / AOE）…"
                value={formulaQuery}
                onChange={(e) => setFormulaQuery(e.target.value)}
                aria-label="筛选全书公式"
              />
              {formulaQuery && (
                <button
                  type="button"
                  className="icon-btn icon-btn--xs ft-formula-search__clear"
                  onClick={() => setFormulaQuery('')}
                  aria-label="清空公式搜索"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {filteredFormulas.length === 0 ? (
            <EmptyState
              icon={<Sigma size={22} />}
              title="没有找到匹配的公式"
              description="尝试缩短关键词，或重置分类筛选查看全部 37 条全书核心公式。"
              action={
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => {
                    setFormulaCategory('all');
                    setFormulaQuery('');
                  }}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>显示全部 37 条公式</span>
                </button>
              }
            />
          ) : (
            <div className="ft-formula-groups">
              {FORMULA_CATEGORY_META.filter(
                (cat) => formulaCategory === 'all' || formulaCategory === cat.id,
              ).map((cat) => {
                const items = filteredFormulas.filter((f) => f.category === cat.id);
                if (items.length === 0) return null;
                return (
                  <section key={cat.id} className="ft-formula-group" aria-label={cat.title}>
                    <div className="ft-formula-group__head">
                      <div>
                        <h2 className="ft-formula-group__title">{cat.title}</h2>
                        <p className="ft-formula-group__sub">{cat.subtitle}</p>
                      </div>
                      <span className="badge badge--accent num">{items.length} 条</span>
                    </div>

                    <div className="ft-formula-grid">
                      {items.map((item) => {
                        const anchorEntry = ledgerAnchorMap.get(item.corpusId);
                        return (
                          <article key={item.id} className="ft-formula-card">
                            <div className="ft-formula-card__top">
                              <span className="badge">{item.chapterLabel}</span>
                              {anchorEntry?.anchor.page && (
                                <span className="ft-formula-card__page num">
                                  教材 {anchorEntry.anchor.page}
                                </span>
                              )}
                            </div>

                            <h3 className="ft-formula-card__name">
                              <RichInline text={item.name} />
                            </h3>

                            <div className="ft-formula-card__math">
                              <RichExamContent markdown={item.formulaLatex} />
                            </div>

                            <p className="ft-formula-card__desc">
                              <RichInline text={item.explanation} />
                            </p>

                            <div className="ft-formula-card__pitfall">
                              <AlertTriangle size={14} aria-hidden="true" />
                              <span>
                                <strong>避坑：</strong>
                                <RichInline text={item.pitfall} />
                              </span>
                            </div>

                            <div className="ft-formula-card__foot no-print">
                              <button
                                type="button"
                                className="btn btn--ghost btn--xs"
                                onClick={() =>
                                  onOpenContext(
                                    item.corpusId,
                                    anchorEntry?.anchor.highlight.split('||')[0],
                                  )
                                }
                              >
                                <BookOpen size={13} aria-hidden="true" />
                                <span>
                                  查看原书依据{anchorEntry?.anchor.page ? `（${anchorEntry.anchor.page}）` : ''}
                                </span>
                              </button>
                              {item.problemId && (
                                <button
                                  type="button"
                                  className="btn btn--ghost btn--xs"
                                  onClick={() => onJumpToProblem(item.problemId!)}
                                >
                                  <ClipboardCheck size={13} aria-hidden="true" />
                                  <span>真题精讲</span>
                                  <ArrowRight size={12} aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
