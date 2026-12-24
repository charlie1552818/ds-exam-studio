/**
 * Capture a question's stem, options, diagrams, and user's own attempt (excluding explanations)
 * as a crisp 2x PNG and write it directly to the system clipboard for instant Ctrl+V pasting.
 *
 * Key reliability guarantees:
 * 1. Synchronously snapshots the DOM before any `await` so rapid question-switching never corrupts capture.
 * 2. Strips `loading="lazy"` on cloned images and converts same-origin rasters via canvas (0 network fetches).
 * 3. Caches only the actually-used `.woff2` font faces in memory (0 repeated font fetches / 0 SW cache thrash).
 * 4. Avoids Chromium's async Promise-backed ClipboardItem IPC deadlock by awaiting the fast (~150-300ms)
 *    Blob first on Chrome/Edge/Firefox and passing a concrete Blob to `navigator.clipboard.write`,
 *    while preserving synchronous Promise-backed ClipboardItem on Safari.
 * 5. Enforces strict upper-bound timeouts on every async step and always destroys modern-screenshot sandboxes.
 */

export interface CaptureQuestionOptions {
  /** Fallback download filename (without .png) when clipboard image write is unavailable */
  fileName?: string;
  /** Padding in CSS px around the captured cards so shadows and rounded corners never clip */
  paddingPx?: number;
  /** Render pixel ratio (default 2 for crisp HiDPI text & KaTeX math) */
  scale?: number;
}

