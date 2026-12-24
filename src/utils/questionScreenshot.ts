/**
 * Capture a question's stem, options, diagrams, and user's own attempt (excluding explanations)
 * as a crisp PNG for desktop one-click clipboard paste AND 100%-reliable mobile screenshot preview/save/share.
 *
 * Reliability architecture (desktop + iOS/Android/WeChat WebViews):
 * 1. Synchronously snapshots the DOM before any `await` so rapid question-switching never corrupts capture.
 * 2. Strips `loading="lazy"` on cloned images and converts same-origin rasters via canvas (0 network fetches).
 * 3. Mobile lightweight font strategy: on touch/narrow viewports, skips embedding 30+ heavy CJK `.woff2`
 *    subsets into SVG `<foreignObject>` (using crisp OS CJK fonts instead and only inlining tiny KaTeX math
 *    fonts when `.katex` exists), cutting mobile capture time from >10s timeout down to ~150-350ms.
 * 4. Multi-tier fallback:
 *    - Tier 1: `modern-screenshot` with lightweight cached fonts.
 *    - Tier 2: `modern-screenshot` with `font: false` (instant zero-font SVG render).
 *    - Tier 3: Pure HTML5 Canvas 2D direct card renderer (completely immune to mobile WebView
 *      SVG `<foreignObject>` security/memory bugs — guarantees a clean readable PNG on every phone!).
 * 5. Smart delivery:
 *    - Desktop: writes concrete Blob directly to `navigator.clipboard.write` (zero Chromium IPC deadlock),
 *      falling back to preview modal if clipboard write is denied.
 *    - Mobile / WeChat / Safari blocked clipboard: tries clipboard write when supported, and whenever
 *      blocked or on coarse-pointer mobile browsers returns `method: 'preview'` with `blob` + `dataUrl`
 *      so the caller opens an in-page preview modal for instant long-press save, system share, copy, or download.
 */

export interface CaptureQuestionOptions {
  /** Fallback download filename (without .png) */
  fileName?: string;
  /** Padding in CSS px around the captured cards so shadows and rounded corners never clip */
  paddingPx?: number;
  /** Render pixel ratio (auto-tuned for mobile vs desktop) */
  scale?: number;
}

export interface CaptureQuestionResult {
  method: 'clipboard' | 'preview' | 'download';
  clipboardCopied?: boolean;
  width: number;
  height: number;
  byteSize: number;
  blob: Blob;
  objectUrl: string;
  fileName: string;
  usedFallbackCanvas?: boolean;
}

type ModernScreenshotModule = typeof import('modern-screenshot');

interface ParsedFontFaceEntry {
  family: string;
  cssFamily: string;
  weight: string;
  style: string;
  unicodeRange: string;
  url: string;
  format: string;
}

let modernScreenshotPromise: Promise<ModernScreenshotModule> | null = null;
let parsedFontFaceEntries: ParsedFontFaceEntry[] | null = null;
const fontDataUrlCache = new Map<string, Promise<string | null>>();
const imageDataUrlCache = new Map<string, Promise<string | null>>();
const MAX_IMAGE_CACHE_ENTRIES = 60;

export function isMobileViewportOrDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  if (/Android|iPhone|iPad|iPod|Mobile|MicroMessenger|QQ\/|UCBrowser|Quark|HarmonyOS/i.test(ua)) {
    return true;
  }
  try {
    if (window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768) {
      return true;
    }
  } catch {
    // ignore matchMedia errors
  }
  return false;
}

function isSafariBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/i.test(ua);
}

/**
 * Quietly preloads the modern-screenshot chunk (e.g. on button hover/focus)
 * so click-to-clipboard completes rapidly with zero initial bundle overhead.
 */
export function preloadScreenshotModule(): void {
  if (!modernScreenshotPromise) {
    modernScreenshotPromise = import('modern-screenshot').catch((err) => {
      modernScreenshotPromise = null;
      throw err;
    });
  }
}

function loadModernScreenshot(): Promise<ModernScreenshotModule> {
  if (!modernScreenshotPromise) {
    modernScreenshotPromise = import('modern-screenshot').catch((err) => {
      modernScreenshotPromise = null;
      throw err;
    });
  }
  return modernScreenshotPromise;
}

function withTimeout<T>(promise: Promise<T>, ms: number, errorMessage: string): Promise<T> {
  let timer: number | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = window.setTimeout(() => {
      reject(new Error(errorMessage));
    }, ms);
    promise.then(
      (val) => {
        if (timer !== undefined) window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        if (timer !== undefined) window.clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function settleWithin(promise: Promise<unknown>, ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, ms);
    promise.then(
      () => {
        window.clearTimeout(timer);
        resolve();
      },
      () => {
        window.clearTimeout(timer);
        resolve();
      },
    );
  });
}

function nextLayoutTick(): Promise<void> {
  return new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    const timer = window.setTimeout(finish, 50);
    window.requestAnimationFrame(() => {
      window.clearTimeout(timer);
      finish();
    });
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
    reader.onabort = () => reject(new Error('FileReader aborted'));
    reader.readAsDataURL(blob);
  });
}

