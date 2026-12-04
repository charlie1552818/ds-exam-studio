import { useMemo, useState } from 'react';
import { ArrowUpRight, BookMarked, Check, Presentation } from 'lucide-react';
import type { Chapter, KnowledgeCard, Problem, UserAnnotationState } from '../types';
import { HighlightedText, LocatorBar } from './VerbatimLocatorBar';
import { RichInline } from './RichExamContent';
import { parsePptRefChips } from '../utils/pptRefParser';

interface Props {
  chapters: Chapter[];
  cards: KnowledgeCard[];
  problems: Problem[];
  selectedChapter: string;
  selectedCardId: string;
  userState: UserAnnotationState;
  onSelectChapter: (chId: string) => void;
  onSelectCard: (cardId: string) => void;
  onToggleChecked: (key: string) => void;
  onUpdateCustomNote: (key: string, note: string) => void;
  onOpenContext: (corpusId: string, highlight?: string) => void;
  onOpenPptRef: (docFile: string, slideNum: number, highlight?: string) => void;
  onJumpToProblem: (problemId: string) => void;
}

export function KnowledgeStudio({
  chapters,
  cards,
  problems,
  selectedChapter,
  selectedCardId,
  userState,
  onSelectChapter,
  onSelectCard,
  onToggleChecked,
  onUpdateCustomNote,
  onOpenContext,
  onOpenPptRef,
  onJumpToProblem,
}: Props) {
  const [filterText, setFilterText] = useState('');

  const visibleCards = useMemo(() => {
    return cards.filter((c) => {
      if (selectedChapter !== 'all' && c.chapterId !== selectedChapter) return false;
      if (!filterText.trim()) return true;
      const q = filterText.trim().toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.syllabusTag.toLowerCase().includes(q) ||
        c.pptPriority.points.some((p) => p.toLowerCase().includes(q)) ||
        c.anchors.some(
          (a) =>
            a.fullText.toLowerCase().includes(q) || a.marginNote.toLowerCase().includes(q),
        )
      );
    });
  }, [cards, selectedChapter, filterText]);

  const activeCard =
    visibleCards.find((c) => c.id === selectedCardId) ?? visibleCards[0] ?? null;

  const activeChapterObj = activeCard
    ? chapters.find((ch) => ch.id === activeCard.chapterId)
    : chapters.find((ch) => ch.id === selectedChapter);

  const problemMap = useMemo(() => {
    const m = new Map<string, Problem>();
    problems.forEach((p) => m.set(p.id, p));
    return m;
  }, [problems]);

  return (
    <div>
      <div className="filter-bar">
        <div className="chapter-tabs" role="group" aria-label="按章节筛选考纲精读卡片">
          <button
            type="button"
            className="chapter-chip"
            aria-pressed={selectedChapter === 'all'}
            onClick={() => onSelectChapter('all')}
          >
            全部 {chapters.length} 章（{cards.length} 组精读）
          </button>
          {chapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              className="chapter-chip"
              aria-pressed={selectedChapter === ch.id}
              onClick={() => onSelectChapter(ch.id)}
            >
              {ch.num === 8 ? '第8–9章' : `第${ch.num}章`}
            </button>
          ))}
        </div>
        {activeChapterObj && <span className="tag">{activeChapterObj.recommendedExercises}</span>}
      </div>

      <div className="workbench-grid">
        <aside className="index-rail" aria-label="考纲精读目录">
          <div className="rail-search">
            <label htmlFor="kc-search" className="visually-hidden">
              筛选考纲知识点或关键词
            </label>
            <input
              id="kc-search"
              type="search"
              className="text-input"
              placeholder="搜考点、公式或教材原词…"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
            />
          </div>

          {visibleCards.length === 0 ? (
            <div className="state-panel">
              <p>当前筛选条件下没有匹配的考纲精读卡片。</p>
              <button
                type="button"
                className="btn btn--quiet btn--sm"
                onClick={() => {
                  setFilterText('');
                  onSelectChapter('all');
                }}
              >
                重置章节与关键词筛选
              </button>
            </div>
          ) : (
            <ul className="rail-list">
              {visibleCards.map((card) => {
                const doneCount = card.anchors.filter(
                  (_, idx) => userState.checkedIds[`${card.id}-a-${idx}`],
                ).length;
                const chObj = chapters.find((c) => c.id === card.chapterId);
                return (
                  <li key={card.id} className="rail-item">
                    <button
                      type="button"
                      className="rail-item__btn"
                      aria-current={activeCard?.id === card.id ? 'true' : undefined}
                      onClick={() => onSelectCard(card.id)}
                    >
                      <span className="rail-item__meta">
                        <span>{chObj?.title}</span>
                        <span
                          className={
                            doneCount === card.anchors.length ? 'rail-item__done num' : 'num'
                          }
                        >
                          已掌握 {doneCount}/{card.anchors.length}
                        </span>
                      </span>
                      <span className="rail-item__title">{card.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <section className="desk" aria-label="教材精读与旁批注区">
          {!activeCard ? (
            <div className="state-panel">
              <p>请从左侧列表选择一组考点卡片开始对照课件与教材精读。</p>
            </div>
          ) : (
            <>
              <header className="desk-header">
                <div className="desk-header__top">
                  <div className="source-row">
                    <span className="tag tag--accent">{activeCard.syllabusTag}</span>
                  </div>
                  <span className="tag num">含 {activeCard.anchors.length} 处教材逐字定位</span>
                </div>
                <h2 className="desk-title">{activeCard.title}</h2>
              </header>

              <div className="study-block">
                <div className="study-block__head">
                  <h3 className="study-block__title">一、课件优先考纲要点与高频公式</h3>
                  <div className="mock-q__anchors">
                    {parsePptRefChips(activeCard.pptPriority.source, activeCard.chapterId).map(
                      (chip) => (
                        <button
                          key={`${chip.docFile}-${chip.slideNum}`}
                          type="button"
                          className="btn btn--accent-outline btn--sm mock-anchor-btn"
                          onClick={() => onOpenPptRef(chip.docFile, chip.slideNum)}
                        >
                          <Presentation size={13} aria-hidden="true" />
                          <span>直达 PPT：{chip.label}</span>
                        </button>
                      ),
                    )}
                  </div>
                </div>
                <div className="ppt-well">
                  <div className="role-bar">
                    <div className="role-bar__left">
                      <span className="role-pill role-pill--ai">AI 提炼 · 课件考纲要点</span>
                      <span className="role-hint">{activeCard.pptPriority.source}</span>
                    </div>
                    <span className="role-hint">由原版 PPT 与考纲提炼，下方可核对教材原句</span>
                  </div>
                  <ul className="ppt-list">
                    {activeCard.pptPriority.points.map((pt, i) => (
                      <li key={i}>
                        <RichInline text={pt} />
                      </li>
                    ))}
                  </ul>
                  <div className="diff-callout">
                    <strong>考场避坑与真题提醒：</strong>
                    <RichInline text={activeCard.pptPriority.diffNote} />
                  </div>
                </div>
              </div>

              <div className="study-block">
                <div className="study-block__head">
                  <h3 className="study-block__title">二、教材精确原句定位与旁批注</h3>
                  <span className="tag">左栏核对教材原文，右栏打卡记录个人易错点</span>
                </div>

                <div className="folio-ledger">
                  {activeCard.anchors.map((anc, idx) => {
                    const noteKey = `${activeCard.id}-a-${idx}`;
                    const isChecked = !!userState.checkedIds[noteKey];
                    const customNote = userState.customNotes[noteKey] ?? '';
                    return (
                      <article key={noteKey} className="folio-row">
                        <div className="folio-passage">
                          <div style={{ marginBottom: '6px' }}>
                            <span className="role-pill role-pill--textbook">教材逐字原文</span>
                          </div>
                          <p className="folio-text">
                            <HighlightedText text={anc.fullText} highlight={anc.highlight} />
                          </p>
                          <LocatorBar
                            locator={anc}
                            onOpenContext={(id) => onOpenContext(id, anc.highlight)}
                          />
                        </div>

                        <aside className="folio-margin" aria-label="教材旁批注">
                          <div className="margin-head">
                            <span className="margin-label">
                              <BookMarked
                                size={13}
                                aria-hidden="true"
                                style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }}
                              />
                              考点速记旁批
                            </span>
                            <label className="check-toggle">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => onToggleChecked(noteKey)}
                              />
                              <span>{isChecked ? '已掌握' : '标记掌握'}</span>
                            </label>
                          </div>
                          <p className="margin-note-body">{anc.marginNote}</p>
                          <label htmlFor={`note-${noteKey}`} className="visually-hidden">
                            补充我的个人旁批注
                          </label>
                          <textarea
                            id={`note-${noteKey}`}
                            className="personal-note-input"
                            placeholder="记录我自己的记忆口诀或错题提醒（自动保存于本机）…"
                            value={customNote}
                            onChange={(e) => onUpdateCustomNote(noteKey, e.target.value)}
                          />
                        </aside>
                      </article>
                    );
                  })}
                </div>
              </div>

              {activeCard.linkedProblems.length > 0 && (
                <div className="study-block">
                  <div className="study-block__head">
                    <h3 className="study-block__title">三、关联历年真题精讲</h3>
                  </div>
                  <div className="source-row">
                    {activeCard.linkedProblems.map((pid) => {
                      const p = problemMap.get(pid);
                      if (!p) return null;
                      const solved = !!userState.solvedProblems[p.id];
                      return (
                        <button
                          key={pid}
                          type="button"
                          className="btn btn--quiet"
                          onClick={() => onJumpToProblem(p.id)}
                        >
                          {solved && <Check size={14} aria-hidden="true" />}
                          <span>
                            {p.typeLabel}：{p.title}
                          </span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
