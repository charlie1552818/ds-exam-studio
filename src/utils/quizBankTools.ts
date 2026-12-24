import type {
  Chapter,
  ContextDrawerTarget,
  MockPaper,
  MockPracticeState,
  MockQuestion,
} from '../types';
import {
  findAllRelatedDsQuestions,
  type DsClassificationProfile,
} from './dsReinforcementEngine';

export type Exam100Preset = 'hw2025_exam' | 'tree_graph_65' | 'balanced' | 'weak_unseen';

export interface Exam100Section {
  key: 'sec1' | 'sec2';
  title: string;
  scoreEach: number;
  count: number;
  startIdx: number;
  endIdx: number;
}

export interface StandardExam100Deck {
  id: number;
  preset: Exam100Preset;
  presetLabel: string;
  title: string;
  totalScore: number;
  sections: Exam100Section[];
  questionIds: string[];
}

export interface ReinforceEntry {
  uid: string;
  role: 'retry' | 'related';
  originId: string;
  originDedupeKey: string;
  repeatIndex?: number;
  repeatTotal?: number;
  tag: string;
  reasons: string[];
  triggerCategories?: string[];
  question: MockQuestion;
}

export interface ReinforceAttemptState {
  selected: string[];
  submitted: boolean;
  rating?: 'mastered' | 'fuzzy' | 'missed';
  note?: string;
  showAns?: boolean;
}

export interface StoredReinforceEntry {
  uid: string;
  role: 'retry' | 'related';
  originId: string;
  originDedupeKey: string;
  repeatIndex?: number;
  repeatTotal?: number;
  tag: string;
  reasons: string[];
  triggerCategories?: string[];
  questionId: string;
}

export interface StoredDeckReinforcement {
  cleared?: boolean;
  seq: number;
  entries: StoredReinforceEntry[];
  attempts: Record<string, ReinforceAttemptState>;
  categories?: string[];
}

export type StoredReinforcementMap = Record<string, StoredDeckReinforcement>;

export const REINF_STORAGE_KEY = 'ds-exam-studio-reinf-v2';

export const EXAM_100_PRESET_META: Array<{
  id: Exam100Preset;
  label: string;
  desc: string;
}> = [
  {
    id: 'hw2025_exam',
    label: '2025考风真题整卷（不考代码/排序/转置）',
    desc: '严控 20 选择 + 6 表格/几何解答题，排除写代码、排序与矩阵转置，连组多套自动错开考点',
  },
  {
    id: 'tree_graph_65',
    label: '树与图 65% 重心全真卷',
    desc: '按广工期末重心（第6–7章约占 67%）配齐 100 分，排除排序与矩阵转置',
  },
  {
    id: 'balanced',
    label: '全书 Ch1–Ch8 均衡模考',
    desc: '各章节均匀抽题，全面体检知识盲区',
  },
  {
    id: 'weak_unseen',
    label: '错题与未刷优先冲刺',
    desc: '优先抽取错题本与尚未刷过的新题',
  },
];