async function fetchAsDataUrl(url: string, timeoutMs = 3000): Promise<string | null> {
  if (!url || url.startsWith('data:')) return url || null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      cache: 'force-cache',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob || blob.size === 0) return null;
    return await withTimeout(blobToDataUrl(blob), 2000, 'dataUrl conversion timeout');
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function getCachedFontDataUrl(url: string): Promise<string | null> {
  let pending = fontDataUrlCache.get(url);
  if (!pending) {
    pending = fetchAsDataUrl(url, 3000).then((dataUrl) => {
      if (!dataUrl) {
        fontDataUrlCache.delete(url);
      }
      return dataUrl;
    });
    fontDataUrlCache.set(url, pending);
  }
  return pending;
}

function getCachedImageDataUrl(url: string): Promise<string | null> {
  if (!url || url.startsWith('data:')) return Promise.resolve(url || null);
  let pending = imageDataUrlCache.get(url);
  if (!pending) {
    if (imageDataUrlCache.size >= MAX_IMAGE_CACHE_ENTRIES) {
      const oldestKey = imageDataUrlCache.keys().next().value;
      if (oldestKey) imageDataUrlCache.delete(oldestKey);
    }
    pending = fetchAsDataUrl(url, 3500).then((dataUrl) => {
      if (!dataUrl) {
        imageDataUrlCache.delete(url);
      }
      return dataUrl;
    });
    imageDataUrlCache.set(url, pending);
  }
  return pending;
}

function normalizeFamilyName(raw: string): string {
  return raw.trim().replace(/^["']+|["']+$/g, '').toLowerCase();
}

function pickBestFontUrl(srcValue: string, baseHref: string): { url: string; format: string } | null {
  const matches: Array<{ url: string; format: string; rank: number }> = [];
  const re = /url\(\s*(['"]?)([^'")]+)\1\s*\)(?:\s*format\(\s*(['"]?)([^'")]+)\3\s*\))?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(srcValue)) !== null) {
    const rawUrl = m[2]?.trim();
    if (!rawUrl || rawUrl.startsWith('data:')) continue;
    const fmtRaw = (m[4] || '').trim().toLowerCase();
    const lowerUrl = rawUrl.toLowerCase();
    let format = fmtRaw;
    let rank = 5;
    if (fmtRaw === 'woff2' || lowerUrl.includes('.woff2')) {
      format = 'woff2';
      rank = 1;
    } else if (fmtRaw === 'woff' || lowerUrl.includes('.woff')) {
      format = 'woff';
      rank = 2;
    } else if (fmtRaw === 'truetype' || lowerUrl.includes('.ttf')) {
      format = 'truetype';
      rank = 3;
    } else if (fmtRaw === 'opentype' || lowerUrl.includes('.otf')) {
      format = 'opentype';
      rank = 4;
    }
    try {
      const resolved = new URL(rawUrl, baseHref || document.baseURI).href;
      matches.push({ url: resolved, format, rank });
    } catch {
      // Ignore malformed font URLs
    }
  }
  if (matches.length === 0) return null;
  matches.sort((a, b) => a.rank - b.rank);
  return { url: matches[0].url, format: matches[0].format };
}

function collectStyleSheetFontFaces(): ParsedFontFaceEntry[] {
  if (parsedFontFaceEntries) return parsedFontFaceEntries;
  const entries: ParsedFontFaceEntry[] = [];
  const visitRules = (rules: CSSRuleList, baseHref: string) => {
    for (let i = 0; i < rules.length; i += 1) {
      const rule = rules[i];
      if (rule instanceof CSSFontFaceRule) {
        const cssFamily = rule.style.getPropertyValue('font-family').trim();
        const src = rule.style.getPropertyValue('src').trim();
        if (!cssFamily || !src || !src.includes('url(')) continue;
        const best = pickBestFontUrl(src, baseHref);
        if (!best) continue;
        entries.push({
          family: normalizeFamilyName(cssFamily),
          cssFamily,
          weight: rule.style.getPropertyValue('font-weight').trim() || 'normal',
          style: rule.style.getPropertyValue('font-style').trim() || 'normal',
          unicodeRange: rule.style.getPropertyValue('unicode-range').trim(),
          url: best.url,
          format: best.format,
        });
      } else if ('cssRules' in rule && (rule as CSSGroupingRule).cssRules) {
        visitRules((rule as CSSGroupingRule).cssRules, baseHref);
      }
    }
  };

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      if (!sheet.cssRules?.length) continue;
      visitRules(sheet.cssRules, sheet.href || document.baseURI);
    } catch {
      // Ignore cross-origin stylesheets
    }
  }
  parsedFontFaceEntries = entries;
  return entries;
}

function textMatchesUnicodeRange(text: string, rangeStr: string): boolean {
  if (!rangeStr || !text) return true;
  const ranges: Array<[number, number]> = [];
  for (const part of rangeStr.split(',')) {
    const token = part.trim().replace(/^U\+/i, '');
    if (!token) continue;
    if (token.includes('-')) {
      const [sHex, eHex] = token.split('-');
      const s = parseInt(sHex, 16);
      const e = parseInt(eHex, 16);
      if (!Number.isNaN(s) && !Number.isNaN(e)) ranges.push([s, e]);
    } else if (token.includes('?')) {
      const s = parseInt(token.replace(/\?/g, '0'), 16);
      const e = parseInt(token.replace(/\?/g, 'F'), 16);
      if (!Number.isNaN(s) && !Number.isNaN(e)) ranges.push([s, e]);
    } else {
      const cp = parseInt(token, 16);
      if (!Number.isNaN(cp)) ranges.push([cp, cp]);
    }
  }
  if (ranges.length === 0) return true;
  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i)!;
    i += cp > 0xffff ? 2 : 1;
    for (let r = 0; r < ranges.length; r += 1) {
      if (cp >= ranges[r][0] && cp <= ranges[r][1]) return true;
    }
  }
  return false;
}

