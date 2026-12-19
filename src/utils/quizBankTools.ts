import type {
  Chapter,
  ContextDrawerTarget,
  MockPaper,
  MockPracticeState,
  MockQuestion,
} from '../types';

export type Exam100Preset = 'tree_graph_65' | 'balanced' | 'weak_unseen';

export interface Exam100Section {
  key: 'sec1' | 'sec2' | 'sec3';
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
  questionId: string;
}

export interface StoredDeckReinforcement {
  cleared?: boolean;
  seq: number;
  entries: StoredReinforceEntry[];
  attempts: Record<string, ReinforceAttemptState>;
}

export type StoredReinforcementMap = Record<string, StoredDeckReinforcement>;

export const REINF_STORAGE_KEY = 'ds-exam-studio-reinf-v1';

export const EXAM_100_PRESET_META: Array<{
  id: Exam100Preset;
  label: string;
  desc: string;
}> = [
  {
    id: 'tree_graph_65',
    label: '树与图 65% 重心全真卷',
    desc: '按广工期末重心（第6–7章约占 67%）配齐 100 分',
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
 * 一、单项选择题 (10 × 2 = 20分)
 * 二、判断与填空题 (15 × 2 = 30分, ~7 判断 + 8 填空)
 * 三、综合应用与算法大题 (5 × 10 = 50分)
 */
export function buildStandardExam100(
  allQuestions: MockQuestion[],
  practiceState: MockPracticeState,
  preset: Exam100Preset,
  deckId: number,
): StandardExam100Deck {
  const used = new Set<string>();

  const mcqPool = allQuestions.filter((q) => q.type === '单选题' && Boolean(q.answerKeys?.length));
  const tfPool = allQuestions.filter((q) => q.type === '判断题');
  const fillPool = allQuestions.filter((q) => q.type === '填空题');
  const compPool = allQuestions.filter((q) => q.type === '问答题');

  const sec1Qs = pickByPreset(mcqPool, 10, preset, practiceState, used);
  const sec2Tf = pickByPreset(tfPool, 7, preset, practiceState, used);
  const sec2Fill = pickByPreset(fillPool, 8, preset, practiceState, used);
  const sec2Qs = [...sec2Tf, ...sec2Fill];
  const sec3Qs = pickByPreset(compPool, 5, preset, practiceState, used);

  const combined = [...sec1Qs, ...sec2Qs, ...sec3Qs];
  const tgCount = combined.filter(isTreeOrGraph).length;
  const presetMeta = EXAM_100_PRESET_META.find((p) => p.id === preset) ?? EXAM_100_PRESET_META[0];

  const sections: Exam100Section[] = [
    {
      key: 'sec1',
      title: '一、单项选择题（10×2分）',
      scoreEach: 2,
      count: sec1Qs.length,
      startIdx: 0,
      endIdx: sec1Qs.length - 1,
    },
    {
      key: 'sec2',
      title: '二、判断与填空题（15×2分）',
      scoreEach: 2,
      count: sec2Qs.length,
      startIdx: sec1Qs.length,
      endIdx: sec1Qs.length + sec2Qs.length - 1,
    },
    {
      key: 'sec3',
      title: '三、综合应用大题（5×10分）',
      scoreEach: 10,
      count: sec3Qs.length,
      startIdx: sec1Qs.length + sec2Qs.length,
      endIdx: combined.length - 1,
    },
  ];

  const totalScore = sec1Qs.length * 2 + sec2Qs.length * 2 + sec3Qs.length * 10;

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

const DS_CONCEPT_KEYWORDS = [
  '时间复杂度', '空间复杂度', '顺序表', '单链表', '双链表', '循环链表', '头结点',
  '顺序栈', '链栈', '共享栈', '循环队列', '假溢出', '链队列', '中缀', '后缀', '前缀', '波兰',
  'KMP', 'next', 'BF', '模式匹配', '对称矩阵', '三角矩阵', '三对角', '稀疏矩阵', '三元组', '快速转置', '广义表', '共用体',
  '先序', '中序', '后序', '层次遍历', '满二叉树', '完全二叉树', '线索二叉树', '哈夫曼', '霍夫曼', 'WPL', '森林', '孩子兄弟',
  '邻接矩阵', '邻接表', 'DFS', 'BFS', '深度优先', '广度优先', '最小生成树', 'Prim', 'Kruskal', 'Dijkstra', 'Floyd', '最短路径',
  '拓扑排序', 'AOV', 'AOE', '关键路径', '关键活动',
  '顺序查找', '折半查找', '二分查找', '分块查找', '二叉排序树', 'BST', '平衡二叉树', 'AVL', 'B树', '散列', '哈希', '装填因子', '线性探测', '拉链法',
  '直接插入', '折半插入', '希尔排序', '冒泡排序', '快速排序', '简单选择', '堆排序', '归并排序', '基数排序', '稳定性',
];

function extractConceptSignals(q: MockQuestion): Set<string> {
  const hay = `${q.stemMarkdown} ${q.searchKeyword ?? ''} ${q.sourceLabel ?? ''} ${q.answerMarkdown.slice(0, 260)}`.toLowerCase();
  const out = new Set<string>();
  for (const kw of DS_CONCEPT_KEYWORDS) {
    if (hay.includes(kw.toLowerCase())) {
      out.add(kw.toLowerCase());
    }
  }
  for (const part of (q.searchKeyword ?? '').toLowerCase().split(/[\s,，、/·]+/)) {
    if (part.length >= 2) out.add(part);
  }
  return out;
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
      question: q,
    });
  }
  return out;
}