export interface CaptureQuestionResult {
  method: 'clipboard' | 'download';
  width: number;
  height: number;
  byteSize: number;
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

/**
 * Quietly preloads the modern-screenshot chunk (e.g. on button hover/focus)
 * so click-to-clipboard completes in ~150-300 ms with 0 initial bundle overhead.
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

function isSafariBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/i.test(ua);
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
  // Never hang in background/occluded tabs where requestAnimationFrame is paused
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

async function fetchAsDataUrl(url: string, timeoutMs = 4000): Promise<string | null> {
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
    return await withTimeout(blobToDataUrl(blob), 2500, 'dataUrl conversion timeout');
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function getCachedFontDataUrl(url: string): Promise<string | null> {
  let pending = fontDataUrlCache.get(url);
  if (!pending) {
    pending = fetchAsDataUrl(url, 4000).then((dataUrl) => {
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
    pending = fetchAsDataUrl(url, 4500).then((dataUrl) => {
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

async function buildCachedFontCssForStage(stage: HTMLElement): Promise<string> {
  const allEntries = collectStyleSheetFontFaces();
  if (allEntries.length === 0) return '';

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
  const hasKatex = Boolean(stage.querySelector('.katex'));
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

  const blocks = await Promise.all(
    neededEntries.map(async (entry) => {
      const dataUrl = await getCachedFontDataUrl(entry.url);
      if (!dataUrl) return '';
      const fmtClause = entry.format ? ` format('${entry.format}')` : '';
      const rangeClause = entry.unicodeRange ? ` unicode-range: ${entry.unicodeRange};` : '';
      return `@font-face { font-family: ${entry.cssFamily}; font-style: ${entry.style}; font-weight: ${entry.weight}; src: url('${dataUrl}')${fmtClause};${rangeClause} }`;
    }),
  );

  return blocks.filter(Boolean).join('\n');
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

        // Fast zero-network path: reuse already-loaded same-origin raster from the live DOM
        if (!isSvg && origImg && origImg.complete && origImg.naturalWidth > 0) {
          const fastDataUrl = rasterImgToDataUrl(origImg);
          if (fastDataUrl) {
            img.srcset = '';
            img.src = fastDataUrl;
            if (typeof img.decode === 'function') {
              await settleWithin(img.decode(), 800);
            }
            return;
          }
        }

        // Cached fetch path (preserves crisp vector SVG or loads below-the-fold lazy images cleanly)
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
              window.setTimeout(done, 1500);
            });
          }
          if (typeof img.decode === 'function') {
            await settleWithin(img.decode(), 800);
          }
          return;
        }

        // Last resort: wait for the eager image element itself with a tight deadline
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            const done = () => resolve();
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
            window.setTimeout(done, 3000);
          });
        }
        if (typeof img.decode === 'function') {
          await settleWithin(img.decode(), 800);
        }
      } catch {
        // Ignore broken image errors so capture still finishes
      }
    }),
  );
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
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

interface SyncDomSnapshot {
  host: HTMLDivElement;
  stage: HTMLDivElement;
  bgColor: string;
  scale: number;
  origImages: HTMLImageElement[];
}

/**
 * Synchronously clones the target question subtree BEFORE any `await` so
 * subsequent React re-renders or question switches cannot mutate or unmount the target.
 */
function createSyncSnapshot(
  sourceEl: HTMLElement,
  options: CaptureQuestionOptions,
): SyncDomSnapshot {
  const paddingPx = options.paddingPx ?? 20;
  const scale = options.scale ?? Math.min(2, Math.max(window.devicePixelRatio || 2, 2));
  const bgColor = resolveCanvasBackground();
  const rect = sourceEl.getBoundingClientRect();
  const contentWidth = Math.max(320, Math.round(rect.width));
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

  // Strip explicitly ignored UI controls (explanations, reset/peek/rating buttons, keyboard hints)
  clone.querySelectorAll('[data-capture-ignore="true"]').forEach((node) => node.remove());

  // Force all cloned (and unloaded live) images to eager so off-screen lazy images NEVER stall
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

  // Replace textareas with auto-expanded static divs showing the user's complete written answer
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

  // Sync live values of any non-ignored inputs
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

  return { host, stage, bgColor, scale, origImages };
}

/**
 * Renders the target DOM subtree (excluding any `[data-capture-ignore="true"]` nodes)
 * into a padded 2x PNG Blob with zero live UI flicker and strict timeouts.
 */
export async function captureElementToPngBlob(
  sourceEl: HTMLElement,
  options: CaptureQuestionOptions = {},
): Promise<{ blob: Blob; width: number; height: number }> {
  // Take DOM snapshot synchronously before yielding to microtasks/network
  const snapshot = createSyncSnapshot(sourceEl, options);
  const { host, stage, bgColor, scale, origImages } = snapshot;
  document.body.appendChild(host);

  let msMod: ModernScreenshotModule | null = null;
  let msCtx: Awaited<ReturnType<ModernScreenshotModule['createContext']>> | null = null;

  try {
    const [loadedMod] = await Promise.all([
      withTimeout(loadModernScreenshot(), 6000, '截图模块加载超时'),
      document.fonts?.ready ? settleWithin(document.fonts.ready, 700) : Promise.resolve(),
      inlineAndDecodeImages(stage, origImages),
    ]);
    msMod = loadedMod;

    // Allow one layout tick for expanded images & textarea mirrors without hanging in hidden tabs
    await nextLayoutTick();

    const fontCss = await withTimeout(buildCachedFontCssForStage(stage), 5000, '字体准备超时').catch(
      () => '',
    );

    const stageRect = stage.getBoundingClientRect();
    const outWidth = Math.max(1, Math.ceil(stageRect.width));
    const outHeight = Math.max(1, Math.ceil(stageRect.height));

    msCtx = await withTimeout(
      msMod.createContext(stage, {
        width: outWidth,
        height: outHeight,
        scale,
        type: 'image/png',
        backgroundColor: bgColor,
        timeout: 5000,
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
      6000,
      '截图上下文初始化超时',
    );

    const blob = await withTimeout(msMod.domToBlob(msCtx), 9000, '截图渲染超时');

    if (!blob || blob.size === 0) {
      throw new Error('截图生成为空');
    }
    return {
      blob,
      width: Math.round(outWidth * scale),
      height: Math.round(outHeight * scale),
    };
  } finally {
    if (msMod && msCtx) {
      try {
        msMod.destroyContext(msCtx);
      } catch {
        // Ignore cleanup errors
      }
    }
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}

/**
 * Captures the question area and copies the PNG directly to the clipboard.
 *
 * On Chrome / Edge / Firefox: awaits the fast (~150-300 ms) PNG Blob first, then writes
 * a concrete Blob to `navigator.clipboard.write`, completely eliminating Chromium's
 * repeated async Promise-backed ClipboardItem hang/deadlock.
 * On Safari: uses synchronous Promise-backed ClipboardItem inside the click gesture.
 * Always falls back cleanly to PNG download if clipboard image write is blocked or times out.
 */
export async function captureAndCopyQuestionImage(
  sourceEl: HTMLElement,
  options: CaptureQuestionOptions = {},
): Promise<CaptureQuestionResult> {
  const capturePromise = captureElementToPngBlob(sourceEl, options);

  const canClipboardWrite =
    typeof window !== 'undefined' &&
    typeof ClipboardItem !== 'undefined' &&
    Boolean(navigator.clipboard) &&
    typeof navigator.clipboard.write === 'function';

  if (canClipboardWrite && isSafariBrowser()) {
    // Safari requires synchronous ClipboardItem(Promise<Blob>) inside the click event
    try {
      const guardedBlobPromise = withTimeout(
        capturePromise.then((res) => res.blob),
        9000,
        '截图生成超时',
      );
      const item = new ClipboardItem({ 'image/png': guardedBlobPromise });
      await withTimeout(navigator.clipboard.write([item]), 10000, '剪贴板写入超时');
      const resolved = await capturePromise;
      return {
        method: 'clipboard',
        width: resolved.width,
        height: resolved.height,
        byteSize: resolved.blob.size,
      };
    } catch {
      const resolved = await capturePromise;
      triggerBlobDownload(resolved.blob, options.fileName ?? 'question-capture');
      return {
        method: 'download',
        width: resolved.width,
        height: resolved.height,
        byteSize: resolved.blob.size,
      };
    }
  }

  // Chrome / Edge / Firefox: build concrete Blob first (~150-300ms), then write directly
  const resolved = await capturePromise;

  if (canClipboardWrite) {
    try {
      const item = new ClipboardItem({ 'image/png': resolved.blob });
      await withTimeout(navigator.clipboard.write([item]), 3000, '剪贴板写入超时');
      return {
        method: 'clipboard',
        width: resolved.width,
        height: resolved.height,
        byteSize: resolved.blob.size,
      };
    } catch {
      // Clipboard write denied (e.g. unfocused tab, WeChat browser, or timeout) -> download PNG
    }
  }

  triggerBlobDownload(resolved.blob, options.fileName ?? 'question-capture');
  return {
    method: 'download',
    width: resolved.width,
    height: resolved.height,
    byteSize: resolved.blob.size,
  };
}