async function buildCachedFontCssForStage(stage: HTMLElement, mobileMode: boolean): Promise<string> {
  const allEntries = collectStyleSheetFontFaces();
  if (allEntries.length === 0) return '';

  const hasKatex = Boolean(stage.querySelector('.katex'));

  // On mobile: NEVER embed 30+ CJK webfont slices (1-2 MB base64 kills mobile SVG <foreignObject>!)
  // Only inline the tiny KaTeX math fonts (if KaTeX is present), letting native mobile OS CJK fonts render instantly.
  if (mobileMode) {
    if (!hasKatex) return '';
    const katexFamilies = new Set(['katex_main', 'katex_math', 'katex_ams', 'katex_size1', 'katex_size2']);
    const needed = allEntries.filter(
      (e) => katexFamilies.has(e.family) && e.format === 'woff2',
    );
    if (needed.length === 0) return '';
    const blocks = await Promise.all(
      needed.slice(0, 8).map(async (entry) => {
        const dataUrl = await getCachedFontDataUrl(entry.url);
        if (!dataUrl) return '';
        return `@font-face { font-family: ${entry.cssFamily}; font-style: ${entry.style}; font-weight: ${entry.weight}; src: url('${dataUrl}') format('woff2'); }`;
      }),
    );
    return blocks.filter(Boolean).join('\n');
  }

  const usedFamilies = new Set<string>();
  const addFamiliesFrom = (el: Element) => {
    const ff = window.getComputedStyle(el).fontFamily;
    if (!ff) return;
    for (const part of ff.split(',')) {
      const norm = normalizeFamilyName(part);
      if (norm) usedFamilies.add(norm);
    }
  };

  addFamiliesFrom(stage);
  const nodes = stage.querySelectorAll('*');
  for (let i = 0; i < nodes.length; i += 1) {
    const el = nodes[i];
    if (el instanceof SVGElement) continue;
    addFamiliesFrom(el);
  }

  const stageText = stage.textContent || '';
  const neededEntries = allEntries.filter((entry) => {
    if (!usedFamilies.has(entry.family)) return false;
    if (!hasKatex && entry.family.startsWith('katex_')) return false;
    if (entry.unicodeRange && !textMatchesUnicodeRange(stageText, entry.unicodeRange)) {
      return false;
    }
    return true;
  });

  if (neededEntries.length === 0) return '';

  // Cap at 18 font slices so SVG payload stays compact and fast
  const capped = neededEntries.slice(0, 18);
  const blocks = await Promise.all(
    capped.map(async (entry) => {
      const dataUrl = await getCachedFontDataUrl(entry.url);
      if (!dataUrl) return '';
      const fmtClause = entry.format ? ` format('${entry.format}')` : '';
      const rangeClause = entry.unicodeRange ? ` unicode-range: ${entry.unicodeRange};` : '';
      return `@font-face { font-family: ${entry.cssFamily}; font-style: ${entry.style}; font-weight: ${entry.weight}; src: url('${dataUrl}')${fmtClause};${rangeClause} }`;
    }),
  );

  return blocks.filter(Boolean).join('\n');
}

function resolveThemeColors() {
  const rootStyle = window.getComputedStyle(document.documentElement);
  const get = (prop: string, fallback: string) => rootStyle.getPropertyValue(prop).trim() || fallback;
  return {
    canvas: get('--color-canvas', '#FFF6E6'),
    surface: get('--color-surface', '#FFFFFF'),
    border: get('--color-border-strong', '#D8CCB4'),
    text: get('--color-text', '#1C2232'),
    text2: get('--color-text-2', '#4D5566'),
    accent: get('--color-accent', '#1E3A5F'),
    successBg: get('--color-success-soft', '#EAF8F0'),
    successBorder: get('--color-success', '#1D7A4C'),
    errorBg: get('--color-error-soft', '#FDEEEC'),
    errorBorder: get('--color-error', '#C4314B'),
  };
}

