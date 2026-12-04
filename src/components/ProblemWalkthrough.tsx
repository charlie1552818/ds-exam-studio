import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  History,
  Presentation,
  RotateCcw,
  StepForward,
  XCircle,
} from 'lucide-react';
import type { Chapter, Problem, UserAnnotationState } from '../types';
import { DiagramRenderer } from './InteractiveDiagrams';
import { LocatorBar, VerbatimCitationBlock } from './VerbatimLocatorBar';
import { RichExamContent, RichInline } from './RichExamContent';
import { parsePptRefChips } from '../utils/pptRefParser';

type SelfRating = 'mastered' | 'fuzzy' | 'missed';
const RATING_LABELS: Record<SelfRating, string> = {
  mastered: '已掌握',
  fuzzy: '有点模糊',
  missed: '不会（需重刷）',
};

function formatTime(ts: number): string {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${mi}`;
}

interface Props {
  chapters: Chapter[];
  problems: Problem[];
  selectedChapter: string;
  selectedProblemId: string;
  studyMode: 'practice' | 'guided' | 'blind';
  userState: UserAnnotationState;
  onSelectChapter: (chId: string) => void;
  onSelectProblem: (pid: string) => void;
  onChangeStudyMode: (mode: 'practice' | 'guided' | 'blind') => void;
  onToggleChecked: (key: string) => void;
  onToggleSolved: (pid: string) => void;
  onPracticeMcqPick: (pid: string, label: string, isCorrect: boolean) => void;
  onPracticeDraftChange: (pid: string, draft: string) => void;
  onPracticeRate: (pid: string, rating: SelfRating) => void;
  onPracticeReset: (pid: string) => void;
  onOpenContext: (corpusId: string, highlight?: string) => void;
  onOpenPptRef: (docFile: string, slideNum: number, highlight?: string) => void;
}

type TypeFilter = 'all' | 'mcq' | 'short_answer' | 'calculation' | 'comprehensive' | 'exam654' | 'exam592';

async function copyText(str: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(str);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = str;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
  return true;
}

export function ProblemWalkthrough({
  chapters,
  problems,
  selectedChapter,
  selectedProblemId,
  studyMode,
  userState,
  onSelectChapter,
  onSelectProblem,
  onChangeStudyMode,
  onToggleChecked,
  onToggleSolved,
  onPracticeMcqPick,
  onPracticeDraftChange,
  onPracticeRate,
  onPracticeReset,
  onOpenContext,
  onOpenPptRef,
}: Props) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [revealedCount, setRevealedCount] = useState<number>(99);
  const [showAnswerInBlind, setShowAnswerInBlind] = useState(false);
  const [practiceSubmittedMap, setPracticeSubmittedMap] = useState<Record<string, boolean>>({});
  const [practiceShowFullMap, setPracticeShowFullMap] = useState<Record<string, boolean>>({});
  const [historyOpenMap, setHistoryOpenMap] = useState<Record<string, boolean>>({});
  const [selectedMcqGuess, setSelectedMcqGuess] = useState<string | null>(null);
  const [copiedWhich, setCopiedWhich] = useState<string | null>(null);

  const visibleProblems = useMemo(() => {
    return problems.filter((p) => {
      if (selectedChapter !== 'all' && p.chapterId !== selectedChapter) return false;
      if (typeFilter === 'mcq' && p.type !== 'mcq') return false;
      if (typeFilter === 'short_answer' && p.type !== 'short_answer') return false;
      if (typeFilter === 'calculation' && p.type !== 'calculation') return false;
      if (typeFilter === 'comprehensive' && p.type !== 'comprehensive') return false;
      if (typeFilter === 'exam654' && !p.id.startsWith('exam654-')) return false;
      if (typeFilter === 'exam592' && !p.id.startsWith('exam592-')) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.trim().toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.stem.toLowerCase().includes(q) ||
        p.sourceBadge.toLowerCase().includes(q) ||
        p.typeLabel.toLowerCase().includes(q)
      );
    });
  }, [problems, selectedChapter, typeFilter, searchTerm]);

  const activeIndex = useMemo(() => {
    const idx = visibleProblems.findIndex((p) => p.id === selectedProblemId);
    return idx >= 0 ? idx : 0;
  }, [visibleProblems, selectedProblemId]);

  const activeProblem = visibleProblems[activeIndex] ?? null;

  const totalUnits = activeProblem
    ? activeProblem.type === 'mcq'
      ? activeProblem.options?.length ?? 0
      : activeProblem.steps.length
    : 0;

  useEffect(() => {
    setSelectedMcqGuess(null);
    setCopiedWhich(null);
    if (studyMode === 'blind') {
      setRevealedCount(0);
      setShowAnswerInBlind(false);
    } else {
      setRevealedCount(99);
      setShowAnswerInBlind(true);
    }
  }, [activeProblem?.id, studyMode]);

  const handleCopyBlock = async (id: string, text: string) => {
    await copyText(text);
    setCopiedWhich(id);
    window.setTimeout(() => setCopiedWhich(null), 1800);
  };

  const renderDirectLocateBar = (prob: Problem) => {
    const pptChips = parsePptRefChips(prob.pptRef, prob.chapterId);
    const tbLocators = prob.triggers.slice(0, 2).map((t) => t.locator);

    return (
      <div className="direct-locate-bar" aria-label="本题直达 PPT 与教材定位">
        <span className="direct-locate-bar__label">一键打开原件定位：</span>
        <div className="mock-q__anchors">
          {pptChips.map((chip) => (
            <button
              key={`${chip.docFile}-${chip.slideNum}`}
              type="button"
              className="btn btn--accent-outline btn--sm mock-anchor-btn"
              onClick={() => onOpenPptRef(chip.docFile, chip.slideNum)}
            >
              <Presentation size={13} aria-hidden="true" />
              <span>直达 PPT：{chip.label}</span>
            </button>
          ))}
          {tbLocators.map((loc, idx) => (
            <button
              key={`${loc.corpusId}-${idx}`}
              type="button"
              className="btn btn--quiet btn--sm mock-anchor-btn"
              onClick={() => onOpenContext(loc.corpusId)}
            >
              <BookOpen size={13} aria-hidden="true" />
              <span>
                直达教材：{loc.section || loc.chapter} {loc.page}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderProblemHistory = (prob: Problem) => {
    const attempts = userState.problemAttempts[prob.id] ?? [];
    const isOpen = Boolean(historyOpenMap[prob.id]);
    if (attempts.length === 0) return null;

    return (
      <div className="practice-history-box">
        <button
          type="button"
          className="btn btn--quiet btn--sm"
          onClick={() =>
            setHistoryOpenMap((prev) => ({ ...prev, [prob.id]: !prev[prob.id] }))
          }
        >
          <History size={13} aria-hidden="true" />
          <span>{isOpen ? '收起本题历史作答' : `查看本题历史作答（${attempts.length} 次）`}</span>
        </button>

        {isOpen && (
          <ul className="attempt-list">
            {attempts.map((a, idx) => (
              <li key={`${a.ts}-${idx}`} className="attempt-list__row">
                <span className="num">{formatTime(a.ts)}</span>
                {a.selected && (
                  <span className={a.isCorrect ? 'tag tag--ok' : 'tag tag--warn'}>
                    选 {a.selected} · {a.isCorrect ? '正确' : '错误'}
                  </span>
                )}
                {a.selfRating && (
                  <span className="tag">自评：{RATING_LABELS[a.selfRating]}</span>
                )}
                {a.draft && <span className="attempt-list__draft">草稿：{a.draft}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div>
      {/* Filter bar: Question Type + Exam Paper + Chapter */}
      <div className="filter-bar">
        <div className="chapter-tabs" role="group" aria-label="按题型与试卷筛选">
          {(
            [
              ['all', `全部真题（${problems.length}）`],
              ['mcq', '选择题'],
              ['short_answer', '代码与高频填空'],
              ['calculation', '计算与画图题'],
              ['comprehensive', '算法设计题'],
              ['exam654', 'A卷闭卷(654)'],
              ['exam592', 'A卷开卷(592)'],
            ] as Array<[TypeFilter, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="chapter-chip"
              aria-pressed={typeFilter === id}
              onClick={() => setTypeFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="segmented" role="group" aria-label="真题复习模式">
          <button
            type="button"
            className="segmented__btn"
            aria-pressed={studyMode === 'practice'}
            onClick={() => onChangeStudyMode('practice')}
          >
            实战自测
          </button>
          <button
            type="button"
            className="segmented__btn"
            aria-pressed={studyMode === 'guided'}
            onClick={() => onChangeStudyMode('guided')}
          >
            完整精讲
          </button>
          <button
            type="button"
            className="segmented__btn"
            aria-pressed={studyMode === 'blind'}
            onClick={() => onChangeStudyMode('blind')}
          >
            盲测遮挡
          </button>
        </div>
      </div>

      {/* Chapter sub-filter */}
      <div className="filter-bar" style={{ marginTop: '-8px' }}>
        <div className="chapter-tabs" role="group" aria-label="按章节筛选真题">
          <button
            type="button"
            className="chapter-chip"
            aria-pressed={selectedChapter === 'all'}
            onClick={() => onSelectChapter('all')}
          >
            全部章节
          </button>
          {chapters
            .filter((ch) => problems.some((p) => p.chapterId === ch.id))
            .map((ch) => (
              <button
                key={ch.id}
                type="button"
                className="chapter-chip"
                aria-pressed={selectedChapter === ch.id}
                onClick={() => onSelectChapter(ch.id)}
              >
                第{ch.num}章 {ch.title}
              </button>
            ))}
        </div>
      </div>

      <div className="workbench-grid">
        <aside className="index-rail" aria-label="真题题型回顾目录">
          <div className="rail-search">
            <label htmlFor="prob-search" className="visually-hidden">
              筛选真题标题或题干
            </label>
            <input
              id="prob-search"
              type="search"
              className="text-input"
              placeholder="搜真题关键词（如 KMP、AOE、哈夫曼）…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {visibleProblems.length === 0 ? (
            <div className="state-panel">
              <p>当前筛选条件下没有匹配的真题精讲。</p>
              <button
                type="button"
                className="btn btn--quiet btn--sm"
                onClick={() => {
                  setTypeFilter('all');
                  setSearchTerm('');
                  onSelectChapter('all');
                }}
              >
                重置全部筛选
              </button>
            </div>
          ) : (
            <ul className="rail-list">
              {visibleProblems.map((p) => {
                const solved = Boolean(userState.solvedProblems[p.id]);
                return (
                  <li key={p.id} className="rail-item">
                    <button
                      type="button"
                      className="rail-item__btn"
                      aria-current={activeProblem?.id === p.id ? 'true' : undefined}
                      onClick={() => onSelectProblem(p.id)}
                    >
                      <span className="rail-item__meta">
                        <span>{p.typeLabel}</span>
                        <span className={solved ? 'rail-item__done' : ''}>
                          {solved ? '已掌握' : p.sourceBadge.split(' ')[0]}
                        </span>
                      </span>
                      <span className="rail-item__title">{p.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <section className="desk" aria-label="真题精讲主工作区">
          {!activeProblem ? (
            <div className="state-panel">
              <p>请从左侧列表选择一道真题开始精讲或实战自测。</p>
            </div>
          ) : (
            <>
              <header className="desk-header">
                <div className="desk-header__top">
                  <div className="source-row">
                    <span className="tag tag--accent">{activeProblem.sourceBadge}</span>
                    <span className="tag">{activeProblem.typeLabel}</span>
                    {activeProblem.diagramType && <span className="tag tag--ok">含交互图解</span>}
                  </div>
                  <div className="mock-pager">
                    <button
                      type="button"
                      className="btn btn--quiet btn--sm"
                      disabled={activeIndex <= 0}
                      onClick={() => onSelectProblem(visibleProblems[activeIndex - 1].id)}
                    >
                      <ArrowLeft size={13} aria-hidden="true" />
                      上一题
                    </button>
                    <span className="tag num">
                      {activeIndex + 1} / {visibleProblems.length}
                    </span>
                    <button
                      type="button"
                      className="btn btn--quiet btn--sm"
                      disabled={activeIndex >= visibleProblems.length - 1}
                      onClick={() => onSelectProblem(visibleProblems[activeIndex + 1].id)}
                    >
                      下一题
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={
                        userState.solvedProblems[activeProblem.id]
                          ? 'btn btn--primary btn--sm'
                          : 'btn btn--quiet btn--sm'
                      }
                      onClick={() => onToggleSolved(activeProblem.id)}
                    >
                      <CheckCircle2 size={14} aria-hidden="true" />
                      {userState.solvedProblems[activeProblem.id] ? '已掌握' : '标记掌握'}
                    </button>
                  </div>
                </div>
                <h2 className="desk-title">{activeProblem.title}</h2>
              </header>

              {/* Stem */}
              <div className="study-block">
                <div className="study-block__head">
                  <div className="role-bar__left">
                    <span className="role-pill role-pill--question">真题原题题面</span>
                    <span className="role-hint">以下黑边白卡为试卷原始题目文字</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--quiet btn--sm"
                    onClick={() => handleCopyBlock('stem', `${activeProblem.title}\n\n${activeProblem.stem}`)}
                  >
                    {copiedWhich === 'stem' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedWhich === 'stem' ? '已复制题面' : '复制题面'}</span>
                  </button>
                </div>
                <div className="stem-box">
                  <RichExamContent markdown={activeProblem.stem} />
                </div>

                {renderDirectLocateBar(activeProblem)}
                <DiagramRenderer type={activeProblem.diagramType} />
              </div>

              {/* Practice Mode Interactive Box */}
              {studyMode === 'practice' && (
                <div className="study-block">
                  <div className="study-block__head">
                    <h3 className="study-block__title">实战自测区（作答记录自动保存）</h3>
                    <button
                      type="button"
                      className="btn btn--quiet btn--sm"
                      onClick={() => {
                        onPracticeReset(activeProblem.id);
                        setPracticeSubmittedMap((m) => ({ ...m, [activeProblem.id]: false }));
                        setPracticeShowFullMap((m) => ({ ...m, [activeProblem.id]: false }));
                      }}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      重置重刷本题
                    </button>
                  </div>

                  {activeProblem.type === 'mcq' && activeProblem.options ? (
                    <div className="practice-mcq-list">
                      {activeProblem.options.map((opt) => {
                        const picked = userState.problemMcqPicks[activeProblem.id];
                        const isPicked = picked === opt.label;
                        const isAnswered = Boolean(picked);
                        let cls = 'mock-opt-btn';
                        if (isAnswered && opt.isCorrect) cls += ' mock-opt-btn--correct';
                        else if (isAnswered && isPicked && !opt.isCorrect) cls += ' mock-opt-btn--wrong';
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            className={cls}
                            onClick={() =>
                              onPracticeMcqPick(activeProblem.id, opt.label, opt.isCorrect)
                            }
                          >
                            <span className="mock-opt-key">{opt.label}</span>
                            <span className="mock-opt-text">
                              <RichInline text={opt.optionText} />
                            </span>
                            {isAnswered && opt.isCorrect && (
                              <CheckCircle2 size={16} className="mock-opt-icon" />
                            )}
                            {isAnswered && isPicked && !opt.isCorrect && (
                              <XCircle size={16} className="mock-opt-icon" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="practice-draft-wrap">
                      <label htmlFor={`draft-${activeProblem.id}`} className="visually-hidden">
                        写下你的解题草稿或伪代码
                      </label>
                      <textarea
                        id={`draft-${activeProblem.id}`}
                        className="personal-note-input"
                        rows={5}
                        placeholder="先在这里自己写出关键公式、填空代码、栈状态表或伪代码思路，再点「提交核对标准答案」…"
                        value={userState.problemDrafts[activeProblem.id] ?? ''}
                        onChange={(e) => onPracticeDraftChange(activeProblem.id, e.target.value)}
                      />
                      <div className="practice-draft-actions">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => {
                            setPracticeSubmittedMap((m) => ({ ...m, [activeProblem.id]: true }));
                            setPracticeShowFullMap((m) => ({ ...m, [activeProblem.id]: true }));
                          }}
                        >
                          <Eye size={14} aria-hidden="true" />
                          提交并核对标准解答
                        </button>
                        <div className="mock-pager">
                          <span className="tag">自评掌握度：</span>
                          {(['mastered', 'fuzzy', 'missed'] as SelfRating[]).map((r) => (
                            <button
                              key={r}
                              type="button"
                              className={
                                userState.problemRatings[activeProblem.id] === r
                                  ? 'btn btn--accent-outline btn--sm'
                                  : 'btn btn--quiet btn--sm'
                              }
                              onClick={() => onPracticeRate(activeProblem.id, r)}
                            >
                              {RATING_LABELS[r]}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {renderProblemHistory(activeProblem)}
                </div>
              )}

              {/* Blind Mode Controls */}
              {studyMode === 'blind' && (
                <div className="blind-controls">
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={revealedCount >= totalUnits}
                    onClick={() => setRevealedCount((c) => Math.min(totalUnits, c + 1))}
                  >
                    <StepForward size={14} aria-hidden="true" />
                    逐步揭晓下一解析步（{Math.min(revealedCount, totalUnits)}/{totalUnits}）
                  </button>
                  <button
                    type="button"
                    className="btn btn--quiet btn--sm"
                    onClick={() => {
                      setRevealedCount(99);
                      setShowAnswerInBlind(true);
                    }}
                  >
                    <Eye size={14} aria-hidden="true" />
                    全部展开
                  </button>
                  <button
                    type="button"
                    className="btn btn--quiet btn--sm"
                    onClick={() => {
                      setRevealedCount(0);
                      setShowAnswerInBlind(false);
                    }}
                  >
                    <EyeOff size={14} aria-hidden="true" />
                    重新遮挡
                  </button>
                </div>
              )}

              {/* Triggers */}
              {(studyMode === 'guided' ||
                (studyMode === 'practice' &&
                  (Boolean(userState.problemMcqPicks[activeProblem.id]) ||
                    Boolean(practiceSubmittedMap[activeProblem.id]) ||
                    Boolean(practiceShowFullMap[activeProblem.id]))) ||
                (studyMode === 'blind' && revealedCount > 0)) && (
                <>
                  {activeProblem.triggers.length > 0 && (
                    <div className="study-block">
                      <h3 className="study-block__title">一、审题触发信号（看到什么词就想到什么考点）</h3>
                      <div className="trigger-grid">
                        {activeProblem.triggers.map((t, idx) => (
                          <div key={idx} className="trigger-card">
                            <div className="trigger-card__clause">「{t.stemClause}」</div>
                            <div className="trigger-card__kp">→ {t.knowledgePoint}</div>
                            <p className="trigger-card__why">{t.why}</p>
                            <LocatorBar locator={t.locator} onOpenContext={onOpenContext} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Options breakdown for MCQ */}
                  {activeProblem.type === 'mcq' && activeProblem.options && (
                    <div className="study-block">
                      <h3 className="study-block__title">二、逐项排除与考点拆解</h3>
                      <div className="step-stack">
                        {activeProblem.options.slice(0, revealedCount).map((opt) => (
                          <article
                            key={opt.label}
                            className={
                              opt.isCorrect ? 'step-card step-card--correct' : 'step-card'
                            }
                          >
                            <header className="step-card__head">
                              <strong>
                                选项 {opt.label}：{opt.optionText}
                              </strong>
                              <span className={opt.isCorrect ? 'tag tag--ok' : 'tag'}>
                                {opt.examReadyVerdict}
                              </span>
                            </header>
                            <p className="step-card__body">
                              <RichInline text={opt.teacherWalkthrough} />
                            </p>
                            <div className="step-card__note">旁批：{opt.marginNote}</div>
                            {opt.citations.map((c, ci) => (
                              <VerbatimCitationBlock
                                key={ci}
                                citation={c}
                                onOpenContext={onOpenContext}
                              />
                            ))}
                          </article>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Step-by-step walkthrough */}
                  <div className="study-block">
                    <div className="role-bar">
                      <div className="role-bar__left">
                        <span className="role-pill role-pill--answer">辅导精讲与解题步骤</span>
                        <h3 className="study-block__title" style={{ margin: 0 }}>
                          {activeProblem.type === 'mcq' ? '核心推导逻辑' : '分步解题精讲'}
                        </h3>
                      </div>
                      <span className="role-hint">以下为助教拆解与辅导文字，非原题文字</span>
                    </div>
                    <div className="step-stack">
                      {activeProblem.steps.slice(0, revealedCount).map((st, idx) => (
                        <article
                          key={idx}
                          className={
                            st.kind === 'derivation' ? 'step-card step-card--derive' : 'step-card'
                          }
                        >
                          <header className="step-card__head">
                            <strong>{st.title}</strong>
                            <span className="tag">
                              {st.kind === 'textbook'
                                ? '教材原话'
                                : st.kind === 'ppt_priority'
                                  ? 'PPT 核心'
                                  : st.derivedFromDefinition ?? '严格推导'}
                            </span>
                          </header>
                          <div className="step-card__body">
                            <RichExamContent markdown={st.teacherWalkthrough} />
                          </div>
                          <div className="step-card__note">考场速记：{st.marginNote}</div>
                          {st.citations.map((c, ci) => (
                            <VerbatimCitationBlock
                              key={ci}
                              citation={c}
                              onOpenContext={onOpenContext}
                            />
                          ))}
                        </article>
                      ))}
                    </div>
                  </div>

                  {/* Exam-ready answer */}
                  {(studyMode !== 'blind' || showAnswerInBlind || revealedCount >= totalUnits) && (
                    <div className="study-block">
                      <div className="study-block__head">
                        <h3 className="study-block__title">考场标准满分答案</h3>
                        <button
                          type="button"
                          className="btn btn--quiet btn--sm"
                          onClick={() => handleCopyBlock('ans', activeProblem.examReadyAnswer)}
                        >
                          {copiedWhich === 'ans' ? <Check size={13} /> : <Copy size={13} />}
                          <span>{copiedWhich === 'ans' ? '已复制答案' : '复制标准答案'}</span>
                        </button>
                      </div>
                      <div className="answer-panel">
                        <RichExamContent markdown={activeProblem.examReadyAnswer} />
                      </div>

                      <div className="recap-box">
                        <div>
                          <strong>一句话核心：</strong>
                          <RichInline text={activeProblem.closingRecap.oneSentenceCore} />
                        </div>
                        <div>
                          <strong>防坑条件：</strong>
                          <RichInline text={activeProblem.closingRecap.keyConditions} />
                        </div>
                        <div>
                          <strong>触发情景：</strong>
                          <RichInline text={activeProblem.closingRecap.whyTriggered} />
                        </div>
                      </div>

                      {/* Annotation checklist */}
                      {activeProblem.annotationBundle.length > 0 && (
                        <div className="bundle-checklist">
                          {activeProblem.annotationBundle.map((b) => {
                            const checked = Boolean(userState.checkedIds[b.id]);
                            return (
                              <label key={b.id} className="check-toggle">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => onToggleChecked(b.id)}
                                />
                                <span>
                                  [{b.sourceTag}] {b.note}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Unused state safeguard */}
              {selectedMcqGuess && <span className="visually-hidden">{selectedMcqGuess}</span>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
