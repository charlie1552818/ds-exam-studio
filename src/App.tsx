import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Layers,
  Moon,
  Network,
  Search,
  Sun,
} from 'lucide-react';
import rawStudyData from './data/studyData.json';
import type {
  ContextDrawerTarget,
  CorpusRecord,
  MaterialsManifest,
  MockAttemptRecord,
  MockExamDataset,
  MockPaperSubmission,
  MockPracticeState,
  MockQuestion,
  NotesCorpusRecord,
  PptCorpusRecord,
  ProblemAttemptRecord,
  StudyData,
  UserAnnotationState,
} from './types';
import { KnowledgeFramework } from './components/KnowledgeFramework';
import { KnowledgeStudio } from './components/KnowledgeStudio';
import { ProblemWalkthrough } from './components/ProblemWalkthrough';
import { MockExamBank } from './components/MockExamBank';
import { TextbookReader } from './components/TextbookReader';
import { ContextDrawer } from './components/ContextDrawer';
import { ProgressRing, UsageTipPopover } from './components/UiPrimitives';

const studyData = rawStudyData as StudyData;
const STORAGE_KEY = 'ds-exam-studio-annotations-v1';
const MOCK_STORAGE_KEY = 'ds-exam-studio-quiz-v1';
const THEME_STORAGE_KEY = 'ds-exam-studio-theme-v1';

type WorkspaceView = 'framework' | 'knowledge' | 'problems' | 'mockbank' | 'reader';
type ThemeMode = 'light' | 'dark';

function detectInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage read errors
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  shortLabel: string;
  title: string;
  icon: typeof Network;
}> = [
  {
    id: 'framework',
    label: '导图与资料',
    shortLabel: '导图',
    title: '9 张矢量思维导图、分章蓝图与 41 份原始资料中心',
    icon: Network,
  },
  {
    id: 'knowledge',
    label: '考点精读',
    shortLabel: '考点',
    title: '24 张分章高频考纲卡片与教材逐字对照',
    icon: BookOpen,
  },
  {
    id: 'problems',
    label: '真题精讲',
    shortLabel: '真题',
    title: '26 道广工 A 卷真题分步精讲与考场满分答案',
    icon: ClipboardCheck,
  },
  {
    id: 'mockbank',
    label: '在线刷题',
    shortLabel: '刷题',
    title: '22 套卷共 849 题自动判分、错题本与历次正确率曲线',
    icon: Layers,
  },
  {
    id: 'reader',
    label: '全文检索',
    shortLabel: '检索',
    title: '秒搜教材 Word、原版 PPT 与真题/作业/MOOC PDF',
    icon: Search,
  },
];

function readUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
  const view: WorkspaceView =
    rawView === 'framework' ||
    rawView === 'knowledge' ||
    rawView === 'problems' ||
    rawView === 'mockbank' ||
    rawView === 'reader'
      ? rawView
      : 'framework';
  const chapter = params.get('chapter') || 'all';
  const card = params.get('card') || studyData.knowledgeCards[0]?.id || '';
  const problem = params.get('problem') || studyData.problems[0]?.id || '';
  const rawMode = params.get('mode');
  const mode: 'practice' | 'guided' | 'blind' =
    rawMode === 'practice' || rawMode === 'blind' ? rawMode : 'guided';
  return { view, chapter, card, problem, mode };
}

function loadUserState(): UserAnnotationState {
  const empty: UserAnnotationState = {
    checkedIds: {},
    customNotes: {},
    solvedProblems: {},
    problemDrafts: {},
    problemMcqPicks: {},
    problemRatings: {},
    problemAttempts: {},
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<UserAnnotationState>;
    return {
      checkedIds: parsed.checkedIds ?? {},
      customNotes: parsed.customNotes ?? {},
      solvedProblems: parsed.solvedProblems ?? {},
      problemDrafts: parsed.problemDrafts ?? {},
      problemMcqPicks: parsed.problemMcqPicks ?? {},
      problemRatings: parsed.problemRatings ?? {},
      problemAttempts: parsed.problemAttempts ?? {},
    };
  } catch {
    return empty;
  }
}

