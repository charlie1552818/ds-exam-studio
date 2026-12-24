import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  CloudMoon,
  FileText,
  Flame,
  Keyboard,
  Layers,
  Moon,
  Network,
  RefreshCw,
  Search,
  Sigma,
  Sun,
  Waves,
  X,
} from 'lucide-react';
import { STUDY_INDEX } from './data/studyIndex.generated';
import { MIND_MAP_HOTSPOT_BY_ID } from './data/mindMapLinks.generated';
import type { MindMapHotspot } from './data/mindMapLinks.generated';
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
import { SkeletonCards, ToastNotice, UsageTipPopover } from './components/UiPrimitives';
import type { FormulasSubTab, TopicDrillSpec } from './components/FormulasTopicsHub';
import type { CramCategoryId } from './data/examCramData';
import { loadCramProgress, saveCramProgress } from './utils/cramStore';
import type { CramProgressState } from './utils/cramStore';
import { WeChatNoticeBanner } from './components/WeChatNoticeBanner';
import { ExamCountdownPopover } from './components/ExamCountdownWidget';
import { fetchJsonCached } from './utils/corpusCache';
import { applySrsOutcome, isSrsDue, loadSrsState, saveSrsState } from './utils/srsStore';
import type { SrsStateMap } from './utils/srsStore';
import { clearResumeState, loadResumeState, saveResumeState } from './utils/resumeStore';
import type { ResumeState } from './utils/resumeStore';
import {
  BACKUP_SCHEMA_VERSION,
  loadBackupMeta,
  saveBackupMeta,
  validateBackupJson,
} from './utils/backupMeta';
import type { BackupMetaState } from './utils/backupMeta';
import { loadExamDate, saveExamDate } from './utils/examPlanStore';
import { isWeChatBrowser } from './utils/wechat';
import {
  THEME_CYCLE,
  THEME_META,
  cycleThemeManually,
  loadEffectiveTheme,
  type EffectiveThemeResult,
  type ThemeMode,
} from './utils/themeSchedule';

// Route-level & overlay code splitting for faster first load on mobile & mainland networks
const KnowledgeFramework = lazy(() =>
  import('./components/KnowledgeFramework').then((m) => ({ default: m.KnowledgeFramework })),
);
const KnowledgeStudio = lazy(() =>
  import('./components/KnowledgeStudio').then((m) => ({ default: m.KnowledgeStudio })),
);
const FormulasTopicsHub = lazy(() =>
  import('./components/FormulasTopicsHub').then((m) => ({ default: m.FormulasTopicsHub })),
);
const ExamCramVault = lazy(() =>
  import('./components/ExamCramVault').then((m) => ({ default: m.ExamCramVault })),
);
const ProblemWalkthrough = lazy(() =>
  import('./components/ProblemWalkthrough').then((m) => ({ default: m.ProblemWalkthrough })),
);
const MockExamBank = lazy(() =>
  import('./components/MockExamBank').then((m) => ({ default: m.MockExamBank })),
);
const TextbookReader = lazy(() =>
  import('./components/TextbookReader').then((m) => ({ default: m.TextbookReader })),
);
const ContextDrawer = lazy(() =>
  import('./components/ContextDrawer').then((m) => ({ default: m.ContextDrawer })),
);
const CommandPaletteModal = lazy(() =>
  import('./components/StudyOverlays').then((m) => ({ default: m.CommandPaletteModal })),
);
const ShortcutsHelpModal = lazy(() =>
  import('./components/StudyOverlays').then((m) => ({ default: m.ShortcutsHelpModal })),
);

const STORAGE_KEY = 'ds-exam-studio-annotations-v1';
const MOCK_STORAGE_KEY = 'ds-exam-studio-quiz-v1';

type WorkspaceView =
  | 'framework'
  | 'knowledge'
  | 'formulas'
  | 'cram'
  | 'problems'
  | 'mockbank'
  | 'reader';

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  shortLabel: string;
  title: string;
  icon: typeof Network;
}> = [
  {
    id: 'framework',
    label: '导图总览',
    shortLabel: '导图',
    title: '9 张全框格超链接矢量思维导图、分章蓝图与考前速查表',
    icon: Network,
  },
  {
    id: 'knowledge',
    label: '考点精读',
    shortLabel: '考点',
    title: '全书第 1–9 章金橙高亮勾教材、书旁批注与 24 张高频考纲卡片',
    icon: BookOpen,
  },
  {
    id: 'formulas',
    label: '公式专题',
    shortLabel: '专题',
    title: '全书 37 条公式总览与 11 大高频专题（树与图 65% 重心 + C 指针代码挖空自测）',
    icon: Sigma,
  },
  {
    id: 'cram',
    label: '考前速背',
    shortLabel: '速背',
    title: '109 条高回报考前必背总库：2026 老师考情、公式、单位换算、二级结论、结论表、C 模板与大题套路',
    icon: Flame,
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
    title: '44 套卷共 1,432 题（含 5 套 2025 考风错位全真整卷）自动判分、整卷导出 PDF 与正确率曲线',
    icon: Layers,
  },
  {
    id: 'reader',
    label: '检索与资料',
    shortLabel: '检索',
    title: '秒搜教材 Word、原版 PPT、2026 随堂笔记与历年真题 PDF，并一站预览下载 48 份资料中心原件',
    icon: Search,
  },
];

function readUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
  const view: WorkspaceView =
    rawView === 'framework' ||
    rawView === 'knowledge' ||
    rawView === 'formulas' ||
    rawView === 'cram' ||
    rawView === 'problems' ||
    rawView === 'mockbank' ||
    rawView === 'reader'
      ? rawView
      : 'framework';
  const rawCramCat = params.get('cat');
  const cramCat: 'all' | CramCategoryId =
    rawCramCat === 'instructor' ||
    rawCramCat === 'formulas' ||
    rawCramCat === 'units' ||
    rawCramCat === 'corollaries' ||
    rawCramCat === 'conclusions' ||
    rawCramCat === 'templates' ||
    rawCramCat === 'playbooks'
      ? rawCramCat
      : 'all';
  const chapter = params.get('chapter') || 'all';
  const card = params.get('card') || STUDY_INDEX.cardIndex[0]?.id || '';
  const problem = params.get('problem') || STUDY_INDEX.problemIndex[0]?.id || '';
  const rawMode = params.get('mode');
  const mode: 'practice' | 'guided' | 'blind' =
    rawMode === 'practice' || rawMode === 'blind' ? rawMode : 'guided';
  const rawTopic = params.get('topic') || '';
  const topic = rawTopic && MIND_MAP_HOTSPOT_BY_ID[rawTopic] ? rawTopic : null;
  const spec = params.get('spec') || 'topic-bt-props-unique';
  const rawSub = params.get('sub');
  const formulasSub: FormulasSubTab = rawSub === 'formulas' ? 'formulas' : 'topics';
  const rawTab = params.get('tab');
  const readerTab: 'search' | 'ppt' | 'notesPdf' | 'materials' | 'notes' | undefined =
    rawTab === 'search' ||
    rawTab === 'ppt' ||
    rawTab === 'notesPdf' ||
    rawTab === 'materials' ||
    rawTab === 'notes'
      ? rawTab
      : undefined;
  const mockTab:
    | 'paper'
    | 'topics'
    | 'teacher'
    | 'exam100'
    | 'custom'
    | 'srs'
    | 'wrong'
    | 'bookmark'
    | 'browse'
    | undefined =
    rawTab === 'paper' ||
    rawTab === 'topics' ||
    rawTab === 'teacher' ||
    rawTab === 'exam100' ||
    rawTab === 'custom' ||
    rawTab === 'srs' ||
    rawTab === 'wrong' ||
    rawTab === 'bookmark' ||
    rawTab === 'browse'
      ? rawTab
      : undefined;
  return { view, chapter, card, problem, mode, topic, spec, formulasSub, cramCat, readerTab, mockTab };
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
  const [srsState, setSrsState] = useState<SrsStateMap>(() => loadSrsState());
  const [cramState, setCramState] = useState<CramProgressState>(() => loadCramProgress());
  const [cramCategory, setCramCategory] = useState<'all' | CramCategoryId>(initial.cramCat);
  const [resumeState, setResumeState] = useState<ResumeState>(() => loadResumeState());
  const [backupMeta, setBackupMeta] = useState<BackupMetaState>(() => loadBackupMeta());
  const [examDate, setExamDate] = useState<string>(() => loadExamDate());
  const [fullStudyData, setFullStudyData] = useState<StudyData | null>(null);
  const [swWaitingWorker, setSwWaitingWorker] = useState<ServiceWorker | null>(null);
  const [globalToast, setGlobalToast] = useState<string | null>(null);

  const flashToast = useCallback((msg: string) => {
    setGlobalToast(msg);
    window.setTimeout(() => setGlobalToast(null), 2600);
  }, []);

  const ensureFullStudyData = useCallback(async (): Promise<StudyData> => {
    if (fullStudyData) return fullStudyData;
    const mod = await import('./data/studyData.json');
    const loaded = mod.default as StudyData;
    setFullStudyData(loaded);
    return loaded;
  }, [fullStudyData]);

  // Lazy-load full studyData.json for views that render textbook highlights, cards, formulas/topics, problems, or quiz answer folios
  useEffect(() => {
    if (
      (activeView === 'knowledge' ||
        activeView === 'formulas' ||
        activeView === 'problems' ||
        activeView === 'mockbank' ||
        activeView === 'reader') &&
      !fullStudyData
    ) {
      void ensureFullStudyData();
    }
  }, [activeView, fullStudyData, ensureFullStudyData]);

  // Listen for prompt-type SW update events
  useEffect(() => {
    const onSwUpdate = (e: Event) => {
      const worker = (e as CustomEvent<{ worker?: ServiceWorker }>).detail?.worker ?? null;
      if (worker) setSwWaitingWorker(worker);
    };
    window.addEventListener('ds-sw-update', onSwUpdate);
    return () => window.removeEventListener('ds-sw-update', onSwUpdate);
  }, []);

  useEffect(() => {
    saveBackupMeta(backupMeta);
  }, [backupMeta]);

  const handleChangeExamDate = useCallback((nextDate: string) => {
    setExamDate(nextDate);
    saveExamDate(nextDate);
  }, []);

  const bumpBackupCounter = useCallback(() => {
    setBackupMeta((prev) => ({
      ...prev,
      firstActivityAt: prev.firstActivityAt ?? Date.now(),
      answersSinceBackup: prev.answersSinceBackup + 1,
    }));
  }, []);

  // Cross-view deep links
  const [focusedTopicId, setFocusedTopicId] = useState<string | null>(initial.topic);
  const [selectedSpecialTopicId, setSelectedSpecialTopicId] = useState<string>(initial.spec);
  const [formulasSubTab, setFormulasSubTab] = useState<FormulasSubTab>(initial.formulasSub);
  const [externalDrill, setExternalDrill] = useState<{
    nonce: number;
    title: string;
    questionIds: string[];
  } | null>(null);
  const [mindMapReturnId, setMindMapReturnId] = useState<string | undefined>(undefined);
  const [mindMapReturnNonce, setMindMapReturnNonce] = useState<number>(0);
  const [readerSeedQuery, setReaderSeedQuery] = useState<string>('');
  const [readerSeedSubTab, setReaderSeedSubTab] = useState<
    'search' | 'ppt' | 'notesPdf' | 'materials' | 'notes' | undefined
  >(initial.readerTab);
  const [readerSeedDoc, setReaderSeedDoc] = useState<string | undefined>(undefined);
  const [mockSeedChapter, setMockSeedChapter] = useState<string | undefined>(undefined);
  const [mockSeedPaperId, setMockSeedPaperId] = useState<number | undefined>(undefined);
  const [mockSeedQuestionIdx, setMockSeedQuestionIdx] = useState<number | undefined>(undefined);
  const [mockSeedTab, setMockSeedTab] = useState<
    | 'paper'
    | 'topics'
    | 'teacher'
    | 'exam100'
    | 'custom'
    | 'srs'
    | 'wrong'
    | 'bookmark'
    | 'browse'
    | undefined
  >(initial.mockTab);
  const [mockSeedTopicId, setMockSeedTopicId] = useState<string | undefined>(
    initial.mockTab === 'topics' ? initial.spec : undefined,
  );
  const [mockJumpNonce, setMockJumpNonce] = useState<number>(0);

  // Lazy-loaded datasets (cached in IndexedDB)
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
  const [themeState, setThemeState] = useState<EffectiveThemeResult>(() => loadEffectiveTheme());
  const theme: ThemeMode = themeState.theme;
  const [scrolled, setScrolled] = useState(false);
  const [readerFocusNonce, setReaderFocusNonce] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobileQuizFocus, setMobileQuizFocus] = useState(false);
  const inWeChat = useMemo(() => isWeChatBrowser(), []);
  const [wechatDismissed, setWechatDismissed] = useState(false);

  // Sync data-theme + meta theme-color across all 4 UI modes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_META[theme].themeColor);
    }
  }, [theme]);

  // Automatic Beijing-time (UTC+8) UI schedule watcher (every 20s + on tab visibility return)
  useEffect(() => {
    const syncByBeijingClock = () => {
      const next = loadEffectiveTheme();
      setThemeState((prev) => {
        if (prev.theme !== next.theme) {
          const root = document.documentElement;
          root.classList.add('theme-switching');
          root.setAttribute('data-theme', next.theme);
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              root.classList.remove('theme-switching');
            });
          });
          setGlobalToast(
            `北京时间 ${next.scheduled.timeLabel}（${next.scheduled.slotLabel}），已自动切换至：${THEME_META[next.theme].label}`,
          );
          window.setTimeout(() => setGlobalToast(null), 3000);
          return next;
        }
        if (
          prev.isManual !== next.isManual ||
          prev.scheduled.slotKey !== next.scheduled.slotKey ||
          prev.scheduled.timeLabel !== next.scheduled.timeLabel
        ) {
          return next;
        }
        return prev;
      });
    };

    const timerId = window.setInterval(syncByBeijingClock, 20000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncByBeijingClock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handleToggleTheme = useCallback(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    const next = cycleThemeManually(themeState.theme);
    root.setAttribute('data-theme', next.theme);
    setThemeState(next);
    setGlobalToast(
      next.isManual
        ? `已手动切换至：${THEME_META[next.theme].label}（当前时段内有效，下一北京时间时段自动恢复）`
        : `已恢复当前北京时间自动主题：${THEME_META[next.theme].label}`,
    );
    window.setTimeout(() => setGlobalToast(null), 2600);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }, [themeState.theme]);

  // Scroll state
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd + K (Command Palette), ? (Shortcut Help)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShortcutsOpen(false);
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const el = e.target as HTMLElement | null;
        if (
          el &&
          (el.tagName === 'INPUT' ||
            el.tagName === 'TEXTAREA' ||
            el.tagName === 'SELECT' ||
            el.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        setPaletteOpen(false);
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sync URL query params (strictly preserved format)
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('view', activeView);
    if (selectedChapter !== 'all') params.set('chapter', selectedChapter);
    if (activeView === 'knowledge') {
      if (focusedTopicId) params.set('topic', focusedTopicId);
      else if (selectedCardId) params.set('card', selectedCardId);
    }
    if (activeView === 'formulas') {
      params.set('sub', formulasSubTab);
      if (formulasSubTab === 'topics' && selectedSpecialTopicId) {
        params.set('spec', selectedSpecialTopicId);
      }
    }
    if (activeView === 'cram' && cramCategory !== 'all') {
      params.set('cat', cramCategory);
    }
    if (activeView === 'problems' && selectedProblemId) {
      params.set('problem', selectedProblemId);
      params.set('mode', studyMode);
    }
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [
    activeView,
    selectedChapter,
    selectedCardId,
    focusedTopicId,
    formulasSubTab,
    selectedSpecialTopicId,
    cramCategory,
    selectedProblemId,
    studyMode,
  ]);

  // Persist localStorage keys (exact formats preserved)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(userState));
    } catch {
      // Ignore quota errors
    }
  }, [userState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(mockPractice));
    } catch {
      // Ignore quota errors
    }
  }, [mockPractice]);

  useEffect(() => {
    saveSrsState(srsState);
  }, [srsState]);

  useEffect(() => {
    saveCramProgress(cramState);
  }, [cramState]);

  useEffect(() => {
    saveResumeState(resumeState);
  }, [resumeState]);

  // Track resume progress for knowledge & problems automatically (with per-item timestamps)
  useEffect(() => {
    if (activeView === 'knowledge' && selectedCardId) {
      const card = STUDY_INDEX.cardIndex.find((c) => c.id === selectedCardId);
      if (card) {
        const now = Date.now();
        setResumeState((prev) => ({
          ...prev,
          lastView: 'knowledge',
          knowledgeCardId: card.id,
          knowledgeCardTitle: card.title,
          knowledgeCardUpdatedAt: now,
          updatedAt: now,
        }));
      }
    } else if (activeView === 'problems' && selectedProblemId) {
      const prob = STUDY_INDEX.problemIndex.find((p) => p.id === selectedProblemId);
      if (prob) {
        const now = Date.now();
        setResumeState((prev) => ({
          ...prev,
          lastView: 'problems',
          problemId: prob.id,
          problemTitle: prob.title,
          problemUpdatedAt: now,
          updatedAt: now,
        }));
      }
    }
  }, [activeView, selectedCardId, selectedProblemId]);

  const handleTrackQuizProgress = useCallback(
    (paperId: number, paperTitle: string, questionIdx: number) => {
      if (paperId <= 0) return;
      const now = Date.now();
      setResumeState((prev) => ({
        ...prev,
        lastView: 'mockbank',
        paperId,
        paperTitle,
        questionIdx,
        paperUpdatedAt: now,
        updatedAt: now,
      }));
    },
    [],
  );

  const handleClearResume = useCallback(() => {
    clearResumeState();
    setResumeState({});
    flashToast('已清除继续学习记录');
  }, [flashToast]);

  // Reset mobile focus mode when leaving mockbank
  useEffect(() => {
    if (activeView !== 'mockbank') {
      setMobileQuizFocus(false);
    }
  }, [activeView]);

  // Cached dataset loaders (IndexedDB + network)
  const fetchCorpus = useCallback(async () => {
    setCorpusLoading(true);
    setCorpusError(null);
    try {
      const data = await fetchJsonCached<CorpusRecord[]>(
        'textbook-corpus',
        `${import.meta.env.BASE_URL}textbook-corpus.json`,
      );
      setCorpus(data);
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
      const data = await fetchJsonCached<PptCorpusRecord[]>(
        'ppt-corpus',
        `${import.meta.env.BASE_URL}ppt-corpus.json`,
      );
      setPptCorpus(data);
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
      const data = await fetchJsonCached<NotesCorpusRecord[]>(
        'notes-corpus',
        `${import.meta.env.BASE_URL}notes-corpus.json`,
      );
      setNotesCorpus(data);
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
      const data = await fetchJsonCached<MaterialsManifest>(
        'materials-manifest',
        `${import.meta.env.BASE_URL}materials-manifest.json`,
      );
      setManifest(data);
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
      const data = await fetchJsonCached<MockExamDataset>(
        'mock-exams',
        `${import.meta.env.BASE_URL}mock-exams.json`,
      );
      setMockDataset(data);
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
    if (
      (activeView === 'framework' || activeView === 'reader') &&
      !manifest &&
      !manifestLoading &&
      !manifestError
    ) {
      void fetchManifest();
    }
  }, [activeView, manifest, manifestLoading, manifestError, fetchManifest]);

  useEffect(() => {
    if (
      (activeView === 'mockbank' || activeView === 'formulas') &&
      !mockDataset &&
      !mockLoading &&
      !mockError
    ) {
      void fetchMockExams();
    }
  }, [activeView, mockDataset, mockLoading, mockError, fetchMockExams]);

  // Handlers for annotations & problems
  const handleToggleChecked = useCallback(
    (key: string) => {
      setUserState((prev) => ({
        ...prev,
        checkedIds: { ...prev.checkedIds, [key]: !prev.checkedIds[key] },
      }));
      bumpBackupCounter();
    },
    [bumpBackupCounter],
  );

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
      // Lock once picked for this attempt; require clicking 「重置重刷」 to retry
      if (prev.problemMcqPicks[pid]) return prev;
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

  // Handlers for Mock Exam Bank + automatic SRS 1/3/7 day scheduling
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
      allowOverwrite = false,
    ) => {
      // Lock graded questions in the current round unless explicitly starting an unlocked wrong-book redo
      if (mockPractice.submittedKeys[dedupeKey] && !allowOverwrite) {
        return;
      }

      const curNow =
        mockPractice.submittedKeys[dedupeKey] && allowOverwrite
          ? []
          : mockPractice.selectedOptions[dedupeKey] ?? [];
      const nextNow = isMulti
        ? curNow.includes(optionKey)
          ? curNow.filter((k) => k !== optionKey)
          : [...curNow, optionKey].sort()
        : [optionKey];

      const srsGrade =
        !isMulti && instantGrade && answerKeys && answerKeys.length > 0
          ? [...nextNow].sort().join('') === [...answerKeys].sort().join('')
          : undefined;

      setMockPractice((prev) => {
        if (prev.submittedKeys[dedupeKey] && !allowOverwrite) {
          return prev;
        }
        const cur =
          prev.submittedKeys[dedupeKey] && allowOverwrite
            ? []
            : prev.selectedOptions[dedupeKey] ?? [];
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

      if (srsGrade !== undefined) {
        setSrsState((prev) => applySrsOutcome(prev, dedupeKey, srsGrade));
      }
      bumpBackupCounter();
    },
    [bumpBackupCounter, mockPractice.selectedOptions, mockPractice.submittedKeys],
  );

  const handleSubmitMultiOption = useCallback(
    (
      dedupeKey: string,
      answerKeys: string[] | undefined,
      round: number,
      allowOverwrite = false,
    ) => {
      if (mockPractice.submittedKeys[dedupeKey] && !allowOverwrite) return;
      const selNow = mockPractice.selectedOptions[dedupeKey] ?? [];
      if (selNow.length === 0) return;

      const srsGrade =
        answerKeys && answerKeys.length > 0
          ? [...selNow].sort().join('') === [...answerKeys].sort().join('')
          : undefined;

      setMockPractice((prev) => {
        if (prev.submittedKeys[dedupeKey] && !allowOverwrite) return prev;
        const sel = prev.selectedOptions[dedupeKey] ?? [];
        if (sel.length === 0) return prev;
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

      if (srsGrade !== undefined) {
        setSrsState((prev) => applySrsOutcome(prev, dedupeKey, srsGrade));
      }
      bumpBackupCounter();
    },
    [bumpBackupCounter, mockPractice.selectedOptions, mockPractice.submittedKeys],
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
          submittedKeys: { ...prev.submittedKeys, [dedupeKey]: true },
          doneKeys: { ...prev.doneKeys, [dedupeKey]: true },
          attemptHistory: {
            ...prev.attemptHistory,
            [dedupeKey]: [rec, ...prevHist].slice(0, 30),
          },
        };
      });
      if (rating === 'missed') {
        setSrsState((prev) => applySrsOutcome(prev, dedupeKey, false));
      } else if (rating === 'mastered') {
        setSrsState((prev) => applySrsOutcome(prev, dedupeKey, true));
      }
    },
    [],
  );

  const handleMarkSubjectiveDone = useCallback((dedupeKey: string) => {
    setMockPractice((prev) => {
      if (prev.doneKeys[dedupeKey] && prev.submittedKeys[dedupeKey]) return prev;
      return {
        ...prev,
        doneKeys: { ...prev.doneKeys, [dedupeKey]: true },
        submittedKeys: { ...prev.submittedKeys, [dedupeKey]: true },
      };
    });
  }, []);

  const handleResetQuestionRound = useCallback((dedupeKey: string) => {
    setMockPractice((prev) => {
      const nextSel = { ...prev.selectedOptions };
      const nextSub = { ...prev.submittedKeys };
      const nextRate = { ...prev.selfRatings };
      const nextDone = { ...prev.doneKeys };
      delete nextSel[dedupeKey];
      delete nextSub[dedupeKey];
      delete nextRate[dedupeKey];
      delete nextDone[dedupeKey];
      return {
        ...prev,
        selectedOptions: nextSel,
        submittedKeys: nextSub,
        selfRatings: nextRate,
        doneKeys: nextDone,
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
      let subjectiveRated = 0;
      let subjectiveTotal = 0;
      const wrongQuestionIds: string[] = [];
      const answersSnapshot: Record<string, string[]> = {};
      const srsBatch: Array<{ key: string; ok: boolean }> = [];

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
            srsBatch.push({ key: q.dedupeKey, ok });
            if (ok) objectiveCorrect += 1;
            else wrongQuestionIds.push(q.id);
          } else {
            wrongQuestionIds.push(q.id);
          }
        } else {
          subjectiveTotal += 1;
          if (rating || note.length > 0 || mockPractice.doneKeys[q.dedupeKey]) answeredCount += 1;
          if (rating) subjectiveRated += 1;
          if (rating === 'mastered') subjectiveMastered += 1;
          else if (rating === 'missed') wrongQuestionIds.push(q.id);
        }
      }

      const denom =
        objectiveTotal > 0
          ? objectiveTotal + subjectiveRated
          : Math.max(1, subjectiveRated > 0 ? subjectiveRated : subjectiveTotal);
      const numer = objectiveTotal > 0 ? objectiveCorrect + subjectiveMastered : subjectiveMastered;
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
        subjectiveRated,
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
          } else if (!hasObj) {
            const noteTxt = prev.selfNotes[q.dedupeKey]?.trim() ?? '';
            if (prev.selfRatings[q.dedupeKey] || noteTxt.length > 0) {
              nextSubmitted[q.dedupeKey] = true;
              nextDone[q.dedupeKey] = true;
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

      if (srsBatch.length > 0) {
        setSrsState((prev) => {
          let next = prev;
          for (const item of srsBatch) {
            next = applySrsOutcome(next, item.key, item.ok, now);
          }
          return next;
        });
      }

      return submission;
    },
    [mockPractice],
  );

  const handleStartNewRound = useCallback((paperId: number, dedupeKeys: string[]) => {
    setMockPractice((prev) => {
      const nextSel = { ...prev.selectedOptions };
      const nextSub = { ...prev.submittedKeys };
      const nextRate = { ...prev.selfRatings };
      const nextDone = { ...prev.doneKeys };
      for (const dk of dedupeKeys) {
        delete nextSel[dk];
        delete nextSub[dk];
        delete nextRate[dk];
        delete nextDone[dk];
      }
      const nextRound = (prev.paperRounds[paperId] ?? 1) + 1;
      return {
        ...prev,
        selectedOptions: nextSel,
        submittedKeys: nextSub,
        selfRatings: nextRate,
        doneKeys: nextDone,
        paperRounds: { ...prev.paperRounds, [paperId]: nextRound },
      };
    });
  }, []);

  const handleUpdateMockSelfNote = useCallback((dedupeKey: string, note: string) => {
    setMockPractice((prev) => {
      const trimmed = note.trim();
      const nextDone = { ...prev.doneKeys };
      const nextSub = { ...prev.submittedKeys };
      if (trimmed.length > 0) {
        nextDone[dedupeKey] = true;
        nextSub[dedupeKey] = true;
      }
      return {
        ...prev,
        selfNotes: { ...prev.selfNotes, [dedupeKey]: note },
        doneKeys: nextDone,
        submittedKeys: nextSub,
      };
    });
  }, []);

  const handleExportUnifiedBackup = useCallback(() => {
    const payload = {
      app: 'ds-exam-studio',
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      practiceState: mockPractice,
      userState,
      srsState,
      cramState,
      examDate: examDate || null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ds-exam-studio-backup-v${BACKUP_SCHEMA_VERSION}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMeta((prev) => ({
      ...prev,
      lastBackupAt: Date.now(),
      answersSinceBackup: 0,
      dismissedUntil: null,
    }));
    flashToast('已导出全站进度与笔记备份（v2 JSON）');
  }, [mockPractice, userState, srsState, cramState, examDate, flashToast]);

  const handleImportUnifiedBackup = useCallback(
    (rawText: string): { ok: boolean; message: string } => {
      const res = validateBackupJson(rawText);
      if (!res.ok) {
        return { ok: false, message: res.error };
      }
      const {
        practiceState: nextPractice,
        userState: nextUser,
        srsState: nextSrs,
        cramState: nextCram,
        examDate: nextExam,
      } = res.data;
      if (nextPractice) {
        setMockPractice((prev) => ({
          ...prev,
          ...nextPractice,
          paperSubmissions: Array.isArray(nextPractice.paperSubmissions)
            ? nextPractice.paperSubmissions
            : prev.paperSubmissions,
        }));
      }
      if (nextUser) {
        setUserState((prev) => ({
          ...prev,
          ...nextUser,
          checkedIds: { ...prev.checkedIds, ...(nextUser.checkedIds ?? {}) },
          customNotes: { ...prev.customNotes, ...(nextUser.customNotes ?? {}) },
          solvedProblems: { ...prev.solvedProblems, ...(nextUser.solvedProblems ?? {}) },
        }));
      }
      if (nextSrs) setSrsState(nextSrs);
      if (nextCram) {
        setCramState((prev) => ({
          memorizedIds: { ...prev.memorizedIds, ...(nextCram.memorizedIds ?? {}) },
          starredIds: { ...prev.starredIds, ...(nextCram.starredIds ?? {}) },
        }));
      }
      if (typeof nextExam === 'string') handleChangeExamDate(nextExam);
      setBackupMeta((prev) => ({
        ...prev,
        lastBackupAt: Date.now(),
        answersSinceBackup: 0,
      }));
      return {
        ok: true,
        message: `已成功导入备份（v${res.data.schemaVersion}），刷题进度与笔记已同步恢复`,
      };
    },
    [handleChangeExamDate],
  );

  const buildNotesAndExport = useCallback(
    async (mode: 'download' | 'print') => {
      const [sd, notesMod] = await Promise.all([
        ensureFullStudyData(),
        import('./utils/notesExport'),
      ]);
      let ds = mockDataset;
      if (!ds) {
        try {
          ds = await fetchJsonCached<MockExamDataset>(
            'mock-exams',
            `${import.meta.env.BASE_URL}mock-exams.json`,
          );
          setMockDataset(ds);
        } catch {
          ds = null;
        }
      }
      const wrongQs: MockQuestion[] = ds
        ? ds.questions.filter((q) => {
            if (mockPractice.selfRatings[q.dedupeKey] === 'missed') return true;
            if (!q.answerKeys?.length || !mockPractice.submittedKeys[q.dedupeKey]) return false;
            const picked = mockPractice.selectedOptions[q.dedupeKey] ?? [];
            if (picked.length === 0) return false;
            return [...picked].sort().join('') !== [...q.answerKeys].sort().join('');
          })
        : [];
      const { markdown, stats } = notesMod.buildPersonalNotesMarkdown({
        chapters: sd.chapters,
        cards: sd.knowledgeCards,
        problems: sd.problems,
        userState,
        wrongQuestions: wrongQs,
      });
      if (mode === 'download') {
        const fname = `数据结构工作台_我的复习笔记_${new Date().toISOString().slice(0, 10)}.md`;
        notesMod.downloadMarkdownFile(fname, markdown);
        flashToast(`已导出个人笔记（${stats.notes} 条笔记 · ${stats.mastered} 项掌握 · ${stats.wrongs} 道错题）`);
      } else {
        notesMod.openPrintableNotesWindow(markdown);
      }
    },
    [ensureFullStudyData, mockDataset, mockPractice, userState, flashToast],
  );

  const handleExportNotesMd = useCallback(() => {
    void buildNotesAndExport('download');
  }, [buildNotesAndExport]);

  const handlePrintNotes = useCallback(() => {
    void buildNotesAndExport('print');
  }, [buildNotesAndExport]);

  // Cross-view jumps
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

  const handleJumpToCard = useCallback((cardId: string) => {
    setFocusedTopicId(null);
    setSelectedChapter('all');
    setSelectedCardId(cardId);
    setActiveView('knowledge');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToProblem = useCallback((problemId: string) => {
    setSelectedChapter('all');
    setSelectedProblemId(problemId);
    setActiveView('problems');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToReaderQuery = useCallback((q: string) => {
    setReaderSeedQuery(q);
    setReaderSeedSubTab('search');
    setReaderSeedDoc('all');
    setActiveView('reader');
    setReaderFocusNonce((n) => n + 1);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToReaderDoc = useCallback((docFile: string, isPpt: boolean) => {
    setReaderSeedQuery('');
    setReaderSeedSubTab(isPpt ? 'ppt' : 'search');
    setReaderSeedDoc(docFile);
    setActiveView('reader');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToMaterials = useCallback(() => {
    setReaderSeedQuery('');
    setReaderSeedSubTab('materials');
    setActiveView('reader');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectMindMapNode = useCallback((hotspot: MindMapHotspot) => {
    setFocusedTopicId(hotspot.id);
    setMindMapReturnId(hotspot.mapId);
    setSelectedChapter(hotspot.chapterId === 'all' ? 'all' : hotspot.chapterId);
    setActiveView('knowledge');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleReturnToMindMap = useCallback((mapId: string) => {
    setMindMapReturnId(mapId);
    setMindMapReturnNonce((n) => n + 1);
    setActiveView('framework');
  }, []);

  const handleJumpToChapterCards = useCallback((chapterId: string) => {
    setFocusedTopicId(null);
    setSelectedChapter(chapterId);
    const first = STUDY_INDEX.cardIndex.find((c) => c.chapterId === chapterId);
    if (first) setSelectedCardId(first.id);
    setActiveView('knowledge');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToChapterProblems = useCallback((chapterId: string) => {
    setSelectedChapter(chapterId);
    const first = STUDY_INDEX.problemIndex.find((p) => p.chapterId === chapterId);
    if (first) setSelectedProblemId(first.id);
    setActiveView('problems');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToChapterQuiz = useCallback((chapterId: string) => {
    setExternalDrill(null);
    setMockSeedPaperId(undefined);
    setMockSeedQuestionIdx(undefined);
    setMockSeedTab(undefined);
    setMockSeedChapter(chapterId);
    setMockJumpNonce((n) => n + 1);
    setActiveView('mockbank');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToPaper = useCallback((paperId: number, questionIdx?: number) => {
    setExternalDrill(null);
    setMockSeedChapter(undefined);
    setMockSeedTab('paper');
    setMockSeedPaperId(paperId);
    setMockSeedQuestionIdx(questionIdx);
    setMockJumpNonce((n) => n + 1);
    setActiveView('mockbank');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToSrsReview = useCallback(() => {
    setExternalDrill(null);
    setMockSeedChapter(undefined);
    setMockSeedPaperId(undefined);
    setMockSeedQuestionIdx(undefined);
    setMockSeedTab('srs');
    setMockJumpNonce((n) => n + 1);
    setActiveView('mockbank');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToTeacherPicked = useCallback(() => {
    setExternalDrill(null);
    setMockSeedChapter(undefined);
    setMockSeedPaperId(undefined);
    setMockSeedQuestionIdx(undefined);
    setMockSeedTopicId(undefined);
    setMockSeedTab('teacher');
    setMockJumpNonce((n) => n + 1);
    setActiveView('mockbank');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleJumpToTopicPractice = useCallback((topicId?: string) => {
    setExternalDrill(null);
    setMockSeedChapter(undefined);
    setMockSeedPaperId(undefined);
    setMockSeedQuestionIdx(undefined);
    setMockSeedTopicId(topicId);
    setMockSeedTab('topics');
    setMockJumpNonce((n) => n + 1);
    setActiveView('mockbank');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenFormulasView = useCallback((sub: FormulasSubTab, topicId?: string) => {
    setFormulasSubTab(sub);
    if (topicId) setSelectedSpecialTopicId(topicId);
    setActiveView('formulas');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenCramView = useCallback((cat: 'all' | CramCategoryId = 'all') => {
    setCramCategory(cat);
    setActiveView('cram');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleToggleCramMemorized = useCallback((id: string) => {
    setCramState((prev) => ({
      ...prev,
      memorizedIds: { ...prev.memorizedIds, [id]: !prev.memorizedIds[id] },
    }));
  }, []);

  const handleToggleCramStarred = useCallback((id: string) => {
    setCramState((prev) => ({
      ...prev,
      starredIds: { ...prev.starredIds, [id]: !prev.starredIds[id] },
    }));
  }, []);

  const handleResetCramProgress = useCallback(() => {
    setCramState((prev) => ({ ...prev, memorizedIds: {} }));
  }, []);

  const handleLaunchTopicDrill = useCallback(
    async (spec: TopicDrillSpec) => {
      // Single-topic drills open directly inside 在线刷题 → 分类专题刷题 with that topic active!
      if (spec.mode === 'topic') {
        handleJumpToTopicPractice(spec.topicId);
        return;
      }

      let ds = mockDataset;
      if (!ds) {
        try {
          ds = await fetchJsonCached<MockExamDataset>(
            'mock-exams',
            `${import.meta.env.BASE_URL}mock-exams.json`,
          );
          setMockDataset(ds);
        } catch {
          flashToast('题库加载失败，请稍后重试');
          return;
        }
      }

      const pickShuffled = <T,>(arr: T[], limit: number): T[] => {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy.slice(0, limit);
      };

      let picked: MockQuestion[] = [];
      let title = '';

      if (spec.mode === 'tree_graph_65') {
        // 66.7% Tree + Graph (13 Ch6 + 7 Ch7 = 20 qs) + 33.3% Linear/String/Matrix/Sort (10 qs)
        const ch6Pool = ds.questions.filter((q) => q.chapterId === 'ch6');
        const ch7Pool = ds.questions.filter((q) => q.chapterId === 'ch7');
        const otherPool = ds.questions.filter(
          (q) => q.chapterId !== 'ch6' && q.chapterId !== 'ch7',
        );
        const pickBalanced = (pool: MockQuestion[], count: number) => {
          const obj = pool.filter((q) => Boolean(q.answerKeys?.length));
          const subj = pool.filter((q) => !q.answerKeys?.length);
          const objCount = Math.min(obj.length, Math.round(count * 0.75));
          const subjCount = Math.min(subj.length, count - objCount);
          const selected = [...pickShuffled(obj, objCount), ...pickShuffled(subj, subjCount)];
          if (selected.length < count) {
            const used = new Set(selected.map((q) => q.id));
            const extra = pickShuffled(
              pool.filter((q) => !used.has(q.id)),
              count - selected.length,
            );
            selected.push(...extra);
          }
          return selected;
        };
        const tg20 = [...pickBalanced(ch6Pool, 13), ...pickBalanced(ch7Pool, 7)];
        const rest10 = pickBalanced(otherPool, 10);
        picked = pickShuffled([...tg20, ...rest10], 30);
        title = `树与图 65% 重心综合专练（树图 ${tg20.length} 题 + 基础 ${rest10.length} 题）`;
      } else {
        const ch6Pool = ds.questions.filter((q) => q.chapterId === 'ch6');
        const ch7Pool = ds.questions.filter((q) => q.chapterId === 'ch7');
        picked = pickShuffled([...pickShuffled(ch6Pool, 18), ...pickShuffled(ch7Pool, 12)], 30);
        title = `树与图 100% 专项猛攻（${picked.length} 题）`;
      }

      if (picked.length === 0) {
        flashToast('未匹配到该专题配套题，请切换其他专题');
        return;
      }

      setMockSeedChapter(undefined);
      setMockSeedPaperId(undefined);
      setMockSeedQuestionIdx(undefined);
      setMockSeedTab(undefined);
      setMockJumpNonce(0);
      setExternalDrill({
        nonce: Date.now(),
        title,
        questionIds: picked.map((q) => q.id),
      });
      setActiveView('mockbank');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [mockDataset, flashToast, handleJumpToTopicPractice],
  );

  const solvedCount = useMemo(
    () => Object.values(userState.solvedProblems).filter(Boolean).length,
    [userState.solvedProblems],
  );

  const dueSrsCount = useMemo(() => {
    const now = Date.now();
    return Object.values(srsState).filter((item) => isSrsDue(item, now)).length;
  }, [srsState]);

  const latestRoundAcc =
    mockPractice.paperSubmissions.length > 0
      ? `${mockPractice.paperSubmissions[0].accuracyPct}%`
      : '待刷';

  const planMetrics = useMemo(() => {
    let weakCount = 0;
    let weakestId = STUDY_INDEX.chapters[0]?.id ?? 'ch1';
    let weakestLabel = '第1章 绪论';
    let minScore = 999;

    for (const ch of STUDY_INDEX.chapters) {
      const chCards = STUDY_INDEX.cardIndex.filter((c) => c.chapterId === ch.id);
      let aTot = 0;
      let aDone = 0;
      for (const c of chCards) {
        aTot += c.anchorCount;
        for (let i = 0; i < c.anchorCount; i += 1) {
          if (userState.checkedIds[`${c.id}-a-${i}`]) aDone += 1;
        }
      }
      const chProbs = STUDY_INDEX.problemIndex.filter((p) => p.chapterId === ch.id);
      const pDone = chProbs.filter((p) => Boolean(userState.solvedProblems[p.id])).length;
      const pct =
        chProbs.length > 0
          ? Math.round(((aTot > 0 ? (aDone / aTot) * 100 : 0) + (pDone / chProbs.length) * 100) / 2)
          : aTot > 0
            ? Math.round((aDone / aTot) * 100)
            : 0;
      if (pct < 80) weakCount += 1;
      if (pct < minScore) {
        minScore = pct;
        weakestId = ch.id;
        weakestLabel = ch.num === 8 ? `第8–9章 ${ch.title}` : `第${ch.num}章 ${ch.title}`;
      }
    }

    const donePapers = new Set(
      mockPractice.paperSubmissions.filter((s) => s.paperId > 0 && s.paperId <= 22).map((s) => s.paperId),
    ).size;
    const remainingSets = Math.max(0, 22 - donePapers);

    return { weakCount, weakestId, weakestLabel, remainingSets };
  }, [userState.checkedIds, userState.solvedProblems, mockPractice.paperSubmissions]);

  const isMac =
    typeof navigator !== 'undefined' &&
    /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

  return (
    <div className={mobileQuizFocus ? 'app-shell app-shell--quiz-focus' : 'app-shell'}>
      <ToastNotice message={globalToast} />

      <a className="skip-link" href="#main-workspace">
        跳至数据结构复习工作区
      </a>

      <WeChatNoticeBanner
        visible={inWeChat && !wechatDismissed}
        onDismiss={() => setWechatDismissed(true)}
        onExportBackup={handleExportUnifiedBackup}
      />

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
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="7" height="7" fill="currentColor" />
                <rect x="14" y="3" width="7" height="7" stroke="currentColor" strokeWidth="2" />
                <rect x="3" y="14" width="7" height="7" stroke="currentColor" strokeWidth="2" />
                <path
                  d="M10 6.5h4M6.5 10v4M17.5 10v7.5H10"
                  stroke="currentColor"
                  strokeWidth="2"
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
                  onClick={() => {
                    if (item.id === 'reader') setReaderSeedSubTab(undefined);
                    setActiveView(item.id);
                  }}
                >
                  <Icon size={16} aria-hidden="true" />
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
              onClick={() => setPaletteOpen(true)}
              aria-label="打开全局快搜与直达（快捷键 Ctrl+K）"
              title="打开全局快搜与直达（Ctrl/⌘ K）"
            >
              <Search size={15} aria-hidden="true" />
              <span className="topbar-search-btn__label">搜索</span>
              <kbd className="kbd-hint">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
            </button>

            {dueSrsCount > 0 && (
              <button
                type="button"
                className="srs-due-pill num"
                onClick={handleJumpToSrsReview}
                title="点击前往今日待复习错题"
              >
                今日待复习 {dueSrsCount} 题
              </button>
            )}

            <ExamCountdownPopover
              solvedCount={solvedCount}
              totalProblems={STUDY_INDEX.problemIndex.length}
              latestRoundAcc={latestRoundAcc}
              examDate={examDate}
              onChangeExamDate={handleChangeExamDate}
              weakChaptersCount={planMetrics.weakCount}
              weakestChapterLabel={planMetrics.weakestLabel}
              remainingSetsCount={planMetrics.remainingSets}
              dueSrsCount={dueSrsCount}
              onJumpToWeakest={() => handleJumpToChapterCards(planMetrics.weakestId)}
              onJumpToProblems={() => setActiveView('problems')}
              onExportNotesMd={handleExportNotesMd}
              onPrintNotes={handlePrintNotes}
              onExportBackup={handleExportUnifiedBackup}
            />

            <button
              type="button"
              className="icon-btn topbar-help-btn"
              onClick={() => setShortcutsOpen(true)}
              aria-label="键盘快捷键速查（按 ?）"
              title="键盘快捷键速查（?）"
            >
              <Keyboard size={16} aria-hidden="true" />
            </button>

            {(() => {
              const nextTheme =
                THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length];
              const sch = themeState.scheduled;
              const modeHint = themeState.isManual
                ? `手动覆盖中（当前北京时间 ${sch.timeLabel} · ${sch.slotLabel}）`
                : `按北京时间 ${sch.timeLabel} 自动生效（${sch.slotLabel}）`;
              const pairHint = `今日白天随机：上午${THEME_META[sch.amTheme].short} / 下午${THEME_META[sch.pmTheme].short} · 午休海岸夜 · 夜晚直角黑夜`;
              const fullTitle = `当前：${THEME_META[theme].label} · ${modeHint} · ${pairHint} · 点击切换至「${THEME_META[nextTheme].short}」`;
              return (
                <button
                  type="button"
                  className="theme-cycle-btn"
                  onClick={handleToggleTheme}
                  aria-label={fullTitle}
                  title={fullTitle}
                >
                  {theme === 'suncoast' ? (
                    <Waves size={16} aria-hidden="true" />
                  ) : theme === 'suncoast-dark' ? (
                    <CloudMoon size={16} aria-hidden="true" />
                  ) : theme === 'light' ? (
                    <Sun size={16} aria-hidden="true" />
                  ) : (
                    <Moon size={16} aria-hidden="true" />
                  )}
                  <span className="theme-cycle-btn__label">{THEME_META[theme].short}</span>
                </button>
              );
            })()}
          </div>
        </div>
      </header>

      <main id="main-workspace" className="workspace">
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
                {resumeState.knowledgeCardId && resumeState.knowledgeCardId !== selectedCardId && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => handleJumpToCard(resumeState.knowledgeCardId!)}
                  >
                    继续上次卡片
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={handleExportNotesMd}
                >
                  <FileText size={14} aria-hidden="true" />
                  <span>导出我的笔记</span>
                </button>
                <span className="badge badge--accent num">
                  {STUDY_INDEX.meta.verifiedQuotesCount} 处教材定位
                </span>
                <UsageTipPopover summary="左侧按章切换考点卡；上方为 PPT 提炼要点与避坑提醒，下方左栏为教材逐字原文（可复制段首或打开上下文），右栏可勾选掌握并自动保存个人笔记。" />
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
                {resumeState.problemId && resumeState.problemId !== selectedProblemId && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => handleJumpToProblem(resumeState.problemId!)}
                  >
                    继续上次真题
                  </button>
                )}
                <span className="badge badge--accent num">
                  已掌握 {solvedCount} / {STUDY_INDEX.problemIndex.length}
                </span>
                <UsageTipPopover summary="暖白强边框卡片为试卷原题；下方提供 PPT/教材直达定位、审题触发信号、逐项排除、分步演练播放器及松绿标准答案卡。右上角可切换三种学习模式。" />
              </div>
            </header>
          )}

          {activeView === 'reader' && (
            <header className="page-header" aria-label="检索与资料中心页眉">
              <div className="page-header__main">
                <h1>检索与资料中心</h1>
                <p className="page-header__sub">
                  跨 9 册教材 Word、1,024 页原版与总复习 PPT 与 {notesCorpus?.length ?? 512} 页 PDF（含历年真题、2025 作业与 95 页随堂笔记）智能检索，并集中提供 {manifest?.totalFiles ?? 48} 份原始课程资料预览与下载。
                </p>
              </div>
              <div className="page-header__meta">
                <span className="badge badge--accent num">
                  {(
                    STUDY_INDEX.meta.wordParagraphsIndexed +
                    STUDY_INDEX.meta.pptSlidesIndexed +
                    (notesCorpus?.length ?? 512)
                  ).toLocaleString()}{' '}
                  检索单元 · {manifest?.totalFiles ?? 48} 份原件
                </span>
                <UsageTipPopover
                  summary="支持同义词与缩写（快排→快速排序、BST→二叉排序树、MST→最小生成树）、拼音首字母（hfm / gjlj）与拼写容错；点击「资料中心」标签可按分类筛选并预览下载全部 48 份原件。"
                  showRoleLegend={false}
                />
              </div>
            </header>
          )}

          <Suspense fallback={<SkeletonCards count={4} label="正在加载视图模块…" />}>
            {activeView === 'framework' && (
              <KnowledgeFramework
                chapters={STUDY_INDEX.chapters}
                cardIndex={STUDY_INDEX.cardIndex}
                problemIndex={STUDY_INDEX.problemIndex}
                userState={userState}
                mockPractice={mockPractice}
                resumeState={resumeState}
                dueSrsCount={dueSrsCount}
                manifest={manifest}
                initialMindMapId={mindMapReturnId}
                mindMapReturnNonce={mindMapReturnNonce}
                onClearResume={handleClearResume}
                onExportNotesMd={handleExportNotesMd}
                onSwitchView={setActiveView}
                onOpenFormulasView={handleOpenFormulasView}
                onOpenCramView={handleOpenCramView}
                cramMemorizedCount={Object.values(cramState.memorizedIds).filter(Boolean).length}
                cramTotalCount={109}
                onLaunchTreeGraph65={() => void handleLaunchTopicDrill({ mode: 'tree_graph_65' })}
                onJumpToCard={handleJumpToCard}
                onJumpToProblem={handleJumpToProblem}
                onJumpToChapterCards={handleJumpToChapterCards}
                onJumpToChapterProblems={handleJumpToChapterProblems}
                onJumpToChapterQuiz={handleJumpToChapterQuiz}
                onJumpToPaper={handleJumpToPaper}
                onJumpToSrsReview={handleJumpToSrsReview}
                onJumpToReaderDoc={handleJumpToReaderDoc}
                onJumpToMaterials={handleJumpToMaterials}
                onJumpToTeacherPicked={handleJumpToTeacherPicked}
                onJumpToTopicPractice={handleJumpToTopicPractice}
                onSelectMindMapNode={handleSelectMindMapNode}
                onOpenPptRef={handleOpenPptRef}
                onOpenPdf={handleOpenPdf}
              />
            )}

            {activeView === 'knowledge' &&
              (fullStudyData ? (
                <KnowledgeStudio
                  chapters={fullStudyData.chapters}
                  cards={fullStudyData.knowledgeCards}
                  problems={fullStudyData.problems}
                  selectedChapter={selectedChapter}
                  selectedCardId={selectedCardId}
                  focusedTopic={focusedTopicId ? (MIND_MAP_HOTSPOT_BY_ID[focusedTopicId] ?? null) : null}
                  userState={userState}
                  onSelectChapter={setSelectedChapter}
                  onSelectCard={setSelectedCardId}
                  onClearFocusedTopic={() => setFocusedTopicId(null)}
                  onReturnToMindMap={handleReturnToMindMap}
                  onToggleChecked={handleToggleChecked}
                  onUpdateCustomNote={handleUpdateCustomNote}
                  onOpenContext={handleOpenContext}
                  onOpenPptRef={handleOpenPptRef}
                  onJumpToProblem={handleJumpToProblem}
                />
              ) : (
                <SkeletonCards count={4} label="正在载入 24 张考纲精读卡片…" />
              ))}

            {activeView === 'formulas' && (
              <FormulasTopicsHub
                cards={fullStudyData?.knowledgeCards ?? []}
                problemIndex={STUDY_INDEX.problemIndex}
                userState={userState}
                mockDataset={mockDataset}
                activeSubTab={formulasSubTab}
                selectedTopicId={selectedSpecialTopicId}
                onChangeSubTab={setFormulasSubTab}
                onSelectTopic={setSelectedSpecialTopicId}
                onToggleChecked={handleToggleChecked}
                onUpdateCustomNote={handleUpdateCustomNote}
                onOpenContext={handleOpenContext}
                onOpenPptRef={handleOpenPptRef}
                onJumpToProblem={handleJumpToProblem}
                onLaunchDrill={(spec) => void handleLaunchTopicDrill(spec)}
              />
            )}

            {activeView === 'cram' && (
              <ExamCramVault
                initialCategory={cramCategory}
                cramState={cramState}
                onToggleMemorized={handleToggleCramMemorized}
                onToggleStarred={handleToggleCramStarred}
                onResetCramProgress={handleResetCramProgress}
                onOpenContext={handleOpenContext}
                onJumpToProblem={handleJumpToProblem}
                onJumpToTopic={(tid) => handleOpenFormulasView('topics', tid)}
              />
            )}

            {activeView === 'problems' &&
              (fullStudyData ? (
                <ProblemWalkthrough
                  chapters={fullStudyData.chapters}
                  cards={fullStudyData.knowledgeCards}
                  problems={fullStudyData.problems}
                  selectedChapter={selectedChapter}
                  selectedProblemId={selectedProblemId}
                  studyMode={studyMode}
                  userState={userState}
                  onSelectChapter={setSelectedChapter}
                  onSelectProblem={setSelectedProblemId}
                  onChangeStudyMode={setStudyMode}
                  onToggleChecked={handleToggleChecked}
                  onUpdateCustomNote={handleUpdateCustomNote}
                  onToggleSolved={handleToggleSolved}
                  onPracticeMcqPick={handlePracticeMcqPick}
                  onPracticeDraftChange={handlePracticeDraftChange}
                  onPracticeRate={handlePracticeRate}
                  onPracticeReset={handlePracticeReset}
                  onOpenContext={handleOpenContext}
                  onOpenPptRef={handleOpenPptRef}
                />
              ) : (
                <SkeletonCards count={4} label="正在载入 26 道广工 A 卷真题精讲…" />
              ))}

            {activeView === 'mockbank' && (
              <MockExamBank
                dataset={mockDataset}
                loading={mockLoading}
                error={mockError}
                onRetryLoad={fetchMockExams}
                chapters={STUDY_INDEX.chapters}
                cards={fullStudyData?.knowledgeCards ?? []}
                userState={userState}
                initialChapterFilter={mockSeedChapter}
                initialPaperId={mockSeedPaperId}
                initialQuestionIdx={mockSeedQuestionIdx}
                initialTab={mockSeedTab}
                initialTopicId={mockSeedTopicId}
                initialJumpNonce={mockJumpNonce}
                externalDrill={externalDrill}
                practiceState={mockPractice}
                srsState={srsState}
                resumeState={resumeState}
                onTrackQuizProgress={handleTrackQuizProgress}
                onQuizFocusChange={setMobileQuizFocus}
                onToggleChecked={handleToggleChecked}
                onUpdateCustomNote={handleUpdateCustomNote}
                onToggleDone={handleToggleMockDone}
                onToggleBookmark={handleToggleMockBookmark}
                onRecordOptionSelect={handleRecordOptionSelect}
                onSubmitMultiOption={handleSubmitMultiOption}
                onRecordSubjective={handleRecordSubjective}
                onMarkSubjectiveDone={handleMarkSubjectiveDone}
                onResetQuestionRound={handleResetQuestionRound}
                onSubmitExamRound={handleSubmitExamRound}
                onStartNewRound={handleStartNewRound}
                onUpdateSelfNote={handleUpdateMockSelfNote}
                onExportUnifiedBackup={handleExportUnifiedBackup}
                onImportUnifiedBackup={handleImportUnifiedBackup}
                onOpenContext={handleOpenContext}
                onOpenPptRef={handleOpenPptRef}
                onOpenPdf={handleOpenPdf}
                onJumpToDeepProblem={handleJumpToProblem}
                onOpenFullTopicGuide={(tid) => handleOpenFormulasView('topics', tid)}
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
                manifest={manifest}
                manifestLoading={manifestLoading}
                manifestError={manifestError}
                inWeChat={inWeChat}
                cards={fullStudyData?.knowledgeCards ?? []}
                problems={fullStudyData?.problems ?? []}
                userState={userState}
                initialQuery={readerSeedQuery}
                initialSubTab={readerSeedSubTab}
                initialDocFilter={readerSeedDoc}
                focusSearchNonce={readerFocusNonce}
                onRetryLoad={fetchCorpus}
                onRetryPptLoad={fetchPptCorpus}
                onRetryNotesLoad={fetchNotesCorpus}
                onRetryManifest={fetchManifest}
                onToggleChecked={handleToggleChecked}
                onOpenContext={handleOpenContext}
                onOpenPptRef={handleOpenPptRef}
                onOpenPdf={handleOpenPdf}
                onJumpToPaper={handleJumpToPaper}
                onExportNotesMd={handleExportNotesMd}
                onPrintNotes={handlePrintNotes}
              />
            )}
          </Suspense>
        </div>
      </main>

      {/* Mobile bottom tab bar (< 768px; automatically hidden during phone quiz focus mode) */}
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
              onClick={() => {
                if (item.id === 'reader') setReaderSeedSubTab(undefined);
                setActiveView(item.id);
              }}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {drawerTarget && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}

      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPaletteModal
            open={paletteOpen}
            cards={STUDY_INDEX.cardIndex}
            problems={STUDY_INDEX.problemIndex}
            papers={mockDataset?.papers}
            onClose={() => setPaletteOpen(false)}
            onSelectCard={handleJumpToCard}
            onSelectProblem={handleJumpToProblem}
            onSelectPaper={(pid) => handleJumpToPaper(pid)}
            onSelectCram={(cat) => handleOpenCramView(cat)}
            onSearchReader={handleJumpToReaderQuery}
          />
        </Suspense>
      )}

      {swWaitingWorker && (
        <div className="sw-update-toast no-print" role="status" aria-live="polite">
          <span>发现新版本内容已就绪</span>
          <button
            type="button"
            className="btn btn--primary btn--xs"
            onClick={() => swWaitingWorker.postMessage({ type: 'SKIP_WAITING' })}
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>点击刷新</span>
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--xs"
            aria-label="稍后刷新"
            onClick={() => setSwWaitingWorker(null)}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {shortcutsOpen && (
        <Suspense fallback={null}>
          <ShortcutsHelpModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
