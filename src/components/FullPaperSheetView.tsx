import { useState } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  FileDown,
  Play,
  Printer,
} from 'lucide-react';
import type { KnowledgeCard, MockQuestion, UserAnnotationState } from '../types';
import type { Exam100Section } from '../utils/quizBankTools';
import { RichExamContent, RichInline } from './RichExamContent';
import { AnswerTextbookFolioSection, buildLedgerAnchorMap } from './TextbookFolioCard';

interface FullPaperSheetViewProps {
  title: string;
  subtitle?: string;
  questions: MockQuestion[];
  sections?: Exam100Section[];
  totalScore?: number;
  cards: KnowledgeCard[];
  userState: UserAnnotationState;
  onToggleChecked: (key: string) => void;
  onUpdateCustomNote: (key: string, note: string) => void;
  onOpenContext: (corpusId: string, highlight?: string) => void;
  onJumpToSingleQuestion: (idx: number) => void;
  onExportPdf: (includeAnswers: boolean) => void;
  onExitSheetMode: () => void;
}

export function FullPaperSheetView({
  title,
  subtitle,
  questions,
  sections,
  totalScore,
  cards,
  userState,
  onToggleChecked,
  onUpdateCustomNote,
  onOpenContext,
  onJumpToSingleQuestion,
  onExportPdf,
  onExitSheetMode,
}: FullPaperSheetViewProps) {
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [openAnswerMap, setOpenAnswerMap] = useState<Record<string, boolean>>({});
  const [openFolioMap, setOpenFolioMap] = useState<Record<string, boolean>>({});
  const ledgerAnchorMap = buildLedgerAnchorMap(cards);

  const mcqList = questions.filter((q) => q.type === '选择题');
  const essayList = questions.filter((q) => q.type !== '选择题');

  const computedSections: Array<{
    key: string;
    title: string;
    scoreEachLabel: string;
    items: Array<{ globalIdx: number; q: MockQuestion }>;
  }> = [];

  if (sections && sections.length > 0) {
    for (const sec of sections) {
      const slice = questions.slice(sec.startIdx, sec.endIdx + 1);
      if (slice.length > 0) {
        computedSections.push({
          key: sec.key,
          title: sec.title,
          scoreEachLabel: `${sec.scoreEach} 分`,
          items: slice.map((q, i) => ({ globalIdx: sec.startIdx + i, q })),
        });
      }
    }
  } else {
    if (mcqList.length > 0) {
      computedSections.push({
        key: 'mcq',
        title: `一、选择题（共 ${mcqList.length} 题）`,
        scoreEachLabel: '',
        items: mcqList.map((q) => ({ globalIdx: questions.indexOf(q), q })),
      });
    }
    if (essayList.length > 0) {
      computedSections.push({
        key: 'essay',
        title: `二、解答题（共 ${essayList.length} 题）`,
        scoreEachLabel: '',
        items: essayList.map((q) => ({ globalIdx: questions.indexOf(q), q })),
      });
    }
  }

  const resolvedScore =
    totalScore ??
    (mcqList.length === 20 && essayList.length === 6 ? 100 : mcqList.length * 2 + essayList.length * 10);

  const toggleAll = () => {
    const next = !showAllAnswers;
    setShowAllAnswers(next);
    if (!next) setOpenAnswerMap({});
  };

  return (
    <section className="full-paper-sheet" aria-label="整卷排版阅览">
      <header className="full-paper-sheet__head">
        <div className="full-paper-sheet__title-wrap">
          <span className="badge badge--accent num">
            整卷模式 · {questions.length} 题 · 满分 {resolvedScore} 分
          </span>
          <h2 className="full-paper-sheet__title">{title}</h2>
          {subtitle && <p className="full-paper-sheet__sub">{subtitle}</p>}
        </div>

        <div className="full-paper-sheet__actions">
          <button type="button" className="btn btn--primary btn--sm" onClick={() => onExportPdf(true)}>
            <Printer size={14} aria-hidden="true" />
            <span>导出含详答 PDF</span>
          </button>
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => onExportPdf(false)}>
            <FileDown size={14} aria-hidden="true" />
            <span>导出空白试卷 PDF</span>
          </button>
          <button type="button" className="btn btn--secondary btn--sm" onClick={toggleAll}>
            {showAllAnswers ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
            <span>{showAllAnswers ? '隐藏全部标答' : '展开全部标答'}</span>
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onExitSheetMode}>
            <Play size={14} aria-hidden="true" />
            <span>切回逐题刷题</span>
          </button>
        </div>
      </header>

      {/* Quick answer-key summary when showing all answers */}
      {showAllAnswers && mcqList.length > 0 && (
        <div className="full-paper-sheet__keys">
          <strong>选择题速查标答</strong>
          <div className="full-paper-sheet__keys-grid num">
            {mcqList.map((q) => {
              const gIdx = questions.indexOf(q);
              return (
                <span key={q.id} className="full-paper-sheet__key-pill">
                  <span>{gIdx + 1}.</span>
                  <strong>{(q.answerKeys ?? []).join('') || '—'}</strong>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {computedSections.map((sec) => (
        <div key={sec.key} className="full-paper-sec">
          <h3 className="full-paper-sec__title">{sec.title}</h3>
          <div className="full-paper-sec__list">
            {sec.items.map(({ globalIdx, q }) => {
              const isOpen = showAllAnswers || Boolean(openAnswerMap[q.id]);
              const folioOpen = Boolean(openFolioMap[q.id]);
              return (
                <article key={q.id} className="full-paper-q">
                  <div className="full-paper-q__head">
                    <div className="badge-row">
                      <span className="badge badge--accent num">第 {globalIdx + 1} 题</span>
                      <span className="badge">{q.type}</span>
                      <span className="badge num">{sec.scoreEachLabel || q.score}</span>
                    </div>
                    <div className="btn-group">
                      <button
                        type="button"
                        className="btn btn--ghost btn--xs"
                        onClick={() => onJumpToSingleQuestion(globalIdx)}
                      >
                        <Play size={12} aria-hidden="true" />
                        <span>单题作答</span>
                      </button>
                      <button
                        type="button"
                        className={isOpen ? 'btn btn--secondary btn--xs' : 'btn btn--primary btn--xs'}
                        onClick={() =>
                          setOpenAnswerMap((prev) => ({ ...prev, [q.id]: !isOpen }))
                        }
                      >
                        {isOpen ? <EyeOff size={12} aria-hidden="true" /> : <Eye size={12} aria-hidden="true" />}
                        <span>{isOpen ? '收起解析' : '看标答与详析'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="full-paper-q__stem">
                    <RichExamContent markdown={q.stemMarkdown} />
                  </div>

                  {q.options.length > 0 && (
                    <div className="full-paper-q__opts">
                      {q.options.map((o) => {
                        const isCorrectOpt = isOpen && Boolean(q.answerKeys?.includes(o.key));
                        return (
                          <div
                            key={o.key}
                            className={
                              isCorrectOpt
                                ? 'full-paper-q__opt full-paper-q__opt--ok'
                                : 'full-paper-q__opt'
                            }
                          >
                            <strong className="num">{o.key}.</strong>
                            <span>
                              <RichInline text={o.text} />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {isOpen && (
                    <div className="role-card role-card--guide full-paper-q__ans">
                      <RichExamContent markdown={q.answerMarkdown} />
                      {q.textbookRefs && q.textbookRefs.length > 0 && (
                        <div className="browse-folio-wrap" style={{ marginTop: 'var(--space-3)' }}>
                          <button
                            type="button"
                            className="btn btn--secondary btn--xs"
                            onClick={() =>
                              setOpenFolioMap((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                            }
                          >
                            <BookOpen size={13} aria-hidden="true" />
                            <span>
                              {folioOpen
                                ? '收起教材金橙原句与书旁批注'
                                : `展开教材金橙原句与书旁批注（${q.textbookRefs.length} 处）`}
                            </span>
                          </button>
                          {folioOpen && (
                            <AnswerTextbookFolioSection
                              scopeId={`sheet-${q.id}`}
                              refs={q.textbookRefs}
                              anchorMap={ledgerAnchorMap}
                              userState={userState}
                              heading="对应教材金橙原句与书旁批注"
                              onToggleChecked={onToggleChecked}
                              onUpdateCustomNote={onUpdateCustomNote}
                              onOpenContext={onOpenContext}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
