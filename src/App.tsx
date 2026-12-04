import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, ClipboardCheck, Layers, Network, Search } from 'lucide-react';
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

const studyData = rawStudyData as StudyData;
const STORAGE_KEY = 'ds-exam-studio-annotations-v1';
const MOCK_STORAGE_KEY = 'ds-exam-studio-quiz-v1';

type WorkspaceView = 'framework' | 'knowledge' | 'problems' | 'mockbank' | 'reader';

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

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-workspace">
        跳至数据结构复习工作区
      </a>

      <header className="topbar">
        <div className="topbar__inner">
          <div className="brand">
            <a
              href="?view=framework"
              className="brand__title"
              onClick={(e) => {
                e.preventDefault();
                setActiveView('framework');
              }}
            >
              数据结构工作台
            </a>
            <span className="brand__sub">思维导图 · 题型精讲 · 循环刷题</span>
          </div>

          <nav className="primary-tabs" role="tablist" aria-label="复习工作台主视图">
            <button
              type="button"
              role="tab"
              className="primary-tab"
              aria-selected={activeView === 'framework'}
              title="查看 9 张高清动态缩放思维导图，下载全部 41 份原始课件、真题与 MOOC 讲义"
              onClick={() => setActiveView('framework')}
            >
              <Network size={15} aria-hidden="true" />
              <span>导图与资料</span>
            </button>
            <button
              type="button"
              role="tab"
              className="primary-tab"
              aria-selected={activeView === 'knowledge'}
              title="24 张分章考纲精读卡片，对照教材逐字原文记录笔记与打卡"
              onClick={() => setActiveView('knowledge')}
            >
              <BookOpen size={15} aria-hidden="true" />
              <span>考点精读</span>
            </button>
            <button
              type="button"
              role="tab"
              className="primary-tab"
              aria-selected={activeView === 'problems'}
              title="26 道两套广工 A 卷真题深度精讲：分步思路、动态图解与满分答案"
              onClick={() => setActiveView('problems')}
            >
              <ClipboardCheck size={15} aria-hidden="true" />
              <span>真题精讲</span>
            </button>
            <button
              type="button"
              role="tab"
              className="primary-tab"
              aria-selected={activeView === 'mockbank'}
              title="22 套试卷共 849 题在线刷题、自动判分、错题本与历次正确率曲线"
              onClick={() => setActiveView('mockbank')}
            >
              <Layers size={15} aria-hidden="true" />
              <span>在线刷题</span>
            </button>
            <button
              type="button"
              role="tab"
              className="primary-tab"
              aria-selected={activeView === 'reader'}
              title="全文秒搜 16,824 段教材 Word、980 页原版 PPT 与 375 页真题/作业/MOOC PDF"
              onClick={() => setActiveView('reader')}
            >
              <Search size={15} aria-hidden="true" />
              <span>全文检索</span>
            </button>
          </nav>

          <div className="topbar__meta">
            <div className="progress-pill">
              <span>已掌握真题</span>
              <span className="progress-pill__num">
                {solvedCount}/{studyData.problems.length}
              </span>
            </div>
            <div className="progress-pill">
              <span>最近正确率</span>
              <span className="progress-pill__num">{latestRoundAcc}</span>
            </div>
          </div>
        </div>
      </header>

      <main id="main-workspace" className="workspace">
        {activeView === 'knowledge' && (
          <section className="view-guide-bar" aria-label="考点精读功能说明">
            <div>
              <h1 className="view-guide-bar__title">考点精读 · 24 张高频考纲卡片</h1>
              <p className="view-guide-bar__desc">
                怎么用：左侧选考点，上方蓝色块是<strong>提炼速记要点</strong>，下方靛蓝左栏是<strong>教材逐字原文</strong>、右栏可打勾掌握并写你自己的笔记。
              </p>
            </div>
            <span className="tag tag--accent num">共 {studyData.meta.verifiedQuotesCount} 处教材原文定位</span>
          </section>
        )}

        {activeView === 'problems' && (
          <section className="view-guide-bar" aria-label="真题精讲功能说明">
            <div>
              <h1 className="view-guide-bar__title">真题精讲 · 两套广工 A 卷全题型拆解（26 题）</h1>
              <p className="view-guide-bar__desc">
                怎么区分：黑边白底卡片为<strong>【真题原题题面】</strong>，下方蓝色/绿色卡片为<strong>【辅导思路与标准解答】</strong>，右上角可切换「实战自测 / 完整精讲 / 盲测遮挡」。
              </p>
            </div>
            <span className="tag tag--accent num">已掌握 {solvedCount}/{studyData.problems.length}</span>
          </section>
        )}

        {activeView === 'reader' && (
          <section className="view-guide-bar" aria-label="全文检索功能说明">
            <div>
              <h1 className="view-guide-bar__title">全文检索 · 教材 Word / 原版 PPT / 真题与 MOOC 讲义</h1>
              <p className="view-guide-bar__desc">
                怎么用：输入任意术语或公式名，一键定位到教材原文段落、980 页原版课堂 PPT，或 375 页真题/作业/西北大学 MOOC 讲义高清页码。
              </p>
            </div>
            <span className="tag tag--accent num">
              可检索 {(studyData.meta.wordParagraphsIndexed + studyData.meta.pptSlidesIndexed + 375).toLocaleString()} 个原文单元
            </span>
          </section>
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
            onRetryLoad={fetchCorpus}
            onRetryPptLoad={fetchPptCorpus}
            onRetryNotesLoad={fetchNotesCorpus}
            onToggleChecked={handleToggleChecked}
            onOpenContext={handleOpenContext}
            onOpenPptRef={handleOpenPptRef}
            onOpenPdf={handleOpenPdf}
          />
        )}
      </main>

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