function loadMockPracticeState(): MockPracticeState {
  const empty: MockPracticeState = {
    doneKeys: {},
    bookmarkedKeys: {},
    selectedOptions: {},
    submittedKeys: {},
    selfNotes: {},
    selfRatings: {},
    attemptHistory: {},
    paperRounds: {},
    paperSubmissions: [],
  };
  try {
    const raw = window.localStorage.getItem(MOCK_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<MockPracticeState>;
    return {
      doneKeys: parsed.doneKeys ?? {},
      bookmarkedKeys: parsed.bookmarkedKeys ?? {},
      selectedOptions: parsed.selectedOptions ?? {},
      submittedKeys: parsed.submittedKeys ?? {},
      selfNotes: parsed.selfNotes ?? {},
      selfRatings: parsed.selfRatings ?? {},
      attemptHistory: parsed.attemptHistory ?? {},
      paperRounds: parsed.paperRounds ?? {},
      paperSubmissions: parsed.paperSubmissions ?? [],
    };
  } catch {
    return empty;
  }
}

export default function App() {
  const initial = useMemo(() => readUrlParams(), []);
  const [activeView, setActiveView] = useState<WorkspaceView>(initial.view);
  const [selectedChapter, setSelectedChapter] = useState<string>(initial.chapter);
  const [selectedCardId, setSelectedCardId] = useState<string>(initial.card);
  const [selectedProblemId, setSelectedProblemId] = useState<string>(initial.problem);
  const [studyMode, setStudyMode] = useState<'practice' | 'guided' | 'blind'>(initial.mode);
  const [userState, setUserState] = useState<UserAnnotationState>(() => loadUserState());
  const [mockPractice, setMockPractice] = useState<MockPracticeState>(() =>
    loadMockPracticeState(),
  );

  // Cross-view deep links
  const [readerSeedQuery, setReaderSeedQuery] = useState<string>('');
  const [readerSeedSubTab, setReaderSeedSubTab] = useState<
    'search' | 'ppt' | 'notesPdf' | 'notes' | undefined
  >(undefined);
  const [readerSeedDoc, setReaderSeedDoc] = useState<string | undefined>(undefined);
  const [mockSeedChapter, setMockSeedChapter] = useState<string | undefined>(undefined);
  const [mockSeedPaperId, setMockSeedPaperId] = useState<number | undefined>(undefined);
  const [mockJumpNonce, setMockJumpNonce] = useState<number>(0);

  // Lazy-loaded datasets
  const [corpus, setCorpus] = useState<CorpusRecord[] | null>(null);
  const [corpusLoading, setCorpusLoading] = useState<boolean>(false);
  const [corpusError, setCorpusError] = useState<string | null>(null);

  const [pptCorpus, setPptCorpus] = useState<PptCorpusRecord[] | null>(null);
  const [pptLoading, setPptLoading] = useState<boolean>(false);
  const [pptError, setPptError] = useState<string | null>(null);

  const [notesCorpus, setNotesCorpus] = useState<NotesCorpusRecord[] | null>(null);
  const [notesLoading, setNotesLoading] = useState<boolean>(false);
  const [notesError, setNotesError] = useState<string | null>(null);

  const [manifest, setManifest] = useState<MaterialsManifest | null>(null);
  const [manifestLoading, setManifestLoading] = useState<boolean>(false);
  const [manifestError, setManifestError] = useState<string | null>(null);

  const [mockDataset, setMockDataset] = useState<MockExamDataset | null>(null);
  const [mockLoading, setMockLoading] = useState<boolean>(false);
  const [mockError, setMockError] = useState<string | null>(null);

  const [drawerTarget, setDrawerTarget] = useState<ContextDrawerTarget | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => detectInitialTheme());
  const [scrolled, setScrolled] = useState(false);
  const [readerFocusNonce, setReaderFocusNonce] = useState(0);

  // Sync light/dark theme attribute & follow system if user hasn't explicitly overridden
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  // Sticky topbar scroll elevation
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global Ctrl/Cmd + K shortcut opens 全文检索 and focuses search bar
  const handleOpenQuickSearch = useCallback(() => {
    setActiveView('reader');
    setReaderFocusNonce((n) => n + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleOpenQuickSearch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleOpenQuickSearch]);

  // Sync URL query params
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('view', activeView);
    if (selectedChapter !== 'all') params.set('chapter', selectedChapter);
    if (activeView === 'knowledge' && selectedCardId) params.set('card', selectedCardId);
    if (activeView === 'problems' && selectedProblemId) {
      params.set('problem', selectedProblemId);
      params.set('mode', studyMode);
    }
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [activeView, selectedChapter, selectedCardId, selectedProblemId, studyMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(userState));
    } catch {
      // Ignore storage quota errors
    }
  }, [userState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(mockPractice));
    } catch {
      // Ignore storage quota errors
    }
  }, [mockPractice]);

  const fetchCorpus = useCallback(async () => {
    setCorpusLoading(true);
    setCorpusError(null);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}textbook-corpus.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setCorpus((await res.json()) as CorpusRecord[]);
    } catch (err) {
      setCorpusError(err instanceof Error ? err.message : '网络读取失败');
    } finally {
      setCorpusLoading(false);
    }
  }, []);

  const fetchPptCorpus = useCallback(async () => {
    setPptLoading(true);
    setPptError(null);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}ppt-corpus.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setPptCorpus((await res.json()) as PptCorpusRecord[]);
    } catch (err) {
      setPptError(err instanceof Error ? err.message : '网络读取失败');
    } finally {
      setPptLoading(false);
    }
  }, []);

  const fetchNotesCorpus = useCallback(async () => {
    setNotesLoading(true);
    setNotesError(null);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}notes-corpus.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setNotesCorpus((await res.json()) as NotesCorpusRecord[]);
    } catch (err) {
      setNotesError(err instanceof Error ? err.message : '网络读取失败');
    } finally {
      setNotesLoading(false);
    }
  }, []);

  const fetchManifest = useCallback(async () => {
    setManifestLoading(true);
    setManifestError(null);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}materials-manifest.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setManifest((await res.json()) as MaterialsManifest);
    } catch (err) {
      setManifestError(err instanceof Error ? err.message : '网络读取失败');
    } finally {
      setManifestLoading(false);
    }
  }, []);

  const fetchMockExams = useCallback(async () => {
    setMockLoading(true);
    setMockError(null);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}mock-exams.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setMockDataset((await res.json()) as MockExamDataset);
    } catch (err) {
      setMockError(err instanceof Error ? err.message : '网络读取失败');
    } finally {
      setMockLoading(false);
    }
  }, []);

  useEffect(() => {
    if (
      (activeView === 'reader' || drawerTarget?.kind === 'textbook') &&
      !corpus &&
      !corpusLoading &&
      !corpusError
    ) {
      void fetchCorpus();
    }
  }, [activeView, drawerTarget, corpus, corpusLoading, corpusError, fetchCorpus]);

  useEffect(() => {
    if (
      (activeView === 'reader' || drawerTarget?.kind === 'ppt') &&
      !pptCorpus &&
      !pptLoading &&
      !pptError
    ) {
      void fetchPptCorpus();
    }
  }, [activeView, drawerTarget, pptCorpus, pptLoading, pptError, fetchPptCorpus]);

  useEffect(() => {
    if (
      (activeView === 'reader' || (drawerTarget?.kind === 'pdf' && Boolean(drawerTarget.docKey))) &&
      !notesCorpus &&
      !notesLoading &&
      !notesError
    ) {
      void fetchNotesCorpus();
    }
  }, [activeView, drawerTarget, notesCorpus, notesLoading, notesError, fetchNotesCorpus]);

  useEffect(() => {
    if (activeView === 'framework' && !manifest && !manifestLoading && !manifestError) {
      void fetchManifest();
    }
  }, [activeView, manifest, manifestLoading, manifestError, fetchManifest]);

  useEffect(() => {
    if (activeView === 'mockbank' && !mockDataset && !mockLoading && !mockError) {
      void fetchMockExams();
    }
  }, [activeView, mockDataset, mockLoading, mockError, fetchMockExams]);

  // Handlers
  const handleToggleChecked = useCallback((key: string) => {
    setUserState((prev) => ({
      ...prev,
      checkedIds: { ...prev.checkedIds, [key]: !prev.checkedIds[key] },
    }));
  }, []);

  const handleUpdateCustomNote = useCallback((key: string, note: string) => {
    setUserState((prev) => ({
      ...prev,
      customNotes: { ...prev.customNotes, [key]: note },
    }));
  }, []);

  const handleToggleSolved = useCallback((pid: string) => {
    setUserState((prev) => ({
      ...prev,
      solvedProblems: { ...prev.solvedProblems, [pid]: !prev.solvedProblems[pid] },
    }));
  }, []);

  const handlePracticeMcqPick = useCallback((pid: string, label: string, isCorrect: boolean) => {
    setUserState((prev) => {
      const rec: ProblemAttemptRecord = { ts: Date.now(), selected: label, isCorrect };
      const prevHist = prev.problemAttempts[pid] ?? [];
      return {
        ...prev,
        problemMcqPicks: { ...prev.problemMcqPicks, [pid]: label },
        solvedProblems: isCorrect ? { ...prev.solvedProblems, [pid]: true } : prev.solvedProblems,
        problemAttempts: { ...prev.problemAttempts, [pid]: [rec, ...prevHist].slice(0, 20) },
      };
    });
  }, []);

  const handlePracticeDraftChange = useCallback((pid: string, draft: string) => {
    setUserState((prev) => ({
      ...prev,
      problemDrafts: { ...prev.problemDrafts, [pid]: draft },
    }));
  }, []);

  const handlePracticeRate = useCallback((pid: string, rating: 'mastered' | 'fuzzy' | 'missed') => {
    setUserState((prev) => {
      const draft = prev.problemDrafts[pid]?.trim();
      const rec: ProblemAttemptRecord = {
        ts: Date.now(),
        selfRating: rating,
        draft: draft ? draft.slice(0, 100) : undefined,
      };
      const prevHist = prev.problemAttempts[pid] ?? [];
      return {
        ...prev,
        problemRatings: { ...prev.problemRatings, [pid]: rating },
        solvedProblems:
          rating === 'mastered' ? { ...prev.solvedProblems, [pid]: true } : prev.solvedProblems,
        problemAttempts: { ...prev.problemAttempts, [pid]: [rec, ...prevHist].slice(0, 20) },
      };
    });
  }, []);

  const handlePracticeReset = useCallback((pid: string) => {
    setUserState((prev) => {
      const nextPicks = { ...prev.problemMcqPicks };
      const nextRatings = { ...prev.problemRatings };
      const nextDrafts = { ...prev.problemDrafts };
      delete nextPicks[pid];
      delete nextRatings[pid];
      delete nextDrafts[pid];
      return {
        ...prev,
        problemMcqPicks: nextPicks,
        problemRatings: nextRatings,
        problemDrafts: nextDrafts,
      };
    });
  }, []);

  const handleToggleMockDone = useCallback((dedupeKey: string) => {
    setMockPractice((prev) => ({
      ...prev,
      doneKeys: { ...prev.doneKeys, [dedupeKey]: !prev.doneKeys[dedupeKey] },
    }));
  }, []);

  const handleToggleMockBookmark = useCallback((dedupeKey: string) => {
    setMockPractice((prev) => ({
      ...prev,
      bookmarkedKeys: { ...prev.bookmarkedKeys, [dedupeKey]: !prev.bookmarkedKeys[dedupeKey] },
    }));
  }, []);

  const handleRecordOptionSelect = useCallback(
    (
      dedupeKey: string,
      optionKey: string,
      isMulti: boolean,
      instantGrade: boolean,
      answerKeys: string[] | undefined,
      round: number,
    ) => {
      setMockPractice((prev) => {
        const cur = prev.selectedOptions[dedupeKey] ?? [];
        const next = isMulti
          ? cur.includes(optionKey)
            ? cur.filter((k) => k !== optionKey)
            : [...cur, optionKey].sort()
          : [optionKey];

        if (!isMulti && instantGrade) {
          const ok =
            answerKeys && answerKeys.length > 0
              ? [...next].sort().join('') === [...answerKeys].sort().join('')
              : undefined;
          const rec: MockAttemptRecord = {
            ts: Date.now(),
            mode: 'instant',
            round,
            selected: next,
            isCorrect: ok,
          };
          const prevHist = prev.attemptHistory[dedupeKey] ?? [];
          return {
            ...prev,
            selectedOptions: { ...prev.selectedOptions, [dedupeKey]: next },
            submittedKeys: { ...prev.submittedKeys, [dedupeKey]: true },
            doneKeys: { ...prev.doneKeys, [dedupeKey]: true },
            attemptHistory: {
              ...prev.attemptHistory,
              [dedupeKey]: [rec, ...prevHist].slice(0, 30),
            },
          };
        }

        return {
          ...prev,
          selectedOptions: { ...prev.selectedOptions, [dedupeKey]: next },
          submittedKeys: { ...prev.submittedKeys, [dedupeKey]: false },
        };
      });
    },
    [],
  );

  const handleSubmitMultiOption = useCallback(
    (dedupeKey: string, answerKeys: string[] | undefined, round: number) => {
      setMockPractice((prev) => {
        const sel = prev.selectedOptions[dedupeKey] ?? [];
        const ok =
          answerKeys && answerKeys.length > 0 && sel.length > 0
            ? [...sel].sort().join('') === [...answerKeys].sort().join('')
            : undefined;
        const rec: MockAttemptRecord = {
          ts: Date.now(),
          mode: 'instant',
          round,
          selected: sel,
          isCorrect: ok,
        };
        const prevHist = prev.attemptHistory[dedupeKey] ?? [];
        return {
          ...prev,
          submittedKeys: { ...prev.submittedKeys, [dedupeKey]: true },
          doneKeys: { ...prev.doneKeys, [dedupeKey]: true },
          attemptHistory: {
            ...prev.attemptHistory,
            [dedupeKey]: [rec, ...prevHist].slice(0, 30),
          },
        };
      });
    },
    [],
  );

  const handleRecordSubjective = useCallback(
    (
      dedupeKey: string,
      rating: 'mastered' | 'fuzzy' | 'missed',
      mode: 'exam' | 'instant',
      round: number,
    ) => {
      setMockPractice((prev) => {
        const noteText = prev.selfNotes[dedupeKey]?.trim();
        const rec: MockAttemptRecord = {
          ts: Date.now(),
          mode,
          round,
          selfRating: rating,
          note: noteText ? noteText.slice(0, 80) : undefined,
        };
        const prevHist = prev.attemptHistory[dedupeKey] ?? [];
        return {
          ...prev,
          selfRatings: { ...prev.selfRatings, [dedupeKey]: rating },
          doneKeys: { ...prev.doneKeys, [dedupeKey]: true },
          attemptHistory: {
            ...prev.attemptHistory,
            [dedupeKey]: [rec, ...prevHist].slice(0, 30),
          },
        };
      });
    },
    [],
  );

  const handleResetQuestionRound = useCallback((dedupeKey: string) => {
    setMockPractice((prev) => {
      const nextSel = { ...prev.selectedOptions };
      const nextSub = { ...prev.submittedKeys };
      const nextRate = { ...prev.selfRatings };
      delete nextSel[dedupeKey];
      delete nextSub[dedupeKey];
      delete nextRate[dedupeKey];
      return {
        ...prev,
        selectedOptions: nextSel,
        submittedKeys: nextSub,
        selfRatings: nextRate,
      };
    });
  }, []);

  const handleSubmitExamRound = useCallback(
    (
      paperId: number,
      paperTitle: string,
      round: number,
      questions: MockQuestion[],
    ): MockPaperSubmission => {
      const now = Date.now();
      let answeredCount = 0;
      let objectiveCorrect = 0;
      let objectiveTotal = 0;
      let subjectiveMastered = 0;
      let subjectiveTotal = 0;
      const wrongQuestionIds: string[] = [];
      const answersSnapshot: Record<string, string[]> = {};

      for (const q of questions) {
        const sel = mockPractice.selectedOptions[q.dedupeKey] ?? [];
        const note = mockPractice.selfNotes[q.dedupeKey]?.trim() ?? '';
        const rating = mockPractice.selfRatings[q.dedupeKey];
        const hasObj = Boolean(q.answerKeys && q.answerKeys.length > 0);
        if (hasObj) {
          objectiveTotal += 1;
          if (sel.length > 0) {
            answeredCount += 1;
            answersSnapshot[q.id] = sel;
            const ok = [...sel].sort().join('') === [...(q.answerKeys ?? [])].sort().join('');
            if (ok) objectiveCorrect += 1;
            else wrongQuestionIds.push(q.id);
          } else {
            wrongQuestionIds.push(q.id);
          }
        } else {
          subjectiveTotal += 1;
          if (rating || note.length > 0) answeredCount += 1;
          if (rating === 'mastered') subjectiveMastered += 1;
          else if (rating === 'missed') wrongQuestionIds.push(q.id);
        }
      }

      const denom = objectiveTotal > 0 ? objectiveTotal : Math.max(1, subjectiveTotal);
      const numer = objectiveTotal > 0 ? objectiveCorrect : subjectiveMastered;
      const accuracyPct = Math.round((numer / denom) * 100);

      const submission: MockPaperSubmission = {
        id: `sub-${paperId}-r${round}-${now}`,
        paperId,
        paperTitle,
        round,
        ts: now,
        answeredCount,
        totalQuestions: questions.length,
        objectiveCorrect,
        objectiveTotal,
        subjectiveMastered,
        subjectiveTotal,
        accuracyPct,
        wrongQuestionIds,
        answersSnapshot,
      };

      setMockPractice((prev) => {
        const nextSubmitted = { ...prev.submittedKeys };
        const nextDone = { ...prev.doneKeys };
        const nextHistory = { ...prev.attemptHistory };

        for (const q of questions) {
          const sel = prev.selectedOptions[q.dedupeKey] ?? [];
          const hasObj = Boolean(q.answerKeys && q.answerKeys.length > 0);
          if (hasObj && sel.length > 0) {
            const alreadyLoggedThisRound = Boolean(prev.submittedKeys[q.dedupeKey]);
            nextSubmitted[q.dedupeKey] = true;
            nextDone[q.dedupeKey] = true;
            if (!alreadyLoggedThisRound) {
              const ok = [...sel].sort().join('') === [...(q.answerKeys ?? [])].sort().join('');
              const rec: MockAttemptRecord = {
                ts: now,
                mode: 'exam',
                round,
                selected: sel,
                isCorrect: ok,
              };
              nextHistory[q.dedupeKey] = [rec, ...(nextHistory[q.dedupeKey] ?? [])].slice(0, 30);
            }
          }
        }

        return {
          ...prev,
          submittedKeys: nextSubmitted,
          doneKeys: nextDone,
          attemptHistory: nextHistory,
          paperSubmissions: [submission, ...prev.paperSubmissions].slice(0, 80),
        };
      });

      return submission;
    },
    [mockPractice],
  );

  const handleStartNewRound = useCallback((paperId: number, dedupeKeys: string[]) => {
    setMockPractice((prev) => {
      const nextSel = { ...prev.selectedOptions };
      const nextSub = { ...prev.submittedKeys };
      const nextRate = { ...prev.selfRatings };
      for (const dk of dedupeKeys) {
        delete nextSel[dk];
        delete nextSub[dk];
        delete nextRate[dk];
      }
      const nextRound = (prev.paperRounds[paperId] ?? 1) + 1;
      return {
        ...prev,
        selectedOptions: nextSel,
        submittedKeys: nextSub,
        selfRatings: nextRate,
        paperRounds: { ...prev.paperRounds, [paperId]: nextRound },
      };
    });
  }, []);

  const handleUpdateMockSelfNote = useCallback((dedupeKey: string, note: string) => {
    setMockPractice((prev) => ({
      ...prev,
      selfNotes: { ...prev.selfNotes, [dedupeKey]: note },
    }));
  }, []);

  const handleOpenContext = useCallback((corpusId: string, highlight?: string) => {
    setDrawerTarget({ kind: 'textbook', corpusId, highlight });
  }, []);

  const handleOpenPptRef = useCallback(
    (docFile: string, slideNum: number, highlight?: string) => {
      setDrawerTarget({ kind: 'ppt', docFile, slideNum, highlight });
    },
    [],
  );

  const handleOpenPdf = useCallback(
    (target: Extract<ContextDrawerTarget, { kind: 'pdf' }>) => {
      setDrawerTarget(target);
    },
    [],
  );

  const handleJumpToProblem = useCallback((problemId: string) => {
    setSelectedChapter('all');
    setSelectedProblemId(problemId);
    setActiveView('problems');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToReaderDoc = useCallback((docFile: string, isPpt: boolean) => {
    setReaderSeedQuery('');
    setReaderSeedSubTab(isPpt ? 'ppt' : 'search');
    setReaderSeedDoc(docFile);
    setActiveView('reader');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToChapterCards = useCallback((chapterId: string) => {
    setSelectedChapter(chapterId);
    const first = studyData.knowledgeCards.find((c) => c.chapterId === chapterId);
    if (first) setSelectedCardId(first.id);
    setActiveView('knowledge');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToChapterProblems = useCallback((chapterId: string) => {
    setSelectedChapter(chapterId);
    const first = studyData.problems.find((p) => p.chapterId === chapterId);
    if (first) setSelectedProblemId(first.id);
    setActiveView('problems');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToChapterQuiz = useCallback((chapterId: string) => {
    setMockSeedPaperId(undefined);
    setMockSeedChapter(chapterId);
    setMockJumpNonce((n) => n + 1);
    setActiveView('mockbank');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToPaper = useCallback((paperId: number) => {
    setMockSeedChapter(undefined);
    setMockSeedPaperId(paperId);
    setMockJumpNonce((n) => n + 1);
    setActiveView('mockbank');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const solvedCount = useMemo(
    () => Object.values(userState.solvedProblems).filter(Boolean).length,
    [userState.solvedProblems],
  );

  const latestRoundAcc =
    mockPractice.paperSubmissions.length > 0
      ? `${mockPractice.paperSubmissions[0].accuracyPct}%`
      : '待刷';

  const isMac =
    typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-workspace">
        跳至数据结构复习工作区
      </a>

      <header className={scrolled ? 'topbar topbar--scrolled' : 'topbar'}>
        <div className="topbar__inner">
          <a
            href="?view=framework"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('framework');
            }}
          >
            <span className="brand__mark" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="7" height="7" rx="2" fill="currentColor" />
                <rect x="14" y="3" width="7" height="7" rx="2" fill="currentColor" opacity="0.45" />
                <rect x="3" y="14" width="7" height="7" rx="2" fill="currentColor" opacity="0.45" />
                <path
                  d="M10 6.5h4M6.5 10v4M17.5 10v4.5a3 3 0 0 1-3 3H10"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="brand__name">数据结构工作台</span>
          </a>

          <nav className="primary-tabs" role="tablist" aria-label="复习工作台主视图">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const selected = activeView === item.id;
              return (
                <button
                  key={item.id}
                  id={`tab-${item.id}`}
                  type="button"
                  role="tab"
                  className="primary-tab"
                  aria-selected={selected}
                  aria-controls={`panel-${item.id}`}
                  title={item.title}
                  onClick={() => setActiveView(item.id)}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span className="primary-tab__full">{item.label}</span>
                  <span className="primary-tab__short">{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          <div className="topbar__actions">
            <button
              type="button"
              className="topbar-search-btn"
              onClick={handleOpenQuickSearch}
              aria-label="打开全文检索（快捷键 Ctrl+K）"
              title="打开全文检索（Ctrl/⌘ K）"
            >
              <Search size={15} aria-hidden="true" />
              <span className="topbar-search-btn__label">搜索</span>
              <kbd className="kbd-hint">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
            </button>

            <button
              type="button"
              className="progress-widget"
              onClick={() => setActiveView('problems')}
              title={`已掌握真题 ${solvedCount}/${studyData.problems.length} · 最近刷题正确率 ${latestRoundAcc}`}
              aria-label={`已掌握真题 ${solvedCount}/${studyData.problems.length}，最近正确率 ${latestRoundAcc}`}
            >
              <ProgressRing value={solvedCount} max={studyData.problems.length} size={22} />
              <span className="progress-widget__pair num">
                <strong>
                  {solvedCount}/{studyData.problems.length}
                </strong>
                <span className="progress-widget__sep" aria-hidden="true">
                  ·
                </span>
                <span className="progress-widget__acc">{latestRoundAcc}</span>
              </span>
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? '切换至浅色模式' : '切换至深色模式'}
              title={theme === 'dark' ? '切换至浅色模式' : '切换至深色模式'}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-workspace"
        className="workspace"
      >
        <div
          id={`panel-${activeView}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeView}`}
          className="workspace__panel"
        >
          {activeView === 'knowledge' && (
            <header className="page-header" aria-label="考点精读页眉">
              <div className="page-header__main">
                <h1>考点精读</h1>
                <p className="page-header__sub">
                  24 张分章高频考纲卡片，提炼要点与教材逐字原文左右对照。
                </p>
              </div>
              <div className="page-header__meta">
                <span className="badge badge--accent num">
                  {studyData.meta.verifiedQuotesCount} 处教材定位
                </span>
                <UsageTipPopover
                  summary="左侧按章切换考点卡；上方为 PPT 提炼要点与避坑提醒，下方左栏为教材逐字原文（可复制段首或打开上下文），右栏可勾选掌握并自动保存个人笔记。"
                />
              </div>
            </header>
          )}

          {activeView === 'problems' && (
            <header className="page-header" aria-label="真题精讲页眉">
              <div className="page-header__main">
                <h1>真题精讲</h1>
                <p className="page-header__sub">
                  两套广工 A 卷 26 道代表题，支持实战自测、分步精讲与盲测遮挡。
                </p>
              </div>
              <div className="page-header__meta">
                <span className="badge badge--accent num">
                  已掌握 {solvedCount} / {studyData.problems.length}
                </span>
                <UsageTipPopover
                  summary="白色强边框卡片为试卷原题；下方提供 PPT/教材直达定位、审题触发信号、逐项排除、分步演练播放器及翠绿标准答案卡。右上角可随时切换三种学习模式。"
                />
              </div>
            </header>
          )}

          {activeView === 'reader' && (
            <header className="page-header" aria-label="全文检索页眉">
              <div className="page-header__main">
                <h1>全文检索</h1>
                <p className="page-header__sub">
                  跨 9 册教材 Word、980 页原版 PPT 与 375 页真题 / 作业 / MOOC 讲义秒级定位。
                </p>
              </div>
              <div className="page-header__meta">
                <span className="badge badge--accent num">
                  {(
                    studyData.meta.wordParagraphsIndexed +
                    studyData.meta.pptSlidesIndexed +
                    375
                  ).toLocaleString()}{' '}
                  检索单元
                </span>
                <UsageTipPopover
                  summary="任意界面按 Ctrl/⌘ K 即可呼出本页；输入术语或点击高频词，可在教材段落、原版幻灯片与高清 PDF 之间一键切换定位。"
                  showRoleLegend={false}
                />
              </div>
            </header>
          )}

          {activeView === 'framework' && (
            <KnowledgeFramework
              chapters={studyData.chapters}
              cards={studyData.knowledgeCards}
              problems={studyData.problems}
              manifest={manifest}
              manifestLoading={manifestLoading}
              manifestError={manifestError}
              onRetryManifest={fetchManifest}
              onSwitchView={setActiveView}
              onJumpToChapterCards={handleJumpToChapterCards}
              onJumpToChapterProblems={handleJumpToChapterProblems}
              onJumpToChapterQuiz={handleJumpToChapterQuiz}
              onJumpToPaper={handleJumpToPaper}
              onJumpToReaderDoc={handleJumpToReaderDoc}
              onOpenPptRef={handleOpenPptRef}
              onOpenPdf={handleOpenPdf}
            />
          )}

          {activeView === 'knowledge' && (
            <KnowledgeStudio
              chapters={studyData.chapters}
              cards={studyData.knowledgeCards}
              problems={studyData.problems}
              selectedChapter={selectedChapter}
              selectedCardId={selectedCardId}
              userState={userState}
              onSelectChapter={setSelectedChapter}
              onSelectCard={setSelectedCardId}
              onToggleChecked={handleToggleChecked}
              onUpdateCustomNote={handleUpdateCustomNote}
              onOpenContext={handleOpenContext}
              onOpenPptRef={handleOpenPptRef}
              onJumpToProblem={handleJumpToProblem}
            />
          )}

          {activeView === 'problems' && (
            <ProblemWalkthrough
              chapters={studyData.chapters}
              problems={studyData.problems}
              selectedChapter={selectedChapter}
              selectedProblemId={selectedProblemId}
              studyMode={studyMode}
              userState={userState}
              onSelectChapter={setSelectedChapter}
              onSelectProblem={setSelectedProblemId}
              onChangeStudyMode={setStudyMode}
              onToggleChecked={handleToggleChecked}
              onToggleSolved={handleToggleSolved}
              onPracticeMcqPick={handlePracticeMcqPick}
              onPracticeDraftChange={handlePracticeDraftChange}
              onPracticeRate={handlePracticeRate}
              onPracticeReset={handlePracticeReset}
              onOpenContext={handleOpenContext}
              onOpenPptRef={handleOpenPptRef}
            />
          )}

          {activeView === 'mockbank' && (
            <MockExamBank
              dataset={mockDataset}
              loading={mockLoading}
              error={mockError}
              onRetryLoad={fetchMockExams}
              chapters={studyData.chapters}
              initialChapterFilter={mockSeedChapter}
              initialPaperId={mockSeedPaperId}
              initialJumpNonce={mockJumpNonce}
              practiceState={mockPractice}
              onToggleDone={handleToggleMockDone}
              onToggleBookmark={handleToggleMockBookmark}
              onRecordOptionSelect={handleRecordOptionSelect}
              onSubmitMultiOption={handleSubmitMultiOption}
              onRecordSubjective={handleRecordSubjective}
              onResetQuestionRound={handleResetQuestionRound}
              onSubmitExamRound={handleSubmitExamRound}
              onStartNewRound={handleStartNewRound}
              onUpdateSelfNote={handleUpdateMockSelfNote}
              onImportPracticeState={setMockPractice}
              onOpenContext={handleOpenContext}
              onOpenPptRef={handleOpenPptRef}
              onOpenPdf={handleOpenPdf}
              onJumpToDeepProblem={handleJumpToProblem}
            />
          )}

          {activeView === 'reader' && (
            <TextbookReader
              corpus={corpus}
              loading={corpusLoading}
              error={corpusError}
              pptCorpus={pptCorpus}
              pptLoading={pptLoading}
              pptError={pptError}
              notesCorpus={notesCorpus}
              notesLoading={notesLoading}
              notesError={notesError}
              cards={studyData.knowledgeCards}
              problems={studyData.problems}
              userState={userState}
              initialQuery={readerSeedQuery}
              initialSubTab={readerSeedSubTab}
              initialDocFilter={readerSeedDoc}
              focusSearchNonce={readerFocusNonce}
              onRetryLoad={fetchCorpus}
              onRetryPptLoad={fetchPptCorpus}
              onRetryNotesLoad={fetchNotesCorpus}
              onToggleChecked={handleToggleChecked}
              onOpenContext={handleOpenContext}
              onOpenPptRef={handleOpenPptRef}
              onOpenPdf={handleOpenPdf}
            />
          )}
        </div>
      </main>

      {/* Mobile bottom tab bar (< 768px) */}
      <nav className="mobile-bottom-nav" role="tablist" aria-label="移动端主导航">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const selected = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              className="mobile-bottom-nav__btn"
              aria-selected={selected}
              aria-controls={`panel-${item.id}`}
              onClick={() => setActiveView(item.id)}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <ContextDrawer
        target={drawerTarget}
        corpus={corpus}
        corpusLoading={corpusLoading}
        corpusError={corpusError}
        onRetryCorpus={fetchCorpus}
        pptCorpus={pptCorpus}
        pptLoading={pptLoading}
        pptError={pptError}
        onRetryPpt={fetchPptCorpus}
        notesCorpus={notesCorpus}
        onClose={() => setDrawerTarget(null)}
      />
    </div>
  );
}