const SORT_OR_TRANSPOSE_RE =
  /快速排序|快排|归并排序|堆排序|希尔排序|基数排序|冒泡排序|直接插入排序|简单选择排序|折半插入|内部排序|外部排序|第9章|稀疏矩阵转置|快速转置|TransposeSMatrix|FastTranspose|cpot\[|\bnum\[/i;

const CODE_WRITING_ESSAY_RE =
  /编写.{0,12}(?:算法|程序|函数|代码)|设计.{0,16}(?:算法|程序|函数)|补全.{0,10}(?:程序|代码|空缺)|程序填空|代码填空|void\s+\w+\s*\(|int\s+\w+\s*\(|Status\s+\w+\s*\(|填写.{0,8}语句|阅读.{0,6}程序/i;

const STAGGER_HISTORY_KEY = 'ds-exam-studio-stagger-seen-v1';

function loadStaggerSeenIds(): Set<string> {
  try {
    const raw = window.sessionStorage.getItem(STAGGER_HISTORY_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveStaggerSeenIds(ids: Set<string>): void {
  try {
    const arr = Array.from(ids).slice(-450);
    window.sessionStorage.setItem(STAGGER_HISTORY_KEY, JSON.stringify(arr));
  } catch {
    // ignore storage errors
  }
}

export function isExcludedSortOrTranspose(q: MockQuestion): boolean {
  const cleanHay = `${q.stemMarkdown} ${q.options.map((o) => o.text).join(' ')} ${q.sourceLabel ?? ''}`
    .replace(/拓扑排序/g, '')
    .replace(/二叉排序树/g, '');
  if (SORT_OR_TRANSPOSE_RE.test(cleanHay)) return true;
  if (/排序/.test(cleanHay)) return true;
  return false;
}

export function isCodeWritingEssay(q: MockQuestion): boolean {
  if (q.type !== '解答题') return false;
  return CODE_WRITING_ESSAY_RE.test(q.stemMarkdown);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isTreeOrGraph(q: MockQuestion): boolean {
  return q.chapterId === 'ch6' || q.chapterId === 'ch7';
}

function isWrongNow(q: MockQuestion, st: MockPracticeState): boolean {
  if (st.selfRatings[q.dedupeKey] === 'missed') return true;
  if (q.answerKeys?.length && st.submittedKeys[q.dedupeKey]) {
    const sel = st.selectedOptions[q.dedupeKey] ?? [];
    if (sel.length > 0 && [...sel].sort().join('') !== [...q.answerKeys].sort().join('')) {
      return true;
    }
  }
  const latest = st.attemptHistory[q.dedupeKey]?.[0];
  return Boolean(latest && (latest.isCorrect === false || latest.selfRating === 'missed'));
}

function isUnseen(q: MockQuestion, st: MockPracticeState): boolean {
  return (
    !st.doneKeys[q.dedupeKey] &&
    !st.submittedKeys[q.dedupeKey] &&
    (st.attemptHistory[q.dedupeKey]?.length ?? 0) === 0
  );
}

function pickByPreset(
  pool: MockQuestion[],
  count: number,
  preset: Exam100Preset,
  st: MockPracticeState,
  usedIds: Set<string>,
): MockQuestion[] {
  const avail = pool.filter((q) => !usedIds.has(q.id));
  if (avail.length <= count) {
    const out = shuffle(avail);
    out.forEach((q) => usedIds.add(q.id));
    return out;
  }

  let picked: MockQuestion[] = [];
  if (preset === 'tree_graph_65') {
    const tgTarget = Math.round(count * 0.67);
    const tgPool = shuffle(avail.filter(isTreeOrGraph));
    const otherPool = shuffle(avail.filter((q) => !isTreeOrGraph(q)));
    picked = [...tgPool.slice(0, tgTarget), ...otherPool.slice(0, count - tgTarget)];
  } else if (preset === 'balanced') {
    const byCh = new Map<string, MockQuestion[]>();
    for (const q of shuffle(avail)) {
      const list = byCh.get(q.chapterId) ?? [];
      list.push(q);
      byCh.set(q.chapterId, list);
    }
    const chKeys = shuffle(Array.from(byCh.keys()));
    let round = 0;
    while (picked.length < count && round < 20) {
      let added = false;
      for (const ch of chKeys) {
        const list = byCh.get(ch)!;
        if (round < list.length && picked.length < count) {
          picked.push(list[round]);
          added = true;
        }
      }
      if (!added) break;
      round += 1;
    }
  } else {
    const wrongPool = shuffle(avail.filter((q) => isWrongNow(q, st)));
    const unseenPool = shuffle(avail.filter((q) => !isWrongNow(q, st) && isUnseen(q, st)));
    const restPool = shuffle(avail.filter((q) => !isWrongNow(q, st) && !isUnseen(q, st)));
    picked = [...wrongPool, ...unseenPool, ...restPool].slice(0, count);
  }

  if (picked.length < count) {
    const chosenSet = new Set(picked.map((q) => q.id));
    const fill = shuffle(avail.filter((q) => !chosenSet.has(q.id))).slice(0, count - picked.length);
    picked.push(...fill);
  }

  picked.forEach((q) => usedIds.add(q.id));
  return picked;
}

/**
 * Generates a GDUT 100-point standard exam paper:
 * 一、选择题 (20 × 2 = 40分，四选一单选)
 * 二、解答题 (6 × 10 = 60分)
 *
 * In `hw2025_exam` mode:
 * - Strictly excludes ALL sorting questions, ALL sparse-matrix transpose questions,
 *   and ALL code-writing essays (keeping only table/geometry/derivation essays).
 * - Automatically staggers questions across consecutive generated sets via session history
 *   so doing multiple sets covers distinct chapters & topics with minimal overlap.
 */
export function buildStandardExam100(
  allQuestions: MockQuestion[],
  practiceState: MockPracticeState,
  preset: Exam100Preset,
  deckId: number,
): StandardExam100Deck {
  const used = new Set<string>();

  const filterOutSortTranspose = preset === 'hw2025_exam' || preset === 'tree_graph_65';
  const baseMcq = allQuestions.filter(
    (q) =>
      q.type === '选择题' &&
      q.options.length >= 4 &&
      q.answerKeys?.length === 1 &&
      (!filterOutSortTranspose || !isExcludedSortOrTranspose(q)),
  );
  const baseEssay = allQuestions.filter(
    (q) =>
      q.type === '解答题' &&
      (!filterOutSortTranspose || !isExcludedSortOrTranspose(q)) &&
      (preset !== 'hw2025_exam' || !isCodeWritingEssay(q)),
  );

  let sec1Qs: MockQuestion[];
  let sec2Qs: MockQuestion[];

  if (preset === 'hw2025_exam') {
    const seenIds = loadStaggerSeenIds();
    const pickStaggered = (pool: MockQuestion[], count: number, essayMode: boolean): MockQuestion[] => {
      const fresh = pool.filter((q) => !seenIds.has(q.id));
      const primary = fresh.length >= count ? fresh : pool;

      // Distribute across distinct chapter buckets (tree/graph ~60%, rest staggered across Ch1-5 & Ch8)
      const byCh = new Map<string, MockQuestion[]>();
      for (const q of shuffle(primary)) {
        const list = byCh.get(q.chapterId) ?? [];
        list.push(q);
        byCh.set(q.chapterId, list);
      }
      const order = essayMode
        ? shuffle(['ch7', 'ch6', 'ch7', 'ch6', 'ch5', 'ch3', 'ch8', 'ch4', 'ch2', 'ch1'])
        : ['ch6', 'ch7', 'ch6', 'ch7', 'ch3', 'ch2', 'ch5', 'ch1', 'ch8', 'ch4'];

      const picked: MockQuestion[] = [];
      const pickedDedupe = new Set<string>();
      const tryTakeFrom = (ch: string) => {
        const list = byCh.get(ch);
        if (!list) return false;
        while (list.length > 0) {
          const cand = list.shift()!;
          if (!used.has(cand.id) && !pickedDedupe.has(cand.dedupeKey)) {
            picked.push(cand);
            used.add(cand.id);
            pickedDedupe.add(cand.dedupeKey);
            return true;
          }
        }
        return false;
      };

      // Round-robin staggered pick across chapter buckets
      let guard = 0;
      while (picked.length < count && guard < 30) {
        let progressed = false;
        for (const ch of order) {
          if (picked.length >= count) break;
          if (tryTakeFrom(ch)) progressed = true;
        }
        if (!progressed) break;
        guard += 1;
      }

      if (picked.length < count) {
        for (const cand of shuffle(pool)) {
          if (picked.length >= count) break;
          if (!used.has(cand.id) && !pickedDedupe.has(cand.dedupeKey)) {
            picked.push(cand);
            used.add(cand.id);
            pickedDedupe.add(cand.dedupeKey);
          }
        }
      }
      return picked;
    };

    sec1Qs = pickStaggered(baseMcq, 20, false);
    sec2Qs = pickStaggered(baseEssay, 6, true);
    const nextSeen = new Set(seenIds);
    [...sec1Qs, ...sec2Qs].forEach((q) => nextSeen.add(q.id));
    if (nextSeen.size > baseMcq.length * 0.75) {
      // Auto-reset stagger cycle after covering most of the bank
      nextSeen.clear();
      [...sec1Qs, ...sec2Qs].forEach((q) => nextSeen.add(q.id));
    }
    saveStaggerSeenIds(nextSeen);
  } else {
    sec1Qs = pickByPreset(baseMcq, 20, preset, practiceState, used);
    sec2Qs = pickByPreset(baseEssay, 6, preset, practiceState, used);
  }

  const combined = [...sec1Qs, ...sec2Qs];
  const tgCount = combined.filter(isTreeOrGraph).length;
  const presetMeta = EXAM_100_PRESET_META.find((p) => p.id === preset) ?? EXAM_100_PRESET_META[0];

  const sections: Exam100Section[] = [
    {
      key: 'sec1',
      title: '一、选择题（20×2分）',
      scoreEach: 2,
      count: sec1Qs.length,
      startIdx: 0,
      endIdx: sec1Qs.length - 1,
    },
    {
      key: 'sec2',
      title: preset === 'hw2025_exam' ? '二、解答题（6×10分 · 表格/几何法 · 不考写代码）' : '二、解答题（6×10分）',
      scoreEach: 10,
      count: sec2Qs.length,
      startIdx: sec1Qs.length,
      endIdx: combined.length - 1,
    },
  ];

  const totalScore = sec1Qs.length * 2 + sec2Qs.length * 10;

  return {
    id: deckId,
    preset,
    presetLabel: presetMeta.label,
    title: `考场 100 分全真卷 · ${presetMeta.label}（树图 ${tgCount}/${combined.length} 题）`,
    totalScore,
    sections,
    questionIds: combined.map((q) => q.id),
  };
}

export function loadStoredReinforcementMap(): StoredReinforcementMap {
  try {
    const raw = window.localStorage.getItem(REINF_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as StoredReinforcementMap;
  } catch {
    return {};
  }
}

export function saveStoredReinforcementMap(map: StoredReinforcementMap): void {
  try {
    window.localStorage.setItem(REINF_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function serializeReinforceEntries(entries: ReinforceEntry[]): StoredReinforceEntry[] {
  return entries.map((e) => ({
    uid: e.uid,
    role: e.role,
    originId: e.originId,
    originDedupeKey: e.originDedupeKey,
    repeatIndex: e.repeatIndex,
    repeatTotal: e.repeatTotal,
    tag: e.tag,
    reasons: e.reasons,
    triggerCategories: e.triggerCategories,
    questionId: e.question.id,
  }));
}

export function hydrateReinforceEntries(
  stored: StoredReinforceEntry[],
  qById: Map<string, MockQuestion>,
): ReinforceEntry[] {
  const out: ReinforceEntry[] = [];
  for (const item of stored) {
    const q = qById.get(item.questionId);
    if (!q) continue;
    out.push({
      uid: item.uid,
      role: item.role,
      originId: item.originId,
      originDedupeKey: item.originDedupeKey || q.dedupeKey,
      repeatIndex: item.repeatIndex,
      repeatTotal: item.repeatTotal,
      tag: item.tag,
      reasons: Array.isArray(item.reasons) ? item.reasons : [],
      triggerCategories: Array.isArray(item.triggerCategories) ? item.triggerCategories : undefined,
      question: q,
    });
  }
  return out;
}

/**
 * Interleaves pending reinforcement entries so copies of the same base question
 * are spread evenly across all related same-knowledge-point questions and never
 * appear consecutively back-to-back whenever other distinct questions remain.
 */
function interleavePendingReinforce(
  pending: ReinforceEntry[],
  prevTailKey?: string,
  prevTailRunLen = 0,
): ReinforceEntry[] {
  if (pending.length <= 1) return pending;

  interface Bucket {
    baseKey: string;
    isRetry: boolean;
    items: ReinforceEntry[];
    lastPlacedAt: number;
    priority: number;
  }

  const map = new Map<string, Bucket>();
  pending.forEach((entry, idx) => {
    const baseKey = entry.question.dedupeKey;
    let b = map.get(baseKey);
    if (!b) {
      b = {
        baseKey,
        isRetry: entry.role === 'retry',
        items: [],
        lastPlacedAt: -1000,
        priority: idx,
      };
      map.set(baseKey, b);
    }
    b.items.push(entry);
    if (entry.role === 'retry') b.isRetry = true;
  });

  for (const b of map.values()) {
    if (b.items.length > 1) {
      b.items.sort((a, c) => (a.repeatIndex ?? 99) - (c.repeatIndex ?? 99));
    }
  }

  const buckets = Array.from(map.values());
  const total = pending.length;
  const out: ReinforceEntry[] = [];
  let lastKey = prevTailKey ?? '';
  let runLen = prevTailRunLen;

  for (let step = 0; step < total; step += 1) {
    const remaining = total - step;
    const nonEmpty = buckets.filter((b) => b.items.length > 0);
    if (nonEmpty.length === 0) break;

    const diffFromLast = nonEmpty.filter((b) => b.baseKey !== lastKey);
    const safeFromTriple = nonEmpty.filter((b) => !(b.baseKey === lastKey && runLen >= 2));
    const pool = diffFromLast.length > 0 ? diffFromLast : safeFromTriple.length > 0 ? safeFromTriple : nonEmpty;

    const dueRetries = pool.filter((b) => {
      if (!b.isRetry) return false;
      const k = b.items.length;
      if (k >= Math.ceil(remaining / 2)) return true;
      const idealGap = Math.max(2, Math.floor(remaining / (k + 1)));
      if (b.lastPlacedAt < 0) {
        const hasRelated = pool.some((x) => !x.isRetry);
        return !hasRelated || step >= Math.min(2, idealGap);
      }
      return step - b.lastPlacedAt >= idealGap;
    });

    let chosen: Bucket;
    if (dueRetries.length > 0) {
      dueRetries.sort((a, b) => b.items.length - a.items.length || a.lastPlacedAt - b.lastPlacedAt);
      chosen = dueRetries[0];
    } else {
      const relPool = pool.filter((b) => !b.isRetry);
      if (relPool.length > 0) {
        relPool.sort((a, b) => a.priority - b.priority);
        chosen = relPool[0];
      } else {
        pool.sort((a, b) => b.items.length - a.items.length || a.lastPlacedAt - b.lastPlacedAt);
        chosen = pool[0];
      }
    }

    const next = chosen.items.shift()!;
    chosen.lastPlacedAt = step;
    out.push(next);
    if (chosen.baseKey === lastKey) {
      runLen += 1;
    } else {
      lastKey = chosen.baseKey;
      runLen = 1;
    }
  }

  return out;
}

/**
 * Appends 3 interleaved original-question retries + ALL matching same-knowledge-point
 * questions across the entire 1,084-question bank (uncapped for objective misses!)
 * while pinning already-viewed/answered reinforcement entries in place.
 */
export function appendReinforcementForMisses(opts: {
  missedList: MockQuestion[];
  allQuestions: MockQuestion[];
  baseDeckDedupeKeys: Set<string>;
  existingQueue: ReinforceEntry[];
  attemptMap: Record<string, ReinforceAttemptState>;
  seqStart: number;
  pinnedQueueIndex?: number;
  allowRetrigger?: boolean;
  profileCache?: Map<string, DsClassificationProfile>;
}): {
  nextQueue: ReinforceEntry[];
  nextSeq: number;
  addedRepeats: number;
  addedRelated: number;
  triggerCategories: string[];
} {
  const {
    missedList,
    allQuestions,
    baseDeckDedupeKeys,
    existingQueue,
    attemptMap,
    pinnedQueueIndex,
    allowRetrigger = false,
    profileCache,
  } = opts;

  let seq = opts.seqStart;
  if (missedList.length === 0) {
    return {
      nextQueue: existingQueue,
      nextSeq: seq,
      addedRepeats: 0,
      addedRelated: 0,
      triggerCategories: [],
    };
  }

  const frozenCount =
    pinnedQueueIndex !== undefined && pinnedQueueIndex >= 0
      ? Math.min(existingQueue.length, pinnedQueueIndex + 1)
      : 0;

  const frozenPrefix = existingQueue.slice(0, frozenCount);
  const lockedAfter: ReinforceEntry[] = [];
  const pending: ReinforceEntry[] = [];

  for (let i = frozenCount; i < existingQueue.length; i += 1) {
    const entry = existingQueue[i];
    const st = attemptMap[entry.uid];
    if (st?.submitted || st?.rating) {
      lockedAfter.push(entry);
    } else {
      pending.push(entry);
    }
  }
  const locked = [...frozenPrefix, ...lockedAfter];

  const usedRelatedDedupeKeys = new Set<string>(baseDeckDedupeKeys);
  for (const e of existingQueue) {
    usedRelatedDedupeKeys.add(e.question.dedupeKey);
  }

  const newItems: ReinforceEntry[] = [];
  let addedRepeats = 0;
  let addedRelated = 0;
  const catSet = new Set<string>();

  for (const wrongQ of missedList) {
    const alreadyTriggeredBase = existingQueue.some(
      (e) => e.originDedupeKey === wrongQ.dedupeKey && e.role === 'retry',
    );
    if (alreadyTriggeredBase && !allowRetrigger) {
      continue;
    }

    const { triggerProfile, matches } = findAllRelatedDsQuestions(
      wrongQ,
      allQuestions,
      usedRelatedDedupeKeys,
      profileCache,
    );
    for (const lbl of triggerProfile.categoryLabels) {
      catSet.add(lbl);
    }

    const repeatCount = allowRetrigger ? 2 : 3;
    const batch: ReinforceEntry[] = [];

    for (let repIdx = 1; repIdx <= repeatCount; repIdx += 1) {
      seq += 1;
      batch.push({
        uid: `rf-retry-${wrongQ.id}-r${repIdx}-${seq}`,
        role: 'retry',
        originId: wrongQ.id,
        originDedupeKey: wrongQ.dedupeKey,
        repeatIndex: repIdx,
        repeatTotal: repeatCount,
        tag: allowRetrigger
          ? `原题再刷 ${repIdx}/${repeatCount}`
          : `原题重刷 ${repIdx}/${repeatCount}`,
        reasons: [
          allowRetrigger
            ? `强化区再错原题重练（第 ${repIdx}/${repeatCount} 遍）`
            : `错题原题乱序重刷（第 ${repIdx}/${repeatCount} 遍）`,
        ],
        triggerCategories: triggerProfile.categoryLabels,
        question: wrongQ,
      });
      addedRepeats += 1;
    }

    for (const rel of matches) {
      seq += 1;
      usedRelatedDedupeKeys.add(rel.question.dedupeKey);
      batch.push({
        uid: `rf-rel-${wrongQ.id}-${rel.question.id}-${seq}`,
        role: 'related',
        originId: wrongQ.id,
        originDedupeKey: wrongQ.dedupeKey,
        tag: rel.reasons[0] ?? '同知识点强化',
        reasons: rel.reasons,
        triggerCategories: triggerProfile.categoryLabels,
        question: rel.question,
      });
      addedRelated += 1;
    }

    newItems.push(...batch);
  }

  if (newItems.length === 0) {
    return {
      nextQueue: existingQueue,
      nextSeq: seq,
      addedRepeats: 0,
      addedRelated: 0,
      triggerCategories: Array.from(catSet),
    };
  }

  let prevKey = '';
  let prevRun = 0;
  for (const it of locked) {
    if (it.question.dedupeKey === prevKey) prevRun += 1;
    else {
      prevKey = it.question.dedupeKey;
      prevRun = 1;
    }
  }

  const interleaved = interleavePendingReinforce([...pending, ...newItems], prevKey, prevRun);

  return {
    nextQueue: [...locked, ...interleaved],
    nextSeq: seq,
    addedRepeats,
    addedRelated,
    triggerCategories: Array.from(catSet),
  };
}

/** Triggers a UTF-8 Markdown file download */
export function downloadTextFile(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Builds a chapter-grouped Markdown wrong-question notebook */
export function buildWrongBookMarkdown(
  wrongQuestions: MockQuestion[],
  practiceState: MockPracticeState,
  chapters: Chapter[],
): string {
  const today = new Date().toISOString().slice(0, 10);
  const chTitleMap = new Map<string, string>();
  chapters.forEach((c) => {
    chTitleMap.set(c.id, c.num === 8 ? `第 8–9 章 ${c.title}` : `第 ${c.num} 章 ${c.title}`);
  });

  const grouped = new Map<string, MockQuestion[]>();
  for (const q of wrongQuestions) {
    const list = grouped.get(q.chapterId) ?? [];
    list.push(q);
    grouped.set(q.chapterId, list);
  }

  const lines: string[] = [
    `# 广工《算法与数据结构》错题本导出（${today}）`,
    '',
    `> 共计 **${wrongQuestions.length}** 道待消灭错题 · 来源：数据结构工作台`,
    '',
  ];

  for (const ch of chapters) {
    const qs = grouped.get(ch.id);
    if (!qs || qs.length === 0) continue;
    lines.push(`## ${chTitleMap.get(ch.id) ?? ch.id}（${qs.length} 题）`, '');
    qs.forEach((q, idx) => {
      const sel = practiceState.selectedOptions[q.dedupeKey];
      const draft = practiceState.selfNotes[q.dedupeKey]?.trim();
      lines.push(`### ${idx + 1}. [${q.id}] ${q.type}（${q.sourceLabel ?? `套卷 ${q.paperId}`}）`, '');
      lines.push(q.stemMarkdown.trim(), '');
      if (q.options.length > 0) {
        q.options.forEach((o) => {
          lines.push(`- **${o.key}.** ${o.text}`);
        });
        lines.push('');
      }
      if (sel && sel.length > 0) {
        lines.push(`- **我的错选（原卷口径）**：\`${sel.join('')}\``);
      }
      if (draft) {
        lines.push(`- **我的草稿/笔记**：${draft}`);
      }
      if (q.answerKeys?.length) {
        lines.push(`- **标准答案**：\`${q.answerKeys.join('')}\``);
      }
      lines.push('', '**【参考解析】**', '', q.answerMarkdown.trim(), '');
      if (q.anchors.length > 0) {
        const loc = q.anchors.map((a) => `${a.chapter} ${a.section}（${a.page}）`).join('；');
        lines.push(`> 教材依据：${loc}`, '');
      }
      lines.push('---', '');
    });
  }

  return lines.join('\n');
}

/** Exports the generated 100-point standard exam paper + answer appendix to Markdown */
export function buildStandardExam100Markdown(
  deck: StandardExam100Deck,
  questions: MockQuestion[],
): string {
  const today = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    `# 广工《算法与数据结构》考场 100 分全真模拟卷`,
    '',
    `- **组卷策略**：${deck.presetLabel}`,
    `- **生成日期**：${today}`,
    `- **题量与满分**：共 ${questions.length} 题，满分 ${deck.totalScore} 分（建议限时 120 分钟闭卷/开卷演练）`,
    '',
    '---',
    '',
  ];

  for (const sec of deck.sections) {
    lines.push(`## ${sec.title}`, '');
    const slice = questions.slice(sec.startIdx, sec.endIdx + 1);
    slice.forEach((q, idx) => {
      const globalNum = sec.startIdx + idx + 1;
      lines.push(`### 第 ${globalNum} 题（${sec.scoreEach} 分 · ${q.type} · 来源：${q.sourceLabel ?? q.id}）`, '');
      lines.push(q.stemMarkdown.trim(), '');
      if (q.options.length > 0) {
        q.options.forEach((o) => lines.push(`- **${o.key}.** ${o.text}`));
        lines.push('');
      }
    });
  }

  lines.push('---', '', '# 附：标准答案与详细解析', '');
  questions.forEach((q, idx) => {
    lines.push(
      `### 第 ${idx + 1} 题答案（${q.id}${q.answerKeys?.length ? ` · 标答：${q.answerKeys.join('')}` : ''}）`,
      '',
    );
    lines.push(q.answerMarkdown.trim(), '', '---', '');
  });

  return lines.join('\n');
}

/** Builds a clean structured AI tutor prompt for deep follow-up on any question */
export function buildAiTutorPrompt(
  q: MockQuestion,
  practiceState: MockPracticeState,
  shuffledNote?: string,
): string {
  const parts: string[] = [
    '我正在复习广工《算法与数据结构》期末考试，请你用老师手把手带做的口吻帮我彻底讲透下面这道题（包括审题触发信号、每一步推导、易错坑点以及如何关联课本原定义）：',
    '',
    `【题目信息】${q.id} · ${q.type}（${q.score}）· ${q.sourceLabel ?? `套卷 ${q.paperId}`}`,
    `【题干】\n${q.stemMarkdown.trim()}`,
  ];
  if (q.options.length > 0) {
    parts.push(
      '【选项（原卷顺序）】',
      ...q.options.map((o) => `${o.key}. ${o.text}`),
    );
  }
  const sel = practiceState.selectedOptions[q.dedupeKey];
  if (sel && sel.length > 0) {
    parts.push(`【我的作答】选了 ${sel.join('')}${shuffledNote ? `（${shuffledNote}）` : ''}`);
  }
  const draft = practiceState.selfNotes[q.dedupeKey]?.trim();
  if (draft) {
    parts.push(`【我的思路草稿】${draft}`);
  }
  if (q.answerKeys?.length) {
    parts.push(`【参考标答】${q.answerKeys.join('')}`);
  }
  if (q.anchors.length > 0) {
    parts.push(
      `【对应教材出处】${q.anchors.map((a) => `${a.chapter} ${a.section} ${a.page}`).join('；')}`,
    );
  }
  return parts.join('\n');
}

const PPT_2026_TOTAL_PAGES: Record<string, number> = {
  'materials/ppt-pdf/ch01.pdf': 125,
  'materials/ppt-pdf/ch02.pdf': 80,
  'materials/ppt-pdf/ch03.pdf': 102,
  'materials/ppt-pdf/ch04.pdf': 53,
  'materials/ppt-pdf/kmp.pdf': 26,
  'materials/ppt-pdf/ch05.pdf': 92,
  'materials/ppt-pdf/ch06.pdf': 218,
  'materials/ppt-pdf/ch07.pdf': 155,
  'materials/ppt-pdf/review.pdf': 126,
  'materials/ppt-pdf/review-2024.pdf': 47,
  'materials/exams/exam-2022-a-full.pdf': 7,
  'materials/exams/exam-2021-b-final.pdf': 6,
  'materials/exams/exam-2019-autumn.pdf': 1,
  'materials/homework/hw-2025-full.pdf': 28,
};

/** Resolves the original source PDF target for any of the 30 papers */
export function getPaperPdfTarget(
  paper: MockPaper | undefined,
  paperQuestions: MockQuestion[],
): Extract<ContextDrawerTarget, { kind: 'pdf' }> | null {
  if (!paper) return null;
  if (paper.id === 9) {
    return {
      kind: 'pdf',
      pdfUrl: 'materials/ppt-pdf/review.pdf',
      title: '总复习课件 · 第 7 章图专题（P92–P126）',
      subtitle: '数据结构复习.pptx',
      pageNum: 92,
      totalPages: 126,
    };
  }
  if (paper.id === 10) {
    return {
      kind: 'pdf',
      pdfUrl: 'materials/mooc-nwu/mooc-ch08.pdf',
      title: '西北大学 MOOC 讲义 · 第 8 章 查找',
      subtitle: 'mooc-ch08.pdf',
      pageNum: 1,
      totalPages: 36,
    };
  }
  const firstWithPdf = paperQuestions.find((q) => Boolean(q.sourcePdf));
  if (!firstWithPdf?.sourcePdf) return null;
  const pdfUrl = firstWithPdf.sourcePdf.pdfUrl;
  return {
    kind: 'pdf',
    pdfUrl,
    title: paper.title,
    subtitle: firstWithPdf.sourcePdf.docFile,
    pageNum: 1,
    totalPages: PPT_2026_TOTAL_PAGES[pdfUrl] ?? firstWithPdf.sourcePdf.totalPages,
  };
}