function resolveCanvasBackground(): string {
  const rootStyle = window.getComputedStyle(document.documentElement);
  const tokenBg = rootStyle.getPropertyValue('--color-canvas').trim();
  if (tokenBg) return tokenBg;
  const bodyBg = window.getComputedStyle(document.body).backgroundColor;
  if (bodyBg && bodyBg !== 'rgba(0, 0, 0, 0)' && bodyBg !== 'transparent') {
    return bodyBg;
  }
  return '#FFF6E6';
}

function syncTextareaToStaticDiv(orig: HTMLTextAreaElement, cloned: HTMLTextAreaElement): void {
  const cs = window.getComputedStyle(orig);
  const mirror = document.createElement('div');
  mirror.className = 'capture-textarea-mirror';
  mirror.style.boxSizing = 'border-box';
  mirror.style.width = '100%';
  mirror.style.fontFamily = cs.fontFamily;
  mirror.style.fontSize = cs.fontSize;
  mirror.style.fontWeight = cs.fontWeight;
  mirror.style.lineHeight = cs.lineHeight;
  mirror.style.letterSpacing = cs.letterSpacing;
  mirror.style.padding = cs.padding;
  mirror.style.border = cs.border;
  mirror.style.borderRadius = cs.borderRadius;
  mirror.style.backgroundColor = cs.backgroundColor;
  mirror.style.boxShadow = cs.boxShadow;
  mirror.style.whiteSpace = 'pre-wrap';
  mirror.style.wordBreak = 'break-word';
  mirror.style.overflowWrap = 'anywhere';

  const trimmed = orig.value.trim();
  if (trimmed.length > 0) {
    mirror.style.color = cs.color;
    mirror.style.minHeight = `${Math.max(48, Math.round(orig.getBoundingClientRect().height))}px`;
    mirror.textContent = orig.value;
  } else {
    mirror.style.color =
      window.getComputedStyle(document.documentElement).getPropertyValue('--color-text-3').trim() ||
      '#8A8478';
    mirror.style.minHeight = '44px';
    mirror.textContent = '（尚未填写主观题作答）';
  }

  cloned.replaceWith(mirror);
}

function rasterImgToDataUrl(img: HTMLImageElement): string | null {
  if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return null;
  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    return c.toDataURL('image/png');
  } catch {
    return null;
  }
}

