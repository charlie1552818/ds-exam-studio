import katex from 'katex';
import type { MockQuestion } from '../types';
import type { Exam100Section } from './quizBankTools';

export interface ExportExamPdfOptions {
  title: string;
  subtitle?: string;
  questions: MockQuestion[];
  sections?: Exam100Section[];
  includeAnswers: boolean;
  totalScore?: number;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolveAbsoluteAssetUrl(rawUrl: string): string {
  const cleaned = rawUrl.trim();
  if (!cleaned) return '';
  if (/^(https?:|data:|blob:)/i.test(cleaned)) return cleaned;
  try {
    return new URL(cleaned.replace(/^\.?\//, ''), document.baseURI).href;
  } catch {
    return cleaned;
  }
}

function renderLatexToHtml(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
    });
  } catch {
    return escapeHtml(expr);
  }
}

/** Converts inline markdown (code, $math$, **bold**, images) into clean print-safe HTML */
function renderInlinePrintHtml(text: string): string {
  const tokens: string[] = [];
  const stash = (html: string) => {
    const idx = tokens.length;
    tokens.push(html);
    return `\uE100${idx}\uE101`;
  };

  let s = text;
  // Images ![alt](url)
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt: string, url: string) => {
    const abs = resolveAbsoluteAssetUrl(url);
    return stash(
      `<figure class="pdf-fig"><img src="${escapeHtml(abs)}" alt="${escapeHtml(alt)}" />${
        alt ? `<figcaption>${escapeHtml(alt)}</figcaption>` : ''
      }</figure>`,
    );
  });
  // Display math $$...$$ inside inline context
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr: string) =>
    stash(`<div class="pdf-math-block">${renderLatexToHtml(expr, true)}</div>`),
  );
  // Inline code `...`
  s = s.replace(/`([^`\n]+)`/g, (_, code: string) =>
    stash(`<code class="pdf-code">${escapeHtml(code)}</code>`),
  );
  // Inline math $...$
  s = s.replace(/\$([^$\n]+)\$/g, (_, expr: string) =>
    stash(renderLatexToHtml(expr, false)),
  );

  s = escapeHtml(s);
  // Bold **...**
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  return s.replace(/\uE100(\d+)\uE101/g, (_, idxStr: string) => tokens[Number(idxStr)] ?? '');
}

/** Converts rich Markdown (headings, fenced code/ASCII diagrams, tables, lists, blockquotes, display math) to print HTML */
export function markdownToPrintHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code / ASCII geometric diagram block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const buf: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      const isAsciiDiagram = !lang || lang === 'text' || lang === 'ascii';
      out.push(
        `<pre class="pdf-pre ${isAsciiDiagram ? 'pdf-pre--diagram' : ''}"><code>${escapeHtml(
          buf.join('\n'),
        )}</code></pre>`,
      );
      continue;
    }

    // Multi-line or single-line display math $$...$$
    if (trimmed.startsWith('$$')) {
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        out.push(
          `<div class="pdf-math-block">${renderLatexToHtml(trimmed.slice(2, -2), true)}</div>`,
        );
        i += 1;
        continue;
      }
      const buf: string[] = [trimmed.slice(2)];
      i += 1;
      while (i < lines.length && !lines[i].trim().endsWith('$$')) {
        buf.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        buf.push(lines[i].trim().slice(0, -2));
        i += 1;
      }
      out.push(`<div class="pdf-math-block">${renderLatexToHtml(buf.join('\n'), true)}</div>`);
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = Math.min(4, hMatch[1].length + 1);
      out.push(`<h${level} class="pdf-subhead">${renderInlinePrintHtml(hMatch[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // Markdown table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])
    ) {
      const splitRow = (line: string) =>
        line
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      const thHtml = headers.map((h) => `<th>${renderInlinePrintHtml(h)}</th>`).join('');
      const trHtml = rows
        .map(
          (r) =>
            `<tr>${headers.map((_, ci) => `<td>${renderInlinePrintHtml(r[ci] ?? '')}</td>`).join('')}</tr>`,
        )
        .join('');
      out.push(`<table class="pdf-table"><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table>`);
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        buf.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote class="pdf-quote">${buf.map(renderInlinePrintHtml).join('<br/>')}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlinePrintHtml(lines[i].trim().replace(/^[-*•]\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ul class="pdf-list">${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlinePrintHtml(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ol class="pdf-list">${items.join('')}</ol>`);
      continue;
    }

    // Plain paragraph
    const paraLines: string[] = [trimmed];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('$$') &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('|') &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p class="pdf-p">${renderInlinePrintHtml(paraLines.join(' '))}</p>`);
  }

  return out.join('\n');
}

function collectKatexStylesheetTags(): string {
  const tags: string[] = [];
  for (const link of Array.from(document.querySelectorAll('link[rel="stylesheet"]'))) {
    const href = (link as HTMLLinkElement).href;
    if (href) {
      tags.push(`<link rel="stylesheet" href="${escapeHtml(href)}" />`);
    }
  }
  return tags.join('\n');
}

function buildExamPrintHtmlDocument(opts: ExportExamPdfOptions): string {
  const { title, subtitle, questions, sections, includeAnswers } = opts;
  const today = new Date().toISOString().slice(0, 10);

  const mcqList = questions.filter((q) => q.type === '选择题');
  const essayList = questions.filter((q) => q.type !== '选择题');

  const computedSections: Array<{ title: string; scoreEachLabel: string; items: Array<{ num: number; q: MockQuestion }> }> = [];

  if (sections && sections.length > 0) {
    for (const sec of sections) {
      const slice = questions.slice(sec.startIdx, sec.endIdx + 1);
      if (slice.length > 0) {
        computedSections.push({
          title: sec.title,
          scoreEachLabel: `${sec.scoreEach} 分`,
          items: slice.map((q, idx) => ({ num: sec.startIdx + idx + 1, q })),
        });
      }
    }
  } else {
    let seq = 1;
    if (mcqList.length > 0) {
      computedSections.push({
        title: `一、选择题（共 ${mcqList.length} 题）`,
        scoreEachLabel: '',
        items: mcqList.map((q) => ({ num: seq++, q })),
      });
    }
    if (essayList.length > 0) {
      computedSections.push({
        title: `二、解答题（共 ${essayList.length} 题 · 表格法与几何法作答）`,
        scoreEachLabel: '',
        items: essayList.map((q) => ({ num: seq++, q })),
      });
    }
  }

  const totalScore =
    opts.totalScore ??
    (mcqList.length === 20 && essayList.length === 6 ? 100 : mcqList.length * 2 + essayList.length * 10);

  const sectionsHtml = computedSections
    .map((sec) => {
      const qHtml = sec.items
        .map(({ num, q }) => {
          const isMcq = q.options.length > 0;
          const scoreText = sec.scoreEachLabel || q.score || (isMcq ? '2 分' : '10 分');
          const optsHtml = isMcq
            ? `<div class="pdf-opts">${q.options
                .map(
                  (o) =>
                    `<div class="pdf-opt"><span class="pdf-opt-key">${escapeHtml(o.key)}.</span><span>${renderInlinePrintHtml(
                      o.text,
                    )}</span></div>`,
                )
                .join('')}</div>`
            : !includeAnswers
              ? `<div class="pdf-work-box">作答区（建议用表格法或几何画图法清晰呈现每步过程）</div>`
              : '';

          return `<article class="pdf-q ${isMcq ? 'pdf-q--mcq' : 'pdf-q--essay'}">
            <div class="pdf-q-head">
              <strong>第 ${num} 题</strong>
              <span class="pdf-q-meta">${escapeHtml(q.type)} · ${escapeHtml(scoreText)}</span>
            </div>
            <div class="pdf-q-stem">${markdownToPrintHtml(q.stemMarkdown)}</div>
            ${optsHtml}
          </article>`;
        })
        .join('\n');

      return `<section class="pdf-sec">
        <h2 class="pdf-sec-title">${escapeHtml(sec.title)}</h2>
        ${qHtml}
      </section>`;
    })
    .join('\n');

  const quickKeyTable =
    includeAnswers && mcqList.length > 0
      ? `<div class="pdf-quick-keys">
          <h3>选择题速查答案表</h3>
          <table class="pdf-table pdf-table--keys">
            <tbody>
              ${Array.from({ length: Math.ceil(mcqList.length / 10) })
                .map((_, rowIdx) => {
                  const slice = mcqList.slice(rowIdx * 10, rowIdx * 10 + 10);
                  const nums = slice
                    .map((q) => {
                      const gIdx = questions.indexOf(q) + 1;
                      return `<th>${gIdx}</th>`;
                    })
                    .join('');
                  const keys = slice
                    .map((q) => `<td><strong>${escapeHtml((q.answerKeys ?? []).join('') || '—')}</strong></td>`)
                    .join('');
                  return `<tr>${nums}</tr><tr>${keys}</tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>`
      : '';

  const answersHtml = includeAnswers
    ? `<section class="pdf-ans-section">
        <div class="pdf-ans-banner">
          <h2>参考标准答案与表格/几何详细解析</h2>
          <p>${escapeHtml(title)} · 共 ${questions.length} 题</p>
        </div>
        ${quickKeyTable}
        ${questions
          .map((q, idx) => {
            const keyBadge = q.answerKeys?.length
              ? `<span class="pdf-ans-badge">标答：${escapeHtml(q.answerKeys.join(''))}</span>`
              : '<span class="pdf-ans-badge">解答题详答</span>';
            return `<article class="pdf-ans-item">
              <div class="pdf-ans-head">
                <strong>第 ${idx + 1} 题解析</strong>
                ${keyBadge}
              </div>
              <div class="pdf-ans-body">${markdownToPrintHtml(q.answerMarkdown)}</div>
            </article>`;
          })
          .join('\n')}
      </section>`
    : '';

  const modeLabel = includeAnswers ? '整卷 + 详细标答解析 PDF 版' : '空白仿真试卷 PDF 版';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} - ${modeLabel}</title>
  ${collectKatexStylesheetTags()}
  <style>
    @page { size: A4 portrait; margin: 14mm 14mm 15mm 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background: #F4F5F7;
      color: #111827;
      font-family: "PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif;
      font-size: 10.5pt;
      line-height: 1.6;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .pdf-toolbar {
      position: sticky;
      top: 0;
      z-index: 99;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 20px;
      background: #1B2430;
      color: #FFFFFF;
      box-shadow: 0 2px 10px rgba(0,0,0,0.18);
    }
    .pdf-toolbar__tip { font-size: 13px; color: #D8E2EE; }
    .pdf-toolbar__btns { display: flex; gap: 8px; }
    .pdf-toolbar button {
      border: 0;
      border-radius: 6px;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .pdf-btn-primary { background: #F5C542; color: #111827; }
    .pdf-btn-close { background: rgba(255,255,255,0.14); color: #FFFFFF; }
    .pdf-sheet {
      max-width: 210mm;
      margin: 18px auto 40px;
      padding: 16mm 16mm;
      background: #FFFFFF;
      box-shadow: 0 4px 20px rgba(0,0,0,0.08);
    }
    .pdf-header {
      text-align: center;
      border-bottom: 2px solid #111827;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .pdf-header h1 { margin: 0 0 6px; font-size: 15.5pt; line-height: 1.35; }
    .pdf-header__sub { margin: 0 0 8px; font-size: 9.5pt; color: #4B5563; }
    .pdf-header__meta {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 14px;
      font-size: 9.5pt;
      color: #1F2937;
    }
    .pdf-info-line {
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px dashed #9CA3AF;
      display: flex;
      justify-content: space-between;
      font-size: 9.5pt;
      color: #374151;
    }
    .pdf-sec { margin-top: 14px; }
    .pdf-sec-title {
      margin: 0 0 10px;
      padding: 5px 10px;
      background: #F3F4F6;
      border-left: 4px solid #111827;
      font-size: 12pt;
      page-break-after: avoid;
      break-after: avoid;
    }
    .pdf-q {
      margin-bottom: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid #E5E7EB;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .pdf-q--essay { break-inside: auto; page-break-inside: auto; }
    .pdf-q-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 4px;
      font-size: 10.5pt;
    }
    .pdf-q-meta {
      font-size: 8.8pt;
      color: #4B5563;
      border: 1px solid #D1D5DB;
      padding: 1px 6px;
      border-radius: 3px;
    }
    .pdf-p { margin: 4px 0; }
    .pdf-opts {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 4px 16px;
      margin-top: 6px;
    }
    .pdf-opt { display: flex; gap: 5px; align-items: baseline; font-size: 10pt; }
    .pdf-opt-key { font-weight: 700; flex-shrink: 0; }
    .pdf-work-box {
      margin-top: 8px;
      height: 54mm;
      border: 1px dashed #9CA3AF;
      border-radius: 4px;
      padding: 6px 10px;
      color: #9CA3AF;
      font-size: 8.8pt;
    }
    .pdf-code {
      font-family: "JetBrains Mono", "Cascadia Mono", Consolas, monospace;
      font-size: 9.2pt;
      background: #F3F4F6;
      padding: 1px 4px;
      border-radius: 3px;
      font-variant-ligatures: none;
      font-feature-settings: "liga" 0, "calt" 0;
    }
    .pdf-pre {
      margin: 6px 0;
      padding: 8px 10px;
      background: #F9FAFB;
      border: 1px solid #D1D5DB;
      border-radius: 4px;
      font-family: "JetBrains Mono", "Cascadia Mono", Consolas, monospace;
      font-size: 8.6pt;
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-word;
      overflow-x: auto;
      font-variant-ligatures: none;
      font-feature-settings: "liga" 0, "calt" 0;
    }
    .pdf-pre--diagram {
      white-space: pre;
      font-size: 8.4pt;
      line-height: 1.38;
      background: #FCFBF8;
      border-color: #CBD5E1;
    }
    .pdf-table {
      width: 100%;
      border-collapse: collapse;
      margin: 6px 0 8px;
      font-size: 9pt;
    }
    .pdf-table th, .pdf-table td {
      border: 1px solid #9CA3AF;
      padding: 4px 6px;
      text-align: left;
      vertical-align: top;
    }
    .pdf-table th { background: #F3F4F6; font-weight: 700; }
    .pdf-table--keys th, .pdf-table--keys td { text-align: center; padding: 4px; }
    .pdf-math-block { margin: 6px 0; text-align: center; overflow-x: auto; }
    .pdf-fig { margin: 8px 0; text-align: center; }
    .pdf-fig img { max-width: 100%; max-height: 80mm; object-fit: contain; border: 1px solid #E5E7EB; }
    .pdf-fig figcaption { font-size: 8.5pt; color: #6B7280; margin-top: 3px; }
    .pdf-list { margin: 4px 0 6px 18px; padding: 0; }
    .pdf-list li { margin: 2px 0; }
    .pdf-quote {
      margin: 6px 0;
      padding: 4px 10px;
      border-left: 3px solid #6B7280;
      background: #F9FAFB;
      color: #4B5563;
      font-size: 9pt;
    }
    .pdf-ans-section {
      page-break-before: always;
      break-before: page;
    }
    .pdf-ans-banner {
      border-bottom: 2px solid #111827;
      padding-bottom: 6px;
      margin-bottom: 12px;
    }
    .pdf-ans-banner h2 { margin: 0 0 3px; font-size: 14pt; }
    .pdf-ans-banner p { margin: 0; font-size: 9pt; color: #4B5563; }
    .pdf-quick-keys { margin-bottom: 14px; }
    .pdf-quick-keys h3 { margin: 0 0 6px; font-size: 11pt; }
    .pdf-ans-item {
      margin-bottom: 12px;
      padding: 8px 10px;
      border: 1px solid #D1D5DB;
      border-left: 3px solid #1E3A5F;
      border-radius: 3px;
    }
    .pdf-ans-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 5px;
      padding-bottom: 4px;
      border-bottom: 1px dashed #D1D5DB;
      font-size: 10pt;
    }
    .pdf-ans-badge {
      font-size: 8.8pt;
      font-weight: 700;
      padding: 1px 7px;
      background: #EEF2FF;
      color: #1E3A5F;
      border-radius: 3px;
    }
    .pdf-subhead { margin: 6px 0 3px; font-size: 10pt; color: #111827; }
    @media print {
      body { background: #FFFFFF; }
      .pdf-toolbar { display: none !important; }
      .pdf-sheet { margin: 0; padding: 0; box-shadow: none; max-width: none; }
    }
    @media (max-width: 640px) {
      .pdf-sheet { margin: 0; padding: 14px; }
      .pdf-opts { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="pdf-toolbar">
    <div class="pdf-toolbar__tip">
      <strong>${escapeHtml(modeLabel)}</strong> · 点击右侧按钮并在打印目标中选择「另存为 PDF / Save as PDF」即可保存高清 A4 试卷
    </div>
    <div class="pdf-toolbar__btns">
      <button type="button" class="pdf-btn-primary" onclick="window.print()">打印 / 另存为 PDF</button>
      <button type="button" class="pdf-btn-close" onclick="window.close()">关闭窗口</button>
    </div>
  </div>
  <main class="pdf-sheet">
    <header class="pdf-header">
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="pdf-header__sub">${escapeHtml(subtitle)}</p>` : ''}
      <div class="pdf-header__meta">
        <span>题量：共 ${questions.length} 题</span>
        <span>满分：${totalScore} 分</span>
        <span>建议用时：120 分钟</span>
        <span>导出日期：${today}</span>
      </div>
      <div class="pdf-info-line">
        <span>班级：________________</span>
        <span>姓名：________________</span>
        <span>学号：________________</span>
        <span>得分：________</span>
      </div>
    </header>
    ${sectionsHtml}
    ${answersHtml}
  </main>
  <script>
    window.addEventListener('load', function () {
      var imgs = Array.prototype.slice.call(document.images || []);
      var waitImgs = imgs.map(function (im) {
        if (im.complete) return Promise.resolve();
        return new Promise(function (res) {
          im.addEventListener('load', res, { once: true });
          im.addEventListener('error', res, { once: true });
          setTimeout(res, 2500);
        });
      });
      var waitFonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      Promise.all([waitFonts].concat(waitImgs)).then(function () {
        setTimeout(function () { window.print(); }, 250);
      });
    });
  </script>
</body>
</html>`;
}

/**
 * Opens an A4 formatted print/PDF document containing the complete exam paper
 * (with optional detailed table/geometry solutions and pre-rendered KaTeX).
 * Automatically falls back to an invisible print iframe if popups are blocked (common on mobile).
 */
export function exportExamToPdf(opts: ExportExamPdfOptions): 'window' | 'iframe' {
  const html = buildExamPrintHtmlDocument(opts);

  try {
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      return 'window';
    }
  } catch {
    // Fallback to hidden iframe when popup is blocked
  }

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    window.setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        // ignore print errors
      }
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 3000);
    }, 600);
  }
  return 'iframe';
}
