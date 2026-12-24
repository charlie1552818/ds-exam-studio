import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileDown,
  GitBranch,
  Layers,
  List,
  Network,
  Presentation,
  Printer,
  Target,
} from 'lucide-react';
import { SPECIAL_TOPICS, type SpecialTopic, type TopicGroupId } from '../data/formulasTopicsData';
import type { MockQuestion } from '../types';
import { isExcludedSortOrTranspose } from '../utils/quizBankTools';
import { RichExamContent, RichInline } from './RichExamContent';
import { ScrollStrip } from './UiPrimitives';

export const TOPIC_GROUPS_META: Array<{
  id: TopicGroupId;
  label: string;
  badge: string;
}> = [
  { id: 'tree', label: '树与二叉树', badge: '5 专题' },
  { id: 'graph', label: '图论核心算法', badge: '9 专题' },
  { id: 'matrix', label: '矩阵·三元组·十字链', badge: '3 专题' },
  { id: 'linear', label: '线性·栈队·串', badge: '4 专题' },
  { id: 'search', label: '查找与哈希', badge: '1 专题' },
];

/** Matches all non-sorting, non-transpose questions in the bank belonging to a given special topic */
export function matchQuestionsForTopic(
  topic: SpecialTopic,
  allQuestions: MockQuestion[],
): MockQuestion[] {
  const chSet = new Set(topic.drillRule.chapters);
  let rx: RegExp | null = null;
  try {
    rx = new RegExp(topic.drillRule.pattern, 'i');
  } catch {
    rx = null;
  }

  const matched: MockQuestion[] = [];
  const seenDedupe = new Set<string>();

  for (const q of allQuestions) {
    if (!chSet.has(q.chapterId)) continue;
    // Respect 2025 exam scope: exclude sorting & sparse-matrix transpose questions from topic drills
    if (isExcludedSortOrTranspose(q)) continue;
    if (rx) {
      const hay = `${q.stemMarkdown} ${q.answerMarkdown} ${q.options.map((o) => o.text).join(' ')}`;
      if (!rx.test(hay)) continue;
    }
    if (seenDedupe.has(q.dedupeKey)) continue;
    seenDedupe.add(q.dedupeKey);
    matched.push(q);
  }

  // Prioritize 2025 staggered full-exam & 2025 homework & real exam questions first, keeping MCQs before Essays
  matched.sort((a, b) => {
    const typeOrder = (t: MockQuestion['type']) => (t === '选择题' ? 0 : 1);
    const rank = (q: MockQuestion) =>
      q.paperId >= 40 ? 0 : q.paperId === 38 ? 1 : q.isRealExam ? 2 : 3;
    return typeOrder(a.type) - typeOrder(b.type) || rank(a) - rank(b) || a.paperId - b.paperId || a.num - b.num;
  });

  return matched;
}

interface MockTopicSelectorPanelProps {
  selectedGroup: 'all' | TopicGroupId;
  selectedTopicId: string;
  topicCounts: Record<string, number>;
  activeTopic: SpecialTopic;
  activeCount: number;
  paperViewMode: 'single' | 'sheet';
  onSelectGroup: (g: 'all' | TopicGroupId) => void;
  onSelectTopic: (topicId: string) => void;
  onToggleSheetMode: () => void;
  onExportPdf: (includeAnswers: boolean) => void;
  onOpenPptRef: (docFile: string, slideNum: number, highlight?: string) => void;
  onOpenFullTopicGuide?: (topicId: string) => void;
}