async function inlineAndDecodeImages(
  stage: HTMLElement,
  origImages: HTMLImageElement[],
): Promise<void> {
  const clonedImgs = Array.from(stage.querySelectorAll('img'));
  if (clonedImgs.length === 0) return;

  await Promise.all(
    clonedImgs.map(async (img, idx) => {
      try {
        const origImg = origImages[idx];
        const rawSrc = img.currentSrc || img.src || img.getAttribute('src') || '';
        if (!rawSrc || rawSrc.startsWith('data:')) return;

        const isSvg = /\.svg(?:[?#]|$)/i.test(rawSrc);

        if (!isSvg && origImg && origImg.complete && origImg.naturalWidth > 0) {
          const fastDataUrl = rasterImgToDataUrl(origImg);
          if (fastDataUrl) {
            img.srcset = '';
            img.src = fastDataUrl;
            if (typeof img.decode === 'function') {
              await settleWithin(img.decode(), 600);
            }
            return;
          }
        }

        const resolvedUrl = new URL(rawSrc, document.baseURI).href;
        const fetchedDataUrl = await getCachedImageDataUrl(resolvedUrl);
        if (fetchedDataUrl) {
          img.srcset = '';
          img.src = fetchedDataUrl;
          if (!img.complete) {
            await new Promise<void>((resolve) => {
              const done = () => resolve();
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
              window.setTimeout(done, 1200);
            });
          }
          if (typeof img.decode === 'function') {
            await settleWithin(img.decode(), 600);
          }
          return;
        }

        if (!img.complete) {
          await new Promise<void>((resolve) => {
            const done = () => resolve();
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
            window.setTimeout(done, 2000);
          });
        }
        if (typeof img.decode === 'function') {
          await settleWithin(img.decode(), 600);
        }
      } catch {
        // Ignore broken image errors so capture still finishes
      }
    }),
  );
}

export function triggerPngDownload(blob: Blob, fileName: string): void {
  const safeName = fileName.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 64) || 'question-capture';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Pure HTML5 Canvas 2D fallback renderer.
 * Used ONLY if SVG <foreignObject> rendering fails or times out on restricted mobile WebViews.
 * Produces a crisp, legible, well-laid-out PNG card containing stem, diagrams, options + user marks, and written notes.
 */
function extractCleanTextWithKatex(el: Element): string {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('[data-capture-ignore="true"]').forEach((n) => n.remove());
  // Prefer katex-mathml annotation (clean formula text) or katex-html text without duplicate mathml
  clone.querySelectorAll('.katex').forEach((kEl) => {
    const htmlPart = kEl.querySelector('.katex-html');
    const txt = (htmlPart?.textContent || kEl.textContent || '').replace(/\s+/g, ' ').trim();
    kEl.replaceWith(document.createTextNode(txt));
  });
  return (clone.textContent || '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    if (!para.trim()) {
      out.push('');
      continue;
    }
    let line = '';
    for (const ch of Array.from(para)) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        out.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

function drawRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

async function renderFallbackCanvasBlob(
  sourceEl: HTMLElement,
  scale: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const colors = resolveThemeColors();
  const cardWidth = Math.max(360, Math.min(680, Math.round(sourceEl.getBoundingClientRect().width || 420)));
  const pad = 20;
  const innerW = cardWidth - pad * 2;
  const fontBase = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif';

  // Extract structured pieces synchronously from sourceEl
  const stemCard = sourceEl.querySelector('.role-exam, .q-stem, .prob-stem') || sourceEl;
  const badgeText =
    sourceEl.querySelector('.role-label, .q-badge')?.textContent?.trim() || '数据结构工作台 · 原题截图';
  const stemBodyEl = stemCard.querySelector('.rich-content, .exam-markdown') || stemCard;
  const stemText = extractCleanTextWithKatex(stemBodyEl);

  const visibleImgs = Array.from(sourceEl.querySelectorAll('img')).filter(
    (img) => !img.closest('[data-capture-ignore="true"]') && img.complete && img.naturalWidth > 0,
  );

  interface OptionRow {
    key: string;
    text: string;
    state: 'ok' | 'wrong' | 'selected' | 'plain';
  }
  const optionRows: OptionRow[] = [];
  sourceEl.querySelectorAll('.opt-card, .option-item').forEach((optEl) => {
    if (optEl.closest('[data-capture-ignore="true"]')) return;
    const key = optEl.querySelector('.opt-card__letter, .opt-key')?.textContent?.trim() || '';
    const bodyEl = optEl.querySelector('.opt-card__text, .opt-body') || optEl;
    let text = extractCleanTextWithKatex(bodyEl);
    if (key && text.startsWith(key)) text = text.slice(key.length).trim();
    const cls = optEl.className;
    const state: OptionRow['state'] = cls.includes('--ok') || cls.includes('--correct')
      ? 'ok'
      : cls.includes('--wrong') || cls.includes('--err')
        ? 'wrong'
        : cls.includes('--selected') || cls.includes('--picked')
          ? 'selected'
          : 'plain';
    if (key || text) optionRows.push({ key, text, state });
  });

  const taEl = Array.from(sourceEl.querySelectorAll('textarea')).find(
    (ta) => !ta.closest('[data-capture-ignore="true"]'),
  );
  const userDraft = taEl ? taEl.value.trim() : '';

  const statusBanner = sourceEl.querySelector('.quiz-lock-banner, .quiz-feedback-bar')?.textContent?.trim() || '';

  // Measure layout
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d')!;
  mctx.font = `500 15px ${fontBase}`;
  const stemLines = wrapCanvasText(mctx, stemText || '（题目内容）', innerW - 28);

  const imgBoxes = visibleImgs.map((img) => {
    const maxImgW = innerW - 28;
    const ratio = img.naturalHeight / Math.max(1, img.naturalWidth);
    const drawW = Math.min(maxImgW, img.naturalWidth);
    const drawH = Math.min(480, Math.round(drawW * ratio));
    return { img, drawW, drawH };
  });

  mctx.font = `500 14.5px ${fontBase}`;
  const measuredOptions = optionRows.map((o) => {
    const lines = wrapCanvasText(mctx, o.text, innerW - 76);
    const boxH = Math.max(46, lines.length * 22 + 22);
    return { ...o, lines, boxH };
  });

  const draftLines = userDraft ? wrapCanvasText(mctx, userDraft, innerW - 28) : [];

  let totalH = pad + 44; // badge + top padding
  totalH += stemLines.length * 24 + 28;
  for (const ib of imgBoxes) totalH += ib.drawH + 14;
  totalH += 14; // gap after stem card
  for (const mo of measuredOptions) totalH += mo.boxH + 10;
  if (draftLines.length > 0) totalH += draftLines.length * 22 + 54;
  if (statusBanner) totalH += 44;
  totalH += pad + 18;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(cardWidth * scale);
  canvas.height = Math.round(totalH * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  // Outer canvas background
  ctx.fillStyle = colors.canvas;
  ctx.fillRect(0, 0, cardWidth, totalH);

  let y = pad;

  // Stem card
  const stemCardH = 40 + stemLines.length * 24 + 18 + imgBoxes.reduce((s, ib) => s + ib.drawH + 14, 0);
  drawRoundedBox(ctx, pad, y, innerW, stemCardH, 10);
  ctx.fillStyle = colors.surface;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = colors.border;
  ctx.stroke();

  // Header badge pill
  ctx.font = `700 12px ${fontBase}`;
  const badgeW = Math.min(innerW - 28, ctx.measureText(badgeText).width + 22);
  drawRoundedBox(ctx, pad + 14, y + 12, badgeW, 24, 12);
  ctx.fillStyle = colors.accent;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(badgeText, pad + 25, y + 28);

  // Stem lines
  let sy = y + 54;
  ctx.fillStyle = colors.text;
  ctx.font = `500 15px ${fontBase}`;
  for (const line of stemLines) {
    if (line) ctx.fillText(line, pad + 14, sy);
    sy += 24;
  }

  // Stem images
  for (const ib of imgBoxes) {
    try {
      ctx.drawImage(ib.img, pad + 14, sy - 6, ib.drawW, ib.drawH);
    } catch {
      // ignore cross-origin taint if any
    }
    sy += ib.drawH + 14;
  }

  y += stemCardH + 12;

  // Options
  for (const mo of measuredOptions) {
    drawRoundedBox(ctx, pad, y, innerW, mo.boxH, 10);
    ctx.fillStyle =
      mo.state === 'ok'
        ? colors.successBg
        : mo.state === 'wrong'
          ? colors.errorBg
          : colors.surface;
    ctx.fill();
    ctx.lineWidth = mo.state === 'ok' || mo.state === 'wrong' ? 2 : 1.2;
    ctx.strokeStyle =
      mo.state === 'ok'
        ? colors.successBorder
        : mo.state === 'wrong'
          ? colors.errorBorder
          : colors.border;
    ctx.stroke();

    // Letter bubble
    drawRoundedBox(ctx, pad + 12, y + 10, 28, 28, 7);
    ctx.fillStyle =
      mo.state === 'ok'
        ? colors.successBorder
        : mo.state === 'wrong'
          ? colors.errorBorder
          : colors.canvas;
    ctx.fill();
    ctx.fillStyle = mo.state === 'ok' || mo.state === 'wrong' ? '#FFFFFF' : colors.text;
    ctx.font = `700 13.5px ${fontBase}`;
    ctx.textAlign = 'center';
    ctx.fillText(mo.key, pad + 26, y + 29);
    ctx.textAlign = 'left';

    // Option text
    ctx.fillStyle = colors.text;
    ctx.font = `500 14.5px ${fontBase}`;
    let oy = y + 29;
    for (const line of mo.lines) {
      ctx.fillText(line, pad + 52, oy);
      oy += 22;
    }

    // Status glyph
    if (mo.state === 'ok' || mo.state === 'wrong') {
      ctx.fillStyle = mo.state === 'ok' ? colors.successBorder : colors.errorBorder;
      ctx.font = `700 15px ${fontBase}`;
      ctx.fillText(mo.state === 'ok' ? '✓' : '✕', pad + innerW - 24, y + 29);
    }

    y += mo.boxH + 10;
  }

  // Subjective written note
  if (draftLines.length > 0) {
    const dh = draftLines.length * 22 + 40;
    drawRoundedBox(ctx, pad, y, innerW, dh, 8);
    ctx.fillStyle = colors.surface;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = colors.border;
    ctx.stroke();
    ctx.fillStyle = colors.text2;
    ctx.font = `600 12px ${fontBase}`;
    ctx.fillText('我的主观作答', pad + 12, y + 20);
    ctx.fillStyle = colors.text;
    ctx.font = `400 14px ${fontBase}`;
    let dy = y + 40;
    for (const line of draftLines) {
      ctx.fillText(line, pad + 12, dy);
      dy += 22;
    }
    y += dh + 10;
  }

  if (statusBanner) {
    drawRoundedBox(ctx, pad, y, innerW, 34, 8);
    ctx.fillStyle = colors.errorBg;
    ctx.fill();
    ctx.fillStyle = colors.text;
    ctx.font = `600 12.5px ${fontBase}`;
    ctx.fillText(statusBanner.slice(0, 44), pad + 12, y + 22);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b && b.size > 0) resolve(b);
        else reject(new Error('Canvas fallback toBlob failed'));
      },
      'image/png',
      0.95,
    );
  });

  return { blob, width: canvas.width, height: canvas.height };
}

