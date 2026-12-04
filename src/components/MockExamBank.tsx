import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  History,
  List,
  Play,
  Presentation,
  RotateCcw,
  Send,
  Shuffle,
  TrendingUp,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  Chapter,
  ContextDrawerTarget,
  MockExamDataset,
  MockPaper,
  MockPaperSubmission,
  MockPracticeState,
  MockQuestion,
  MockQuestionType,
} from '../types';
import { RichExamContent, RichInline } from './RichExamContent';
import { DiagramRenderer } from './InteractiveDiagrams';

type PdfOpenTarget = Extract<ContextDrawerTarget, { kind: 'pdf' }>;
type BankTab = 'paper' | 'custom' | 'wrong' | 'bookmark' | 'browse';
type QuizRuleMode = 'instant' | 'exam';
type SelfRating = 'mastered' | 'fuzzy' | 'missed';

const RATING_LABELS: Record<SelfRating, string> = {
  mastered: '已掌握',
  fuzzy: '有点模糊',
  missed: '不会（加入错题）',
};

function formatTime(ts: number): string {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${mi}`;
}

function isExactMatch(selected: string[], answerKeys?: string[]): boolean {
  if (!answerKeys || answerKeys.length === 0 || selected.length === 0) return false;
  return [...selected].sort().join('') === [...answerKeys].sort().join('');
}

function getGradeResult(
  q: MockQuestion,
  practiceState: MockPracticeState,
): 'ungraded' | 'correct' | 'wrong' {
  if (!q.answerKeys || q.answerKeys.length === 0) return 'ungraded';
  const sel = practiceState.selectedOptions[q.dedupeKey] ?? [];
  const submitted = Boolean(practiceState.submittedKeys[q.dedupeKey]);
  if (sel.length === 0 || !submitted) return 'ungraded';
  return isExactMatch(sel, q.answerKeys) ? 'correct' : 'wrong';
}

function isCurrentlyWrong(q: MockQuestion, practiceState: MockPracticeState): boolean {
  if (getGradeResult(q, practiceState) === 'wrong') return true;
  if (practiceState.selfRatings[q.dedupeKey] === 'missed') return true;
  const hist = practiceState.attemptHistory[q.dedupeKey];
  if (!hist || hist.length === 0) return false;
  const latest = hist[0];
  return latest.isCorrect === false || latest.selfRating === 'missed';
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function AccuracyTrendChart({ submissions }: { submissions: MockPaperSubmission[] }) {
  const ordered = [...submissions].reverse().slice(-15); // chronological, last 15 rounds
  if (ordered.length === 0) {
    return (
      <div className="state-panel">
        <p>完成任意一轮刷题并点击「交卷计分 / 记录本轮正确率」后，这里会自动绘制你的历次正确率提升曲线！</p>
      </div>
    );
  }

  const W = 680;
  const H = 196;
  const padL = 44;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xOf = (idx: number) =>
    ordered.length === 1 ? padL + innerW / 2 : padL + (idx / (ordered.length - 1)) * innerW;
  const yOf = (pct: number) => padT + innerH * (1 - Math.max(0, Math.min(100, pct)) / 100);

  const pts = ordered.map((s, i) => ({ x: xOf(i), y: yOf(s.accuracyPct), sub: s, idx: i + 1 }));
  const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="accuracy-chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="diagram-svg" role="img" aria-label="历次刷题正确率走势图">
        <rect x="0" y="0" width={W} height={H} fill="#F8F6F1" />
        {/* Horizontal reference lines */}
        {[0, 60, 85, 100].map((v) => {
          const y = yOf(v);
          const stroke = v === 85 ? '#2B6B46' : v === 60 ? '#A83324' : '#CFC8BA';
          return (
            <g key={v}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={stroke}
                strokeWidth={v === 60 || v === 85 ? 1.1 : 0.8}
                strokeDasharray={v === 60 || v === 85 ? '4 3' : undefined}
                opacity={0.7}
              />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#66635B" fontFamily="monospace">
                {v}%
              </text>
            </g>
          );
        })}
        <text x={W - padR} y={yOf(85) - 4} textAnchor="end" fontSize="9.5" fill="#2B6B46">
          优秀线 85%
        </text>
        <text x={W - padR} y={yOf(60) - 4} textAnchor="end" fontSize="9.5" fill="#A83324">
          及格线 60%
        </text>

        {/* Trend polyline */}
        {pts.length > 1 && (
          <polyline fill="none" stroke="#1E4DB7" strokeWidth="2.4" points={polyline} />
        )}

        {/* Nodes & labels */}
        {pts.map((p) => {
          const col = p.sub.accuracyPct >= 85 ? '#2B6B46' : p.sub.accuracyPct >= 60 ? '#1E4DB7' : '#A83324';
          return (
            <g key={p.sub.id}>
              <circle cx={p.x} cy={p.y} r="5.5" fill={col} stroke="#F8F6F1" strokeWidth="1.8" />
              <text x={p.x} y={Math.max(13, p.y - 9)} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={col}>
                {p.sub.accuracyPct}%
              </text>
              <text x={p.x} y={H - 12} textAnchor="middle" fontSize="9.5" fill="#66635B">
                第{p.idx}次
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface MockExamBankProps {
  dataset: MockExamDataset | null;
  loading: boolean;
  error: string | null;
  onRetryLoad: () => void;
  chapters: Chapter[];
  initialChapterFilter?: string;
  initialPaperId?: number;
  initialJumpNonce?: number;
  practiceState: MockPracticeState;
  onToggleDone: (dedupeKey: string) => void;
  onToggleBookmark: (dedupeKey: string) => void;
  onRecordOptionSelect: (
    dedupeKey: string,
    optionKey: string,
    isMulti: boolean,
    instantGrade: boolean,
    answerKeys: string[] | undefined,
    round: number,
  ) => void;
  onSubmitMultiOption: (
    dedupeKey: string,
    answerKeys: string[] | undefined,
    round: number,
  ) => void;
  onRecordSubjective: (
    dedupeKey: string,
    rating: SelfRating,
    mode: 'exam' | 'instant',
    round: number,
  ) => void;
  onResetQuestionRound: (dedupeKey: string) => void;
  onSubmitExamRound: (
    paperId: number,
    paperTitle: string,
    round: number,
    questions: MockQuestion[],
  ) => MockPaperSubmission;
  onStartNewRound: (paperId: number, dedupeKeys: string[]) => void;
  onUpdateSelfNote: (dedupeKey: string, note: string) => void;
  onImportPracticeState: (state: MockPracticeState) => void;
  onOpenContext: (corpusId: string, highlight?: string) => void;
  onOpenPptRef: (docFile: string, slideNum: number, highlight?: string) => void;
  onOpenPdf: (target: PdfOpenTarget) => void;
  onJumpToDeepProblem: (problemId: string) => void;
}

export function MockExamBank({
  dataset,
  loading,
  error,
  onRetryLoad,
  chapters,
  initialChapterFilter,
  initialPaperId,
  initialJumpNonce,
  practiceState,
  onToggleBookmark,
  onRecordOptionSelect,
  onSubmitMultiOption,
  onRecordSubjective,
  onResetQuestionRound,
  onSubmitExamRound,
  onStartNewRound,
  onUpdateSelfNote,
  onImportPracticeState,
  onOpenContext,
  onOpenPptRef,
  onOpenPdf,
  onJumpToDeepProblem,
}: MockExamBankProps) {
  const [bankTab, setBankTab] = useState<BankTab>('paper');
  const [selectedPaperId, setSelectedPaperId] = useState<number>(1);
  const [quizRuleMode, setQuizRuleMode] = useState<QuizRuleMode>('instant');
  const [onlyObjective, setOnlyObjective] = useState<boolean>(false);
  const [curIndex, setCurIndex] = useState<number>(0);
  const [showAnswerMap, setShowAnswerMap] = useState<Record<string, boolean>>({});
  const [showDashboard, setShowDashboard] = useState<boolean>(true);
  const [lastSubmission, setLastSubmission] = useState<MockPaperSubmission | null>(null);
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);

  // Custom quiz generator state
  const [customChapters, setCustomChapters] = useState<string[]>([
    'ch1',
    'ch2',
    'ch3',
    'ch4',
    'ch5',
    'ch6',
    'ch7',
    'ch8',
  ]);
  const [customOnlyObj, setCustomOnlyObj] = useState<boolean>(true);
  const [customCount, setCustomCount] = useState<number>(20);
  const [customShuffle, setCustomShuffle] = useState<boolean>(true);
  const [customSessionIds, setCustomSessionIds] = useState<string[]>([]);
  const [customSessionId, setCustomSessionId] = useState<number>(1001);
  const [customSessionTitle, setCustomSessionTitle] = useState<string>('自由组卷冲刺 #1');

  // Browse search state
  const [browseChapter, setBrowseChapter] = useState<string>('all');
  const [browseType, setBrowseType] = useState<'all' | MockQuestionType>('all');
  const [browseQuery, setBrowseQuery] = useState<string>('');
  const [browsePage, setBrowsePage] = useState<number>(1);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // React to deep jumps from KnowledgeFramework
  useEffect(() => {
    if (!initialJumpNonce) return;
    if (initialPaperId !== undefined) {
      setSelectedPaperId(initialPaperId);
      setBankTab('paper');
      setCurIndex(0);
      setLastSubmission(null);
    } else if (initialChapterFilter && initialChapterFilter !== 'all') {
      setCustomChapters([initialChapterFilter]);
      setCustomOnlyObj(true);
      setCustomCount(30);
      setBankTab('custom');
      if (dataset) {
        const pool = dataset.questions.filter(
          (q) => q.chapterId === initialChapterFilter && Boolean(q.answerKeys?.length),
        );
        const picked = shuffleArray(pool).slice(0, 30);
        const chObj = chapters.find((c) => c.id === initialChapterFilter);
        setCustomSessionIds(picked.map((q) => q.id));
        setCustomSessionId((n) => n + 1);
        setCustomSessionTitle(`${chObj?.title ?? initialChapterFilter} 客观题冲刺（${picked.length}题）`);
        setCurIndex(0);
        setLastSubmission(null);
      }
    }
  }, [initialJumpNonce, initialPaperId, initialChapterFilter, dataset, chapters]);

  const qById = useMemo(() => {
    const m = new Map<string, MockQuestion>();
    dataset?.questions.forEach((q) => m.set(q.id, q));
    return m;
  }, [dataset]);

  const wrongQuestions = useMemo(() => {
    if (!dataset) return [];
    return dataset.questions.filter((q) => isCurrentlyWrong(q, practiceState));
  }, [dataset, practiceState]);

  const bookmarkedQuestions = useMemo(() => {
    if (!dataset) return [];
    return dataset.questions.filter((q) => Boolean(practiceState.bookmarkedKeys[q.dedupeKey]));
  }, [dataset, practiceState]);

  // Active deck resolution
  const activeDeckInfo = useMemo<{
    deckId: number;
    title: string;
    questions: MockQuestion[];
  }>(() => {
    if (!dataset) return { deckId: 1, title: '', questions: [] };
    if (bankTab === 'paper') {
      const paper: MockPaper | undefined =
        dataset.papers.find((p) => p.id === selectedPaperId) ?? dataset.papers[0];
      if (!paper) return { deckId: 1, title: '', questions: [] };
      let qs = paper.questionIds
        .map((id) => qById.get(id))
        .filter((x): x is MockQuestion => Boolean(x));
      if (onlyObjective) {
        qs = qs.filter((q) => Boolean(q.answerKeys && q.answerKeys.length > 0));
      }
      return { deckId: paper.id, title: paper.title, questions: qs };
    }
    if (bankTab === 'custom') {
      const qs = customSessionIds
        .map((id) => qById.get(id))
        .filter((x): x is MockQuestion => Boolean(x));
      return { deckId: customSessionId, title: customSessionTitle, questions: qs };
    }
    if (bankTab === 'wrong') {
      return { deckId: -900, title: `错题本专练（${wrongQuestions.length} 题）`, questions: wrongQuestions };
    }
    if (bankTab === 'bookmark') {
      return {
        deckId: -901,
        title: `收藏夹复习（${bookmarkedQuestions.length} 题）`,
        questions: bookmarkedQuestions,
      };
    }
    return { deckId: 0, title: '', questions: [] };
  }, [
    dataset,
    bankTab,
    selectedPaperId,
    onlyObjective,
    qById,
    customSessionIds,
    customSessionId,
    customSessionTitle,
    wrongQuestions,
    bookmarkedQuestions,
  ]);

  const activeQuestions = activeDeckInfo.questions;
  const safeIndex = Math.max(0, Math.min(activeQuestions.length - 1, curIndex));
  const currentQ = activeQuestions[safeIndex] ?? null;
  const currentRound = practiceState.paperRounds[activeDeckInfo.deckId] ?? 1;

  // Live accuracy KPIs across all submissions
  const dashboardStats = useMemo(() => {
    const subs = practiceState.paperSubmissions;
    const totalRounds = subs.length;
    const avgAcc =
      totalRounds > 0
        ? Math.round(subs.reduce((sum, s) => sum + s.accuracyPct, 0) / totalRounds)
        : null;
    const bestAcc = totalRounds > 0 ? Math.max(...subs.map((s) => s.accuracyPct)) : null;
    const latestAcc = totalRounds > 0 ? subs[0].accuracyPct : null;

    // Also compute current-deck live stats
    let deckObjTotal = 0;
    let deckObjDone = 0;
    let deckObjCorrect = 0;
    for (const q of activeQuestions) {
      if (q.answerKeys && q.answerKeys.length > 0) {
        deckObjTotal += 1;
        const g = getGradeResult(q, practiceState);
        if (g === 'correct') {
          deckObjDone += 1;
          deckObjCorrect += 1;
        } else if (g === 'wrong') {
          deckObjDone += 1;
        }
      }
    }
    return { totalRounds, avgAcc, bestAcc, latestAcc, deckObjTotal, deckObjDone, deckObjCorrect };
  }, [practiceState, activeQuestions]);

  // Browse list filtering
  const browseList = useMemo(() => {
    if (!dataset) return [];
    const q = browseQuery.trim().toLowerCase();
    return dataset.questions.filter((item) => {
      if (browseChapter !== 'all' && item.chapterId !== browseChapter) return false;
      if (browseType !== 'all' && item.type !== browseType) return false;
      if (!q) return true;
      return (
        item.stemMarkdown.toLowerCase().includes(q) ||
        item.answerMarkdown.toLowerCase().includes(q) ||
        item.options.some((o) => o.text.toLowerCase().includes(q))
      );
    });
  }, [dataset, browseChapter, browseType, browseQuery]);

  const handleGenerateCustomQuiz = () => {
    if (!dataset) return;
    const chSet = new Set(customChapters);
    let pool = dataset.questions.filter((q) => chSet.has(q.chapterId));
    if (customOnlyObj) {
      pool = pool.filter((q) => Boolean(q.answerKeys && q.answerKeys.length > 0));
    }
    if (customShuffle) {
      pool = shuffleArray(pool);
    }
    const picked = customCount > 0 ? pool.slice(0, customCount) : pool;
    const nextSid = customSessionId + 1;
    const chTag =
      customChapters.length === chapters.length
        ? '全书随机'
        : customChapters.map((c) => (c === 'ch8' ? 'Ch8-9' : c.toUpperCase())).join('+');
    const title = `自由组卷（${chTag} · ${picked.length}题）`;

    // Clear previous selections on picked questions so user starts fresh cleanly
    onStartNewRound(nextSid, picked.map((q) => q.dedupeKey));
    setCustomSessionId(nextSid);
    setCustomSessionIds(picked.map((q) => q.id));
    setCustomSessionTitle(title);
    setCurIndex(0);
    setLastSubmission(null);
    setShowAnswerMap({});
  };

  const handleDrillWrongIds = (ids: string[], label: string) => {
    const picked = ids.map((id) => qById.get(id)).filter((x): x is MockQuestion => Boolean(x));
    if (picked.length === 0) return;
    const nextSid = customSessionId + 1;
    onStartNewRound(nextSid, picked.map((q) => q.dedupeKey));
    setCustomSessionId(nextSid);
    setCustomSessionIds(picked.map((q) => q.id));
    setCustomSessionTitle(label);
    setBankTab('custom');
    setCurIndex(0);
    setLastSubmission(null);
    setShowAnswerMap({});
  };

  const handleSubmitRoundNow = () => {
    if (activeQuestions.length === 0) return;
    const sub = onSubmitExamRound(
      activeDeckInfo.deckId,
      activeDeckInfo.title,
      currentRound,
      activeQuestions,
    );
    setLastSubmission(sub);
    setShowDashboard(true);
    // Reveal answers for graded review
    const rev: Record<string, boolean> = {};
    activeQuestions.forEach((q) => {
      rev[q.dedupeKey] = true;
    });
    setShowAnswerMap((prev) => ({ ...prev, ...rev }));
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(practiceState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ds-exam-studio-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as MockPracticeState;
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.paperSubmissions)) {
          onImportPracticeState(parsed);
        }
      } catch {
        // Ignore invalid json
      }
    };
    reader.readAsText(file);
  };

  if (loading) {
    return (
      <div className="state-panel">
        <p>正在加载 849 道数据结构完整刷题题库（两套 A 卷 + 两次作业 + 西北大学 MOOC 全套 325 题）…</p>
      </div>
    );
  }

  if (error || !dataset) {
    return (
      <div className="state-panel state-panel--error">
        <p>题库加载失败：{error ?? '数据为空'}</p>
        <button type="button" className="btn btn--quiet btn--sm" onClick={onRetryLoad}>
          重新加载题库
        </button>
      </div>
    );
  }

  return (
    <div className="mock-page">
      {/* Top Accuracy Dashboard & Multi-Round KPI Strip */}
      <section className="accuracy-ledger" aria-label="历次刷题正确率追踪仪表盘">
        <div className="accuracy-ledger__head">
          <div>
            <h1 className="ledger-strip__title">循环刷题程序 · 历次正确率追踪中心</h1>
            <p className="ledger-strip__desc">
              收录 {dataset.papers.length} 套完整试卷共 <strong>{dataset.summary.totalQuestions}</strong> 题（其中{' '}
              <strong>{dataset.summary.gradableCount}</strong> 道单选/多选/判断支持自动判分，{' '}
              <strong>{dataset.summary.errataCount}</strong> 处原作业/MOOC 笔误已标注勘误）。支持反复多轮重刷、自由随机抽题，并永久留存每一次交卷的正确率曲线与错题记录。
            </p>
          </div>
          <div className="mock-pager">
            <button
              type="button"
              className="btn btn--accent-outline btn--sm"
              onClick={() => setShowDashboard((v) => !v)}
            >
              <TrendingUp size={14} aria-hidden="true" />
              {showDashboard ? '收起正确率曲线' : `展开历次正确率（${dashboardStats.totalRounds}轮）`}
            </button>
            <button type="button" className="btn btn--quiet btn--sm" onClick={handleExportBackup}>
              <Download size={13} aria-hidden="true" />
              导出进度
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={13} aria-hidden="true" />
              导入备份
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="visually-hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportFile(f);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        <div className="accuracy-kpi-grid">
          <div className="exam-stat">
            <span className="exam-stat__val">{dashboardStats.totalRounds}</span>
            <span className="exam-stat__label">已交卷刷题轮次</span>
          </div>
          <div className="exam-stat">
            <span className="exam-stat__val">
              {dashboardStats.latestAcc !== null ? `${dashboardStats.latestAcc}%` : '—'}
            </span>
            <span className="exam-stat__label">最近一次正确率</span>
          </div>
          <div className="exam-stat">
            <span className="exam-stat__val">
              {dashboardStats.avgAcc !== null
                ? `${dashboardStats.avgAcc}% / ${dashboardStats.bestAcc}%`
                : '—'}
            </span>
            <span className="exam-stat__label">历史平均 / 最高正确率</span>
          </div>
          <div className="exam-stat">
            <span className="exam-stat__val">{wrongQuestions.length}</span>
            <span className="exam-stat__label">当前错题本待消灭</span>
          </div>
        </div>

        {showDashboard && (
          <div className="accuracy-dashboard-body">
            <AccuracyTrendChart submissions={practiceState.paperSubmissions} />

            {practiceState.paperSubmissions.length > 0 && (
              <div className="exam-table-scroll" style={{ marginTop: 'var(--space-sm)' }}>
                <table className="bundle-table">
                  <thead>
                    <tr>
                      <th>时间</th>
                      <th>刷题套卷 / 自由组卷</th>
                      <th>轮次</th>
                      <th>答对 / 客观总题</th>
                      <th>正确率</th>
                      <th>错题数</th>
                      <th>快捷操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {practiceState.paperSubmissions.slice(0, 12).map((sub) => {
                      const pctCls =
                        sub.accuracyPct >= 85
                          ? 'tag tag--ok'
                          : sub.accuracyPct >= 60
                            ? 'tag tag--accent'
                            : 'tag tag--warn';
                      const isExpanded = expandedSubId === sub.id;
                      return (
                        <tr key={sub.id}>
                          <td className="num">{formatTime(sub.ts)}</td>
                          <td>
                            <strong>{sub.paperTitle ?? `套卷 ${sub.paperId}`}</strong>
                          </td>
                          <td className="num">第 {sub.round} 轮</td>
                          <td className="num">
                            {sub.objectiveCorrect} / {sub.objectiveTotal}
                          </td>
                          <td>
                            <span className={`${pctCls} num`}>{sub.accuracyPct}%</span>
                          </td>
                          <td className="num">{sub.wrongQuestionIds.length} 题</td>
                          <td>
                            <div className="mock-pager">
                              {sub.wrongQuestionIds.length > 0 && (
                                <button
                                  type="button"
                                  className="btn btn--accent-outline btn--sm"
                                  onClick={() =>
                                    handleDrillWrongIds(
                                      sub.wrongQuestionIds,
                                      `重刷错题（源自：${sub.paperTitle ?? '历史轮次'} 第${sub.round}轮）`,
                                    )
                                  }
                                >
                                  重刷这 {sub.wrongQuestionIds.length} 道错题
                                </button>
                              )}
                              {sub.wrongQuestionIds.length > 0 && (
                                <button
                                  type="button"
                                  className="btn btn--quiet btn--sm"
                                  onClick={() => setExpandedSubId(isExpanded ? null : sub.id)}
                                >
                                  {isExpanded ? '收起' : '看错题'}
                                </button>
                              )}
                            </div>
                            {isExpanded && (
                              <div className="sub-wrong-preview">
                                {sub.wrongQuestionIds.slice(0, 8).map((wid) => {
                                  const wq = qById.get(wid);
                                  if (!wq) return null;
                                  return (
                                    <div key={wid} className="sub-wrong-item">
                                      <span>
                                        [{wq.id}] {wq.stemMarkdown.slice(0, 48)}…
                                      </span>
                                      <span className="tag tag--ok">
                                        标答 {wq.answerKeys?.join('') ?? '见解析'}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main Mode Tabs */}
      <div className="filter-bar">
        <div className="segmented" role="tablist" aria-label="刷题入口模式">
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={bankTab === 'paper'}
            aria-pressed={bankTab === 'paper'}
            onClick={() => {
              setBankTab('paper');
              setCurIndex(0);
              setLastSubmission(null);
            }}
          >
            按套卷刷题（{dataset.papers.length} 套）
          </button>
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={bankTab === 'custom'}
            aria-pressed={bankTab === 'custom'}
            onClick={() => {
              setBankTab('custom');
              setCurIndex(0);
              setLastSubmission(null);
            }}
          >
            自由组卷冲刺
          </button>
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={bankTab === 'wrong'}
            aria-pressed={bankTab === 'wrong'}
            onClick={() => {
              setBankTab('wrong');
              setCurIndex(0);
              setLastSubmission(null);
            }}
          >
            错题本（{wrongQuestions.length}）
          </button>
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={bankTab === 'bookmark'}
            aria-pressed={bankTab === 'bookmark'}
            onClick={() => {
              setBankTab('bookmark');
              setCurIndex(0);
              setLastSubmission(null);
            }}
          >
            收藏夹（{bookmarkedQuestions.length}）
          </button>
          <button
            type="button"
            role="tab"
            className="segmented__btn"
            aria-selected={bankTab === 'browse'}
            aria-pressed={bankTab === 'browse'}
            onClick={() => setBankTab('browse')}
          >
            全库检索（{dataset.summary.totalQuestions}）
          </button>
        </div>

        {bankTab !== 'browse' && (
          <div className="mock-pager">
            <div className="segmented" role="group" aria-label="判分方式">
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={quizRuleMode === 'instant'}
                onClick={() => setQuizRuleMode('instant')}
              >
                即时判分模式
              </button>
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={quizRuleMode === 'exam'}
                onClick={() => setQuizRuleMode('exam')}
              >
                整卷模考交卷
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mode A: Paper Selector Bar */}
      {bankTab === 'paper' && (
        <div className="study-block">
          <div className="paper-picker-row">
            <label htmlFor="paper-select" className="study-block__title">
              选择刷题套卷：
            </label>
            <select
              id="paper-select"
              className="text-input"
              style={{ maxWidth: '480px' }}
              value={selectedPaperId}
              onChange={(e) => {
                setSelectedPaperId(Number(e.target.value));
                setCurIndex(0);
                setLastSubmission(null);
              }}
            >
              {dataset.papers.map((p) => {
                const r = practiceState.paperRounds[p.id] ?? 1;
                return (
                  <option key={p.id} value={p.id}>
                    套卷 {p.id}：{p.title}（{p.questionCount}题 · {p.typeSummary} · 当前第{r}轮）
                  </option>
                );
              })}
            </select>
            <label className="check-toggle">
              <input
                type="checkbox"
                checked={onlyObjective}
                onChange={(e) => {
                  setOnlyObjective(e.target.checked);
                  setCurIndex(0);
                }}
              />
              <span>仅看可自动判分客观题</span>
            </label>
          </div>
        </div>
      )}

      {/* Mode B: Custom Quiz Generator */}
      {bankTab === 'custom' && (
        <div className="study-block">
          <div className="study-block__head">
            <h3 className="study-block__title">自定义章节与题量随机抽题（反复刷题、独立计正确率）</h3>
            <button type="button" className="btn btn--primary btn--sm" onClick={handleGenerateCustomQuiz}>
              <Shuffle size={14} aria-hidden="true" />
              立即生成新一轮冲刺卷
            </button>
          </div>

          <div className="chapter-tabs" style={{ marginBottom: 'var(--space-sm)' }}>
            <button
              type="button"
              className="chapter-chip"
              aria-pressed={customChapters.length === chapters.length}
              onClick={() => setCustomChapters(chapters.map((c) => c.id))}
            >
              全选 8 章
            </button>
            {chapters.map((ch) => {
              const on = customChapters.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  className="chapter-chip"
                  aria-pressed={on}
                  onClick={() =>
                    setCustomChapters((prev) =>
                      on
                        ? prev.length > 1
                          ? prev.filter((x) => x !== ch.id)
                          : prev
                        : [...prev, ch.id],
                    )
                  }
                >
                  {ch.num === 8 ? '第8–9章' : `第${ch.num}章`} {ch.title}
                </button>
              );
            })}
          </div>

          <div className="custom-quiz-controls">
            <label className="check-toggle">
              <input
                type="checkbox"
                checked={customOnlyObj}
                onChange={(e) => setCustomOnlyObj(e.target.checked)}
              />
              <span>仅抽自动判分客观题（单选/多选/判断）</span>
            </label>
            <label className="check-toggle">
              <input
                type="checkbox"
                checked={customShuffle}
                onChange={(e) => setCustomShuffle(e.target.checked)}
              />
              <span>随机打乱题序</span>
            </label>
            <div className="mock-pager">
              <span className="tag">本轮题量：</span>
              {[10, 20, 30, 50, 0].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  className={customCount === cnt ? 'btn btn--accent-outline btn--sm' : 'btn btn--quiet btn--sm'}
                  onClick={() => setCustomCount(cnt)}
                >
                  {cnt === 0 ? '全部' : `${cnt} 题`}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Active Quiz Submission Result Banner */}
      {lastSubmission && bankTab !== 'browse' && (
        <section className="submission-banner" aria-label="本轮交卷成绩单">
          <div className="submission-banner__top">
            <div className="submission-banner__title">
              <Award size={18} aria-hidden="true" />
              <strong>
                {lastSubmission.paperTitle} · 第 {lastSubmission.round} 轮成绩单
              </strong>
            </div>
            <span
              className={
                lastSubmission.accuracyPct >= 85
                  ? 'tag tag--ok num'
                  : lastSubmission.accuracyPct >= 60
                    ? 'tag tag--accent num'
                    : 'tag tag--warn num'
              }
            >
              本轮正确率：{lastSubmission.accuracyPct}%（答对 {lastSubmission.objectiveCorrect} /{' '}
              {lastSubmission.objectiveTotal} 道客观题）
            </span>
          </div>
          <div className="submission-banner__actions">
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => {
                onStartNewRound(
                  activeDeckInfo.deckId,
                  activeQuestions.map((q) => q.dedupeKey),
                );
                setLastSubmission(null);
                setShowAnswerMap({});
                setCurIndex(0);
              }}
            >
              <Play size={13} aria-hidden="true" />
              开启第 {currentRound + 1} 轮再刷一遍（旧成绩已保留）
            </button>
            {lastSubmission.wrongQuestionIds.length > 0 && (
              <button
                type="button"
                className="btn btn--accent-outline btn--sm"
                onClick={() =>
                  handleDrillWrongIds(
                    lastSubmission.wrongQuestionIds,
                    `消灭本轮错题（${lastSubmission.wrongQuestionIds.length} 题）`,
                  )
                }
              >
                一键重刷本轮 {lastSubmission.wrongQuestionIds.length} 道错题
              </button>
            )}
          </div>
        </section>
      )}

      {/* Interactive Quiz Focus Workbench (Paper / Custom / Wrong / Bookmark) */}
      {bankTab !== 'browse' && (
        <>
          {activeQuestions.length === 0 ? (
            <div className="state-panel">
              {bankTab === 'custom' ? (
                <>
                  <p>点击上方「立即生成新一轮冲刺卷」，按你的章节与题量要求随机抽取一套可计分测验。</p>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={handleGenerateCustomQuiz}
                  >
                    <Shuffle size={14} aria-hidden="true" />
                    快速生成 20 题全书随机客观卷
                  </button>
                </>
              ) : bankTab === 'wrong' ? (
                <p>太棒了！当前错题本为空，还没有待消灭的错题。去刷一套卷测试下掌握度吧！</p>
              ) : (
                <p>当前列表暂无题目（可取消「仅看客观题」或切换其他套卷）。</p>
              )}
            </div>
          ) : (
            <div className="quiz-workbench">
              {/* Main Active Question Card */}
              {currentQ && (
                <section className="desk quiz-card" aria-label="当前刷题作答区">
                  <header className="desk-header">
                    <div className="desk-header__top">
                      <div className="source-row">
                        <span className="tag tag--accent">{activeDeckInfo.title}</span>
                        <span className="tag num">第 {currentRound} 轮</span>
                        <span className="tag">{currentQ.type}</span>
                        <span className="tag">{currentQ.score}</span>
                        {currentQ.sourceLabel && <span className="tag">{currentQ.sourceLabel}</span>}
                      </div>
                      <div className="mock-pager">
                        <button
                          type="button"
                          className={
                            practiceState.bookmarkedKeys[currentQ.dedupeKey]
                              ? 'btn btn--accent-outline btn--sm'
                              : 'btn btn--quiet btn--sm'
                          }
                          onClick={() => onToggleBookmark(currentQ.dedupeKey)}
                        >
                          <Bookmark size={13} aria-hidden="true" />
                          {practiceState.bookmarkedKeys[currentQ.dedupeKey] ? '已收藏' : '收藏'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--quiet btn--sm"
                          onClick={() => {
                            onResetQuestionRound(currentQ.dedupeKey);
                            setShowAnswerMap((m) => ({ ...m, [currentQ.dedupeKey]: false }));
                          }}
                        >
                          <RotateCcw size={13} aria-hidden="true" />
                          重做本题
                        </button>
                      </div>
                    </div>

                    {/* Top progress & action bar */}
                    <div className="quiz-progress-strip">
                      <span className="num">
                        当前进度：第 <strong>{safeIndex + 1}</strong> / {activeQuestions.length} 题
                        {dashboardStats.deckObjTotal > 0 && (
                          <>
                            {' '}
                            · 本轮客观已判 {dashboardStats.deckObjDone}/{dashboardStats.deckObjTotal}（已对{' '}
                            {dashboardStats.deckObjCorrect} 题
                            {dashboardStats.deckObjDone > 0
                              ? `，实时正确率 ${Math.round((dashboardStats.deckObjCorrect / dashboardStats.deckObjDone) * 100)}%`
                              : ''}
                            ）
                          </>
                        )}
                      </span>
                      <div className="mock-pager">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={handleSubmitRoundNow}
                        >
                          <Send size={13} aria-hidden="true" />
                          {quizRuleMode === 'exam' ? '整卷交卷并计分' : '结算并记入历次正确率'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--quiet btn--sm"
                          onClick={() => {
                            onStartNewRound(
                              activeDeckInfo.deckId,
                              activeQuestions.map((q) => q.dedupeKey),
                            );
                            setLastSubmission(null);
                            setShowAnswerMap({});
                            setCurIndex(0);
                          }}
                        >
                          <Play size={13} aria-hidden="true" />
                          开第 {currentRound + 1} 轮重刷
                        </button>
                      </div>
                    </div>
                  </header>

                  {/* Question Stem — unmistakable pure-white card with dark slate accent */}
                  <div className="stem-box">
                    <div className="role-bar">
                      <div className="role-bar__left">
                        <span className="role-pill role-pill--question">原题题干</span>
                        <span className="tag">{currentQ.type} · {currentQ.score}</span>
                      </div>
                      <span className="role-hint">{currentQ.sourceLabel}</span>
                    </div>
                    <RichExamContent markdown={currentQ.stemMarkdown} />
                  </div>

                  {currentQ.errata && (
                    <div
                      className={
                        currentQ.errata.severity === 'warn'
                          ? 'errata-callout errata-callout--warn'
                          : 'errata-callout'
                      }
                    >
                      <AlertTriangle size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: '3px' }} />
                      <div>
                        <span className="role-pill role-pill--errata" style={{ marginRight: '8px' }}>
                          {currentQ.errata.tag}
                        </span>
                        {currentQ.errata.note}
                      </div>
                    </div>
                  )}

                  <DiagramRenderer type={currentQ.diagramType} />

                  {/* Objective Options */}
                  {currentQ.options.length > 0 && (() => {
                    const isMulti = currentQ.type === '多选题';
                    const sel = practiceState.selectedOptions[currentQ.dedupeKey] ?? [];
                    const submitted = Boolean(practiceState.submittedKeys[currentQ.dedupeKey]);
                    const showGraded =
                      submitted ||
                      Boolean(showAnswerMap[currentQ.dedupeKey]) ||
                      (quizRuleMode === 'instant' && !isMulti && sel.length > 0);
                    return (
                      <div>
                        <div className="answer-zone-label">
                          <span className="role-pill role-pill--act">作答区</span>
                          <span className="role-hint">
                            {isMulti
                              ? '多选题：勾选全部正确项后点下方「提交多选答案」'
                              : quizRuleMode === 'instant'
                                ? '即时判分模式：点击任意选项立即对答案'
                                : '整卷模考模式：选完后点上方「整卷交卷并计分」'}
                          </span>
                        </div>
                        <div className="practice-mcq-list">
                        {currentQ.options.map((opt) => {
                          const picked = sel.includes(opt.key);
                          const isKey = currentQ.answerKeys?.includes(opt.key) ?? false;
                          let cls = 'mock-opt-btn';
                          if (showGraded && isKey) cls += ' mock-opt-btn--correct';
                          else if (showGraded && picked && !isKey) cls += ' mock-opt-btn--wrong';
                          else if (picked) cls += ' mock-opt-btn--picked';

                          return (
                            <button
                              key={opt.key}
                              type="button"
                              className={cls}
                              onClick={() =>
                                onRecordOptionSelect(
                                  currentQ.dedupeKey,
                                  opt.key,
                                  isMulti,
                                  quizRuleMode === 'instant',
                                  currentQ.answerKeys,
                                  currentRound,
                                )
                              }
                            >
                              <span className="mock-opt-key">{opt.key}</span>
                              <span className="mock-opt-text">
                                <RichInline text={opt.text} />
                              </span>
                              {showGraded && isKey && <CheckCircle2 size={16} className="mock-opt-icon" />}
                              {showGraded && picked && !isKey && <XCircle size={16} className="mock-opt-icon" />}
                            </button>
                          );
                        })}

                        {isMulti && !submitted && quizRuleMode === 'instant' && (
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            disabled={sel.length === 0}
                            onClick={() =>
                              onSubmitMultiOption(currentQ.dedupeKey, currentQ.answerKeys, currentRound)
                            }
                          >
                            提交多选答案（已选：{sel.join('') || '无'}）
                          </button>
                        )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Subjective / Fill-in-the-blank scratchpad & self rating */}
                  {currentQ.options.length === 0 && (
                    <div className="practice-draft-wrap">
                      <div className="answer-zone-label" style={{ marginTop: '4px', marginBottom: 0 }}>
                        <span className="role-pill role-pill--act">作答区（填空/主观题）</span>
                        <span className="role-hint">先写答案，再点「查看标准答案与解析」自评掌握度</span>
                      </div>
                      <textarea
                        className="personal-note-input"
                        rows={3}
                        placeholder="可先在此输入你的填空答案或解题步骤，再点「查看标准答案」并自评掌握度…"
                        value={practiceState.selfNotes[currentQ.dedupeKey] ?? ''}
                        onChange={(e) => onUpdateSelfNote(currentQ.dedupeKey, e.target.value)}
                      />
                      <div className="practice-draft-actions">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() =>
                            setShowAnswerMap((m) => ({
                              ...m,
                              [currentQ.dedupeKey]: !m[currentQ.dedupeKey],
                            }))
                          }
                        >
                          <Eye size={14} aria-hidden="true" />
                          {showAnswerMap[currentQ.dedupeKey] ? '隐藏标准答案' : '查看标准答案与解析'}
                        </button>
                        <div className="mock-pager">
                          {(['mastered', 'fuzzy', 'missed'] as SelfRating[]).map((r) => (
                            <button
                              key={r}
                              type="button"
                              className={
                                practiceState.selfRatings[currentQ.dedupeKey] === r
                                  ? 'btn btn--accent-outline btn--sm'
                                  : 'btn btn--quiet btn--sm'
                              }
                              onClick={() =>
                                onRecordSubjective(currentQ.dedupeKey, r, quizRuleMode, currentRound)
                              }
                            >
                              {RATING_LABELS[r]}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Answer & Explanation Reveal — clearly differentiated from exam question */}
                  {(Boolean(showAnswerMap[currentQ.dedupeKey]) ||
                    (currentQ.options.length > 0 && Boolean(practiceState.submittedKeys[currentQ.dedupeKey]))) && (() => {
                    const isOfficial = currentQ.answerMarkdown.includes('MOOC 官方平台标准答案');
                    return (
                      <div
                        className={isOfficial ? 'answer-panel answer-panel--official' : 'answer-panel'}
                        style={{ marginTop: 'var(--space-md)' }}
                      >
                        <div className="role-bar">
                          <div className="role-bar__left">
                            <span className={isOfficial ? 'role-pill role-pill--official' : 'role-pill role-pill--answer'}>
                              {isOfficial ? 'MOOC 官方标答与解析' : '参考答案与辅导解析'}
                            </span>
                          </div>
                          <span className="role-hint">以下为答案与辅导说明文字，非原卷题干</span>
                        </div>
                        <RichExamContent markdown={currentQ.answerMarkdown} />
                      </div>
                    );
                  })()}

                  {/* Quick show-answer toggle for exam mode / unsubmitted */}
                  {currentQ.options.length > 0 &&
                    !practiceState.submittedKeys[currentQ.dedupeKey] &&
                    !showAnswerMap[currentQ.dedupeKey] && (
                      <div style={{ marginTop: 'var(--space-sm)' }}>
                        <button
                          type="button"
                          className="btn btn--quiet btn--sm"
                          onClick={() =>
                            setShowAnswerMap((m) => ({ ...m, [currentQ.dedupeKey]: true }))
                          }
                        >
                          <Eye size={13} aria-hidden="true" />
                          提前偷看解析
                        </button>
                      </div>
                    )}

                  {/* Source Locators Strip */}
                  <div className="direct-locate-bar" style={{ marginTop: 'var(--space-md)' }}>
                    <span className="direct-locate-bar__label">原件与溯源：</span>
                    <div className="mock-q__anchors">
                      {currentQ.sourcePdf && (
                        <button
                          type="button"
                          className="btn btn--quiet btn--sm mock-anchor-btn"
                          onClick={() =>
                            onOpenPdf({
                              kind: 'pdf',
                              pdfUrl: currentQ.sourcePdf!.pdfUrl,
                              title: currentQ.sourceLabel ?? currentQ.sourcePdf!.docFile,
                              subtitle: currentQ.sourcePdf!.docFile,
                              pageNum: currentQ.sourcePdf!.pageNum,
                              totalPages: currentQ.sourcePdf!.totalPages,
                            })
                          }
                        >
                          <FileText size={13} aria-hidden="true" />
                          原卷 PDF P{currentQ.sourcePdf.pageNum}
                        </button>
                      )}
                      {currentQ.pptAnchors?.slice(0, 1).map((pa) => (
                        <button
                          key={pa.pptId}
                          type="button"
                          className="btn btn--accent-outline btn--sm mock-anchor-btn"
                          onClick={() => onOpenPptRef(pa.docFile, pa.slideNum)}
                        >
                          <Presentation size={13} aria-hidden="true" />
                          PPT：{pa.title.slice(0, 14)}（P{pa.slideNum}）
                        </button>
                      ))}
                      {currentQ.anchors.slice(0, 1).map((a) => (
                        <button
                          key={a.corpusId}
                          type="button"
                          className="btn btn--quiet btn--sm mock-anchor-btn"
                          onClick={() => onOpenContext(a.corpusId)}
                        >
                          <BookOpen size={13} aria-hidden="true" />
                          教材：{a.section.slice(0, 14)} {a.page}
                        </button>
                      ))}
                      {currentQ.relatedProblemId && (
                        <button
                          type="button"
                          className="btn btn--primary btn--sm mock-anchor-btn"
                          onClick={() => onJumpToDeepProblem(currentQ.relatedProblemId!)}
                        >
                          <ClipboardCheck size={13} aria-hidden="true" />
                          打开本题深度精讲
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Per-question Attempt History */}
                  {(practiceState.attemptHistory[currentQ.dedupeKey]?.length ?? 0) > 0 && (
                    <div className="practice-history-box" style={{ marginTop: 'var(--space-sm)' }}>
                      <div className="tag" style={{ marginBottom: '6px' }}>
                        <History size={12} aria-hidden="true" style={{ marginRight: '4px' }} />
                        本题历史作答轨迹（共 {practiceState.attemptHistory[currentQ.dedupeKey].length} 次）
                      </div>
                      <ul className="attempt-list">
                        {practiceState.attemptHistory[currentQ.dedupeKey].slice(0, 5).map((h, i) => (
                          <li key={i} className="attempt-list__row">
                            <span className="num">{formatTime(h.ts)}</span>
                            <span className="tag">第 {h.round} 轮</span>
                            {h.selected && (
                              <span className={h.isCorrect ? 'tag tag--ok' : 'tag tag--warn'}>
                                选 {h.selected.join('')} · {h.isCorrect ? '正确' : '错误'}
                              </span>
                            )}
                            {h.selfRating && <span className="tag">{RATING_LABELS[h.selfRating]}</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Prev / Next Footer */}
                  <footer className="quiz-nav-footer">
                    <button
                      type="button"
                      className="btn btn--quiet"
                      disabled={safeIndex <= 0}
                      onClick={() => setCurIndex((i) => Math.max(0, i - 1))}
                    >
                      <ArrowLeft size={15} aria-hidden="true" />
                      上一题
                    </button>
                    <span className="num">
                      {safeIndex + 1} / {activeQuestions.length}
                    </span>
                    <button
                      type="button"
                      className="btn btn--primary"
                      disabled={safeIndex >= activeQuestions.length - 1}
                      onClick={() => setCurIndex((i) => Math.min(activeQuestions.length - 1, i + 1))}
                    >
                      下一题
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </footer>
                </section>
              )}

              {/* Right Answer Sheet Grid (答题卡) */}
              <aside className="quiz-sheet" aria-label="本轮题号答题卡">
                <div className="quiz-sheet__head">
                  <strong>题号答题卡（{activeQuestions.length} 题）</strong>
                  <span className="tag num">第 {currentRound} 轮</span>
                </div>
                <div className="quiz-sheet__grid">
                  {activeQuestions.map((q, idx) => {
                    const grade = getGradeResult(q, practiceState);
                    const picked = (practiceState.selectedOptions[q.dedupeKey]?.length ?? 0) > 0;
                    const rating = practiceState.selfRatings[q.dedupeKey];
                    let cls = 'sheet-cell num';
                    if (idx === safeIndex) cls += ' sheet-cell--active';
                    if (grade === 'correct' || rating === 'mastered') cls += ' sheet-cell--ok';
                    else if (grade === 'wrong' || rating === 'missed') cls += ' sheet-cell--wrong';
                    else if (picked || rating === 'fuzzy') cls += ' sheet-cell--picked';
                    return (
                      <button
                        key={q.id}
                        type="button"
                        className={cls}
                        onClick={() => setCurIndex(idx)}
                        title={`第 ${idx + 1} 题（${q.type}）`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                <div className="quiz-sheet__legend">
                  <span className="tag tag--ok">绿=对/掌握</span>
                  <span className="tag tag--warn">红=错/不会</span>
                  <span className="tag tag--accent">蓝=已选待交</span>
                </div>
              </aside>
            </div>
          )}
        </>
      )}

      {/* Mode E: Full Bank Search & Browse */}
      {bankTab === 'browse' && (
        <div>
          <div className="filter-bar">
            <div className="chapter-tabs">
              <button
                type="button"
                className="chapter-chip"
                aria-pressed={browseChapter === 'all'}
                onClick={() => {
                  setBrowseChapter('all');
                  setBrowsePage(1);
                }}
              >
                全部章节
              </button>
              {chapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  className="chapter-chip"
                  aria-pressed={browseChapter === ch.id}
                  onClick={() => {
                    setBrowseChapter(ch.id);
                    setBrowsePage(1);
                  }}
                >
                  {ch.num === 8 ? '第8–9章' : `第${ch.num}章`}
                </button>
              ))}
            </div>
            <div className="mock-pager">
              <select
                className="text-input"
                style={{ width: 'auto' }}
                value={browseType}
                onChange={(e) => {
                  setBrowseType(e.target.value as 'all' | MockQuestionType);
                  setBrowsePage(1);
                }}
              >
                <option value="all">全部题型</option>
                <option value="单选题">单选题</option>
                <option value="多选题">多选题</option>
                <option value="判断题">判断题</option>
                <option value="填空题">填空题</option>
                <option value="问答题">问答题</option>
              </select>
              <input
                type="search"
                className="text-input"
                style={{ maxWidth: '220px' }}
                placeholder="搜题干或答案关键词…"
                value={browseQuery}
                onChange={(e) => {
                  setBrowseQuery(e.target.value);
                  setBrowsePage(1);
                }}
              />
            </div>
          </div>

          <div className="mock-pager" style={{ marginBottom: 'var(--space-sm)' }}>
            <span className="tag num">
              <List size={12} aria-hidden="true" style={{ marginRight: '4px' }} />
              共匹配 {browseList.length} 题（第 {browsePage} / {Math.max(1, Math.ceil(browseList.length / 20))} 页）
            </span>
            <button
              type="button"
              className="btn btn--quiet btn--sm"
              disabled={browsePage <= 1}
              onClick={() => setBrowsePage((p) => p - 1)}
            >
              上一页
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--sm"
              disabled={browsePage >= Math.ceil(browseList.length / 20)}
              onClick={() => setBrowsePage((p) => p + 1)}
            >
              下一页
            </button>
          </div>

          <div className="reader-results">
            {browseList.slice((browsePage - 1) * 20, browsePage * 20).map((q) => (
              <article key={q.id} className="reader-hit">
                <div className="reader-hit__meta">
                  <span className="tag tag--accent">{q.id}</span>
                  <span className="tag">{q.type}</span>
                  <span className="tag">{q.sourceLabel}</span>
                  {q.answerKeys && <span className="tag tag--ok">标答：{q.answerKeys.join('')}</span>}
                </div>
                <RichExamContent markdown={q.stemMarkdown} />
                {q.options.length > 0 && (
                  <div className="browse-opts">
                    {q.options.map((o) => (
                      <span key={o.key} className="browse-opt-pill">
                        <strong>{o.key}.</strong> <RichInline text={o.text} />
                      </span>
                    ))}
                  </div>
                )}
                <div className="diff-callout" style={{ marginTop: 'var(--space-xs)' }}>
                  <RichExamContent markdown={q.answerMarkdown} />
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
