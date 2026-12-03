export interface ParsedPptChip {
  docFile: string;
  slideNum: number;
  label: string;
}

const DECK_LABELS: Record<string, string> = {
  'ch01-intro.ppt': '第1章课件',
  'ch02-linear-list.ppt': '第2章课件',
  'ch03-stack-queue.ppt': '第3章课件',
  'ch04-string.ppt': '第4章串课件',
  'ch04-kmp.ppt': 'KMP专项课件',
  'ch05-array-glist.ppt': '第5章数组课件',
  'ch06-tree.ppt': '第6章树课件',
  'ch07-graph.ppt': '第7章图课件',
  'final-review.pptx': '总复习PPT',
};

const CHAPTER_TO_DECK: Record<string, string> = {
  ch1: 'ch01-intro.ppt',
  ch2: 'ch02-linear-list.ppt',
  ch3: 'ch03-stack-queue.ppt',
  ch4: 'ch04-kmp.ppt',
  ch5: 'ch05-array-glist.ppt',
  ch6: 'ch06-tree.ppt',
  ch7: 'ch07-graph.ppt',
  ch8: 'final-review.pptx',
};

export function parsePptRefChips(refText: string, chapterId: string): ParsedPptChip[] {
  const chips: ParsedPptChip[] = [];
  const seen = new Set<string>();

  const re =
    /(final-review\.pptx|ch01-intro\.ppt|ch02-linear-list\.ppt|ch03-stack-queue\.ppt|ch04-string\.ppt|ch04-kmp\.ppt|ch05-array-glist\.ppt|ch06-tree\.ppt|ch07-graph\.ppt)(?:\s*S(\d+)(?:[–-](?:S)?(\d+))?)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(refText)) !== null) {
    const docFile = m[1];
    const shortName = DECK_LABELS[docFile] ?? docFile;
    const slideNum = m[2] ? parseInt(m[2], 10) : 1;
    const rangeEnd = m[3] ? `~${parseInt(m[3], 10)}` : '';
    const key = `${docFile}:${slideNum}`;
    if (seen.has(key)) continue;
    seen.add(key);
    chips.push({
      docFile,
      slideNum,
      label: m[2] ? `${shortName} 第${slideNum}${rangeEnd}页` : `${shortName} 首页`,
    });
  }

  if (chips.length === 0) {
    const fallbackDeck = CHAPTER_TO_DECK[chapterId] ?? 'final-review.pptx';
    const shortName = DECK_LABELS[fallbackDeck] ?? fallbackDeck;
    chips.push({
      docFile: fallbackDeck,
      slideNum: 1,
      label: `${shortName} 第1页`,
    });
  }

  return chips.slice(0, 3);
}