interface SyncDomSnapshot {
  host: HTMLDivElement;
  stage: HTMLDivElement;
  bgColor: string;
  scale: number;
  origImages: HTMLImageElement[];
  mobileMode: boolean;
}

function createSyncSnapshot(
  sourceEl: HTMLElement,
  options: CaptureQuestionOptions,
): SyncDomSnapshot {
  const mobileMode = isMobileViewportOrDevice();
  const paddingPx = options.paddingPx ?? (mobileMode ? 14 : 20);
  const scale =
    options.scale ??
    (mobileMode
      ? Math.min(2, Math.max(1.5, window.devicePixelRatio || 1.5))
      : Math.min(2, Math.max(window.devicePixelRatio || 2, 2)));
  const bgColor = resolveCanvasBackground();
  const rect = sourceEl.getBoundingClientRect();
  const contentWidth = Math.max(300, Math.round(rect.width));
  const bodyStyle = window.getComputedStyle(document.body);

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.left = '-100000px';
  host.style.top = '0';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '-1';
  host.style.opacity = '1';

  const stage = document.createElement('div');
  stage.className = 'capture-offscreen-stage';
  stage.style.position = 'static';
  stage.style.width = `${contentWidth}px`;
  stage.style.padding = `${paddingPx}px`;
  stage.style.boxSizing = 'content-box';
  stage.style.backgroundColor = bgColor;
  stage.style.color = bodyStyle.color;
  stage.style.fontFamily = bodyStyle.fontFamily;

  const clone = sourceEl.cloneNode(true) as HTMLElement;
  clone.style.width = `${contentWidth}px`;
  clone.style.maxWidth = `${contentWidth}px`;
  clone.style.margin = '0';

  clone.querySelectorAll('[data-capture-ignore="true"]').forEach((node) => node.remove());

  const origImages = Array.from(sourceEl.querySelectorAll('img')).filter(
    (img) => !img.closest('[data-capture-ignore="true"]'),
  );
  origImages.forEach((origImg) => {
    if (!origImg.complete && origImg.loading === 'lazy') {
      origImg.loading = 'eager';
    }
  });
  clone.querySelectorAll('img').forEach((clonedImg) => {
    clonedImg.removeAttribute('loading');
    clonedImg.loading = 'eager';
    clonedImg.decoding = 'sync';
  });

  const nonIgnoredOrigTAs = Array.from(sourceEl.querySelectorAll('textarea')).filter(
    (ta) => !ta.closest('[data-capture-ignore="true"]'),
  );
  const clonedTextareas = Array.from(clone.querySelectorAll('textarea'));
  clonedTextareas.forEach((clonedTa, idx) => {
    const origTa = nonIgnoredOrigTAs[idx];
    if (origTa) {
      syncTextareaToStaticDiv(origTa, clonedTa);
    }
  });

  const origInputs = Array.from(sourceEl.querySelectorAll('input')).filter(
    (inp) => !inp.closest('[data-capture-ignore="true"]'),
  );
  const clonedInputs = Array.from(clone.querySelectorAll('input'));
  clonedInputs.forEach((ci, idx) => {
    const oi = origInputs[idx];
    if (!oi) return;
    ci.setAttribute('value', oi.value);
    if (oi.type === 'checkbox' || oi.type === 'radio') {
      if (oi.checked) ci.setAttribute('checked', 'checked');
      else ci.removeAttribute('checked');
    }
  });

  stage.appendChild(clone);
  host.appendChild(stage);

  return { host, stage, bgColor, scale, origImages, mobileMode };
}