/**
 * Interleaves pending reinforcement entries so copies of the same base question
 * never appear consecutively back-to-back whenever other pending questions exist.
 */
function interleavePendingReinforce(
  pending: ReinforceEntry[],
  prevTailKey?: string,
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
        lastPlacedAt: -100,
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

  for (let step = 0; step < total; step += 1) {
    const remaining = total - step;
    const nonEmpty = buckets.filter((b) => b.items.length > 0);
    if (nonEmpty.length === 0) break;

    const diffFromLast = nonEmpty.filter((b) => b.baseKey !== lastKey);
    const pool = diffFromLast.length > 0 ? diffFromLast : nonEmpty;

    const dueRetries = pool.filter((b) => {
      if (!b.isRetry) return false;
      const k = b.items.length;
      if (k >= Math.ceil(remaining / 2)) return true;
      const idealGap = Math.max(2, Math.floor(remaining / (k + 1)));
      if (b.lastPlacedAt < 0) {
        const hasRelated = pool.some((x) => !x.isRetry);
        return !hasRelated || step >= 1;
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
    lastKey = chosen.baseKey;
  }

  return out;
}

/**
 * Appends 3 interleaved original-question retries + up to 3 high-relevance same-concept
 * questions (matched across textbook corpusId, PPT slides, chapter, and DS concepts)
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
  maxTotalReinforce?: number;
}): {
  nextQueue: ReinforceEntry[];
  nextSeq: number;
  addedRepeats: number;
  addedRelated: number;
} {
  const {
    missedList,
    allQuestions,
    baseDeckDedupeKeys,
    existingQueue,
    attemptMap,
    pinnedQueueIndex,
    allowRetrigger = false,
    maxTotalReinforce = 30,
  } = opts;

  let seq = opts.seqStart;
  if (missedList.length === 0 || existingQueue.length >= maxTotalReinforce) {
    return { nextQueue: existingQueue, nextSeq: seq, addedRepeats: 0, addedRelated: 0 };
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

  for (const wrongQ of missedList) {
    const currentTotal = locked.length + pending.length + newItems.length;
    if (currentTotal >= maxTotalReinforce) break;

    const alreadyTriggeredBase = existingQueue.some(
      (e) => e.originDedupeKey === wrongQ.dedupeKey && e.role === 'retry',
    );
    if (alreadyTriggeredBase && !allowRetrigger) {
      continue;
    }

    const repeatCount = allowRetrigger ? 1 : 3;
    const relatedLimit = allowRetrigger ? 1 : 3;
    const remainingBudget = maxTotalReinforce - currentTotal;

    const targetCids = new Set<string>([
      ...(wrongQ.textbookRefs ?? []).map((r) => r.corpusId),
      ...(wrongQ.anchors ?? []).map((a) => a.corpusId),
    ]);
    const targetPpts = wrongQ.pptAnchors ?? [];
    const targetSignals = extractConceptSignals(wrongQ);
    const wrongIsObj = Boolean(wrongQ.answerKeys && wrongQ.answerKeys.length > 0);

    const candidates = allQuestions
      .filter((cand) => {
        if (cand.dedupeKey === wrongQ.dedupeKey) return false;
        if (usedRelatedDedupeKeys.has(cand.dedupeKey)) return false;
        if (wrongIsObj && !(cand.answerKeys && cand.answerKeys.length > 0)) return false;
        return true;
      })
      .map((cand) => {
        let score = 0;
        const reasons: string[] = [];

        if (cand.chapterId === wrongQ.chapterId) {
          score += 6;
        }

        const candCids = [
          ...(cand.textbookRefs ?? []).map((r) => r.corpusId),
          ...(cand.anchors ?? []).map((a) => a.corpusId),
        ];
        const sharedCids = new Set(candCids.filter((cid) => targetCids.has(cid)));
        if (sharedCids.size > 0) {
          score += Math.min(3, sharedCids.size) * 12;
          reasons.push(`同教材溯源(${sharedCids.size}处)`);
        }

        let pptMatched = false;
        for (const p1 of targetPpts) {
          for (const p2 of cand.pptAnchors ?? []) {
            if (p1.docFile === p2.docFile && Math.abs(p1.slideNum - p2.slideNum) <= 8) {
              score += 10;
              reasons.push(`同PPT出处(P${p2.slideNum})`);
              pptMatched = true;
              break;
            }
          }
          if (pptMatched) break;
        }

        const candSignals = extractConceptSignals(cand);
        const sharedSig: string[] = [];
        for (const sig of candSignals) {
          if (targetSignals.has(sig)) sharedSig.push(sig);
        }
        if (sharedSig.length > 0) {
          score += Math.min(4, sharedSig.length) * 6;
          reasons.push(`同考点：${sharedSig.slice(0, 2).join('/')}`);
        }

        if (cand.type === wrongQ.type) score += 2;
        if (cand.answerKeys && cand.answerKeys.length > 0) score += 2;
        if (reasons.length === 0 && cand.chapterId === wrongQ.chapterId) {
          reasons.push('同章巩固');
        }

        return { cand, score: score + Math.random() * 0.4, reasons };
      })
      .filter((x) => x.score >= 8)
      .sort((a, b) => b.score - a.score);

    const chosenRelated = candidates.slice(0, Math.min(relatedLimit, Math.max(0, remainingBudget - 1)));
    const batch: ReinforceEntry[] = [];

    const actualRepeats = Math.min(repeatCount, remainingBudget);
    for (let repIdx = 1; repIdx <= actualRepeats; repIdx += 1) {
      seq += 1;
      batch.push({
        uid: `rf-retry-${wrongQ.id}-r${repIdx}-${seq}`,
        role: 'retry',
        originId: wrongQ.id,
        originDedupeKey: wrongQ.dedupeKey,
        repeatIndex: repIdx,
        repeatTotal: actualRepeats,
        tag: allowRetrigger ? '原题再刷' : `原题重刷 ${repIdx}/${actualRepeats}`,
        reasons: [allowRetrigger ? '强化错题再次重练' : `错题原题乱序重刷（第 ${repIdx}/${actualRepeats} 遍）`],
        question: wrongQ,
      });
      addedRepeats += 1;
    }

    for (const rel of chosenRelated) {
      if (batch.length >= remainingBudget) break;
      seq += 1;
      usedRelatedDedupeKeys.add(rel.cand.dedupeKey);
      batch.push({
        uid: `rf-rel-${wrongQ.id}-${rel.cand.id}-${seq}`,
        role: 'related',
        originId: wrongQ.id,
        originDedupeKey: wrongQ.dedupeKey,
        tag: rel.reasons[0] ?? '同考点强化',
        reasons: rel.reasons,
        question: rel.cand,
      });
      addedRelated += 1;
    }

    newItems.push(...batch);
  }

  if (newItems.length === 0) {
    return { nextQueue: existingQueue, nextSeq: seq, addedRepeats: 0, addedRelated: 0 };
  }

  const prevTailKey = locked.length > 0 ? locked[locked.length - 1].question.dedupeKey : undefined;
  const interleaved = interleavePendingReinforce([...pending, ...newItems], prevTailKey);

  return {
    nextQueue: [...locked, ...interleaved],
    nextSeq: seq,
    addedRepeats,
    addedRelated,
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