export function MockTopicSelectorPanel({
  selectedGroup,
  selectedTopicId,
  topicCounts,
  activeTopic,
  activeCount,
  paperViewMode,
  onSelectGroup,
  onSelectTopic,
  onToggleSheetMode,
  onExportPdf,
  onOpenPptRef,
  onOpenFullTopicGuide,
}: MockTopicSelectorPanelProps) {
  const [guideOpen, setGuideOpen] = useState(false);

  const visibleTopics =
    selectedGroup === 'all'
      ? SPECIAL_TOPICS
      : SPECIAL_TOPICS.filter((t) => t.group === selectedGroup);

  const renderGroupIcon = (gid: TopicGroupId) => {
    if (gid === 'tree') return <GitBranch size={13} aria-hidden="true" />;
    if (gid === 'graph') return <Network size={13} aria-hidden="true" />;
    return <Layers size={13} aria-hidden="true" />;
  };

  return (
    <section className="surface-card mock-topic-panel" aria-label="在线刷题内置五大分类专题">
      {/* Header Row */}
      <div className="mock-topic-panel__head">
        <div className="mock-topic-panel__title-block">
          <h3 className="exam100-panel__title">
            <Target size={15} aria-hidden="true" />
            <span>五大分类 22 个核心专题刷题（按考点刷题 · 不含排序与转置）</span>
          </h3>
          <p className="exam100-panel__sub">
            当前专题：<strong>{activeTopic.title}</strong> · 匹配{' '}
            <strong className="num">{activeCount}</strong> 题，支持边看表格与几何图解边刷题、整卷阅览与导出 PDF。
          </p>
        </div>

        <div className="btn-group">
          <button
            type="button"
            className={guideOpen ? 'btn btn--primary btn--sm' : 'btn btn--secondary btn--sm'}
            aria-expanded={guideOpen}
            onClick={() => setGuideOpen((v) => !v)}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>{guideOpen ? '收起专题图解' : '展开表格/几何速查'}</span>
            {guideOpen ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={paperViewMode === 'sheet' ? 'btn btn--primary btn--sm' : 'btn btn--secondary btn--sm'}
            onClick={onToggleSheetMode}
          >
            <List size={14} aria-hidden="true" />
            <span>{paperViewMode === 'sheet' ? '切回逐题作答' : '整卷阅览'}</span>
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => onExportPdf(true)}
          >
            <Printer size={14} aria-hidden="true" />
            <span>专题详答 PDF</span>
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => onExportPdf(false)}
          >
            <FileDown size={14} aria-hidden="true" />
            <span>空白卷 PDF</span>
          </button>
        </div>
      </div>

      {/* Row 1: 5-Category Filter Tabs */}
      <ScrollStrip role="group" ariaLabel="按五大分类筛选刷题专题" className="mock-topic-panel__cats">
        <button
          type="button"
          className={selectedGroup === 'all' ? 'chip chip--active' : 'chip'}
          aria-pressed={selectedGroup === 'all'}
          onClick={() => onSelectGroup('all')}
        >
          <span>全部分类</span>
          <span className="chip__count num">{SPECIAL_TOPICS.length}</span>
        </button>
        {TOPIC_GROUPS_META.map((grp) => {
          const cnt = SPECIAL_TOPICS.filter((t) => t.group === grp.id).length;
          const active = selectedGroup === grp.id;
          return (
            <button
              key={grp.id}
              type="button"
              className={active ? 'chip chip--active' : 'chip'}
              aria-pressed={active}
              onClick={() => {
                onSelectGroup(grp.id);
                const firstInGroup = SPECIAL_TOPICS.find((t) => t.group === grp.id);
                if (firstInGroup && activeTopic.group !== grp.id) {
                  onSelectTopic(firstInGroup.id);
                }
              }}
            >
              {renderGroupIcon(grp.id)}
              <span>{grp.label}</span>
              <span className="chip__count num">{cnt}</span>
            </button>
          );
        })}
      </ScrollStrip>

      {/* Row 2: Classified Topic Cards Grid */}
      <div className="mock-topic-grid" role="listbox" aria-label="选择要刷的专题">
        {visibleTopics.map((t) => {
          const isActive = t.id === selectedTopicId;
          const cnt = topicCounts[t.id] ?? 0;
          return (
            <button
              key={t.id}
              type="button"
              role="option"
              aria-selected={isActive}
              className={isActive ? 'mock-topic-pill mock-topic-pill--active' : 'mock-topic-pill'}
              onClick={() => onSelectTopic(t.id)}
              title={t.title}
            >
              <span className="mock-topic-pill__top">
                <span className="mock-topic-pill__num num">{String(t.num).padStart(2, '0')}</span>
                <span className="mock-topic-pill__name">{t.shortTitle}</span>
              </span>
              <span className="mock-topic-pill__meta">
                <span className="mock-topic-pill__cat">{t.groupLabel}</span>
                <span className="mock-topic-pill__cnt num">{cnt} 题</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Collapsible Built-In Table & Geometry Study Guide for Active Topic */}
      {guideOpen && (
        <div className="mock-topic-guide" role="region" aria-label="当前专题速查图解">
          <div className="mock-topic-guide__bar">
            <div className="badge-row">
              <span className="badge badge--accent">{activeTopic.groupLabel}</span>
              <span className="badge badge--warn">{activeTopic.examWeight}</span>
            </div>
            <div className="btn-group">
              {activeTopic.pptRef && (
                <button
                  type="button"
                  className="btn btn--secondary btn--xs"
                  onClick={() =>
                    onOpenPptRef(activeTopic.pptRef!.docFile, activeTopic.pptRef!.slideNum)
                  }
                >
                  <Presentation size={13} aria-hidden="true" />
                  <span>{activeTopic.pptRef.label}</span>
                </button>
              )}
              {onOpenFullTopicGuide && (
                <button
                  type="button"
                  className="btn btn--ghost btn--xs"
                  onClick={() => onOpenFullTopicGuide(activeTopic.id)}
                >
                  <BookOpen size={13} aria-hidden="true" />
                  <span>完整专题与教材金橙批注</span>
                </button>
              )}
            </div>
          </div>

          <div className="mock-topic-guide__takeaways">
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

          {activeTopic.tables && activeTopic.tables.length > 0 && (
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
          )}

          {activeTopic.pitfalls.length > 0 && (
            <div className="callout callout--warning">
              <AlertTriangle size={17} className="callout__icon" aria-hidden="true" />
              <div className="callout__body">
                <strong className="ft-pitfall-title">易错提醒</strong>
                <ul className="ft-pitfall-list">
                  {activeTopic.pitfalls.map((p, pi) => (
                    <li key={pi}>
                      <RichInline text={p} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