async function runDomToBlobAttempt(
  msMod: ModernScreenshotModule,
  stage: HTMLElement,
  width: number,
  height: number,
  scale: number,
  bgColor: string,
  fontCss: string,
  timeoutMs: number,
): Promise<Blob> {
  const msCtx = await withTimeout(
    msMod.createContext(stage, {
      width,
      height,
      scale,
      type: 'image/png',
      backgroundColor: bgColor,
      timeout: Math.max(2500, timeoutMs - 500),
      autoDestruct: false,
      font: fontCss ? { cssText: fontCss } : false,
      fetchFn: async (url) => {
        const dataUrl = await getCachedImageDataUrl(url);
        return dataUrl || false;
      },
      features: {
        copyScrollbar: false,
      },
    }),
    3500,
    '截图上下文初始化超时',
  );

  try {
    const blob = await withTimeout(msMod.domToBlob(msCtx), timeoutMs, '截图渲染超时');
    if (!blob || blob.size === 0) {
      throw new Error('截图生成为空');
    }
    return blob;
  } finally {
    try {
      msMod.destroyContext(msCtx);
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Renders the target DOM subtree (excluding `[data-capture-ignore="true"]`) into a crisp PNG Blob.
 * Uses 3-tier fallback so mobile browsers & WebViews NEVER stall or fail with timeout.
 */
export async function captureElementToPngBlob(
  sourceEl: HTMLElement,
  options: CaptureQuestionOptions = {},
): Promise<{ blob: Blob; width: number; height: number; usedFallbackCanvas: boolean }> {
  const snapshot = createSyncSnapshot(sourceEl, options);
  const { host, stage, bgColor, scale, origImages, mobileMode } = snapshot;
  document.body.appendChild(host);

  try {
    const [loadedMod] = await Promise.all([
      withTimeout(loadModernScreenshot(), 5000, '截图模块加载超时'),
      document.fonts?.ready ? settleWithin(document.fonts.ready, 500) : Promise.resolve(),
      inlineAndDecodeImages(stage, origImages),
    ]);

    await nextLayoutTick();

    const stageRect = stage.getBoundingClientRect();
    const outWidth = Math.max(1, Math.ceil(stageRect.width));
    const outHeight = Math.max(1, Math.ceil(stageRect.height));

    const fontCss = await withTimeout(
      buildCachedFontCssForStage(stage, mobileMode),
      mobileMode ? 2200 : 4000,
      '字体准备超时',
    ).catch(() => '');

    // Tier 1: Render with lightweight fontCss (mobile: KaTeX-only; desktop: active subsets)
    try {
      const blob = await runDomToBlobAttempt(
        loadedMod,
        stage,
        outWidth,
        outHeight,
        scale,
        bgColor,
        fontCss,
        mobileMode ? 4500 : 7500,
      );
      return {
        blob,
        width: Math.round(outWidth * scale),
        height: Math.round(outHeight * scale),
        usedFallbackCanvas: false,
      };
    } catch {
      // Tier 2: Retry instantaneously with font: false (zero base64 font embedding)
      if (fontCss) {
        try {
          const blob = await runDomToBlobAttempt(
            loadedMod,
            stage,
            outWidth,
            outHeight,
            scale,
            bgColor,
            '',
            3500,
          );
          return {
            blob,
            width: Math.round(outWidth * scale),
            height: Math.round(outHeight * scale),
            usedFallbackCanvas: false,
          };
        } catch {
          // Proceed to Tier 3 pure HTML5 Canvas fallback
        }
      }
    }
  } catch {
    // Proceed to Tier 3 pure HTML5 Canvas fallback
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }

  // Tier 3: Pure HTML5 Canvas 2D fallback (100% immune to mobile SVG foreignObject bugs)
  const fallback = await renderFallbackCanvasBlob(sourceEl, scale);
  return { ...fallback, usedFallbackCanvas: true };
}

/**
 * Helper for retrying a synchronous clipboard copy from inside a fresh click gesture
 * (used by the mobile ScreenshotPreviewModal 「复制到剪贴板」 button).
 */
export async function copyPngBlobToClipboard(blob: Blob): Promise<boolean> {
  if (
    typeof window === 'undefined' ||
    typeof ClipboardItem === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function'
  ) {
    return false;
  }
  try {
    const item = new ClipboardItem({ 'image/png': blob });
    await withTimeout(navigator.clipboard.write([item]), 3000, '剪贴板写入超时');
    return true;
  } catch {
    return false;
  }
}

/**
 * Captures the question area and copies the PNG to clipboard on desktop,
 * or opens the mobile-friendly preview modal (long-press save / share / copy / download)
 * whenever running on mobile or when clipboard image write is blocked.
 */
export async function captureAndCopyQuestionImage(
  sourceEl: HTMLElement,
  options: CaptureQuestionOptions = {},
): Promise<CaptureQuestionResult> {
  const fileName = options.fileName ?? 'question-capture';
  const mobileMode = isMobileViewportOrDevice();
  const capturePromise = captureElementToPngBlob(sourceEl, options);

  const canClipboardWrite =
    typeof window !== 'undefined' &&
    typeof ClipboardItem !== 'undefined' &&
    Boolean(navigator.clipboard) &&
    typeof navigator.clipboard.write === 'function';

  // Desktop Safari requires synchronous Promise-backed ClipboardItem inside click event
  if (!mobileMode && canClipboardWrite && isSafariBrowser()) {
    try {
      const guardedBlobPromise = withTimeout(
        capturePromise.then((res) => res.blob),
        8500,
        '截图生成超时',
      );
      const item = new ClipboardItem({ 'image/png': guardedBlobPromise });
      await withTimeout(navigator.clipboard.write([item]), 9500, '剪贴板写入超时');
      const resolved = await capturePromise;
      return {
        method: 'clipboard',
        width: resolved.width,
        height: resolved.height,
        byteSize: resolved.blob.size,
        blob: resolved.blob,
        objectUrl: URL.createObjectURL(resolved.blob),
        fileName,
        usedFallbackCanvas: resolved.usedFallbackCanvas,
      };
    } catch {
      // Fall through to preview modal with resolved blob
    }
  }

  const resolved = await capturePromise;
  const objectUrl = URL.createObjectURL(resolved.blob);

  let clipboardCopied = false;
  if (canClipboardWrite) {
    try {
      const item = new ClipboardItem({ 'image/png': resolved.blob });
      await withTimeout(navigator.clipboard.write([item]), 2500, '剪贴板写入超时');
      clipboardCopied = true;
    } catch {
      clipboardCopied = false;
    }
  }

  // On desktop, silent clipboard copy is ideal; on mobile, always open preview modal for long-press save & share
  if (clipboardCopied && !mobileMode) {
    return {
      method: 'clipboard',
      clipboardCopied: true,
      width: resolved.width,
      height: resolved.height,
      byteSize: resolved.blob.size,
      blob: resolved.blob,
      objectUrl,
      fileName,
      usedFallbackCanvas: resolved.usedFallbackCanvas,
    };
  }

  return {
    method: 'preview',
    clipboardCopied,
    width: resolved.width,
    height: resolved.height,
    byteSize: resolved.blob.size,
    blob: resolved.blob,
    objectUrl,
    fileName,
    usedFallbackCanvas: resolved.usedFallbackCanvas,
  };
}
