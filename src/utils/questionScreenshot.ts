/**
 * Capture a question's stem, options, diagrams, and user's own attempt (excluding explanations)
 * as a crisp 2x PNG and write it directly to the system clipboard for instant Ctrl+V pasting.
 *
 * Uses dynamic import('modern-screenshot') so initial page load incurs 0 extra bytes,
 * and preserves synchronous user-gesture tokens via Promise-backed ClipboardItem.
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

async function waitForImagesDecoded(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  if (imgs.length === 0) return;
  await Promise.all(
    imgs.map(async (img) => {
      try {
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            const done = () => resolve();
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
            window.setTimeout(done, 4000);
          });
        }
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => undefined);
        }
      } catch {
        // Ignore broken/external image decode errors so capture still proceeds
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

/**
 * Renders the target DOM subtree (excluding any `[data-capture-ignore="true"]` nodes)
 * into a padded 2x PNG Blob with zero live UI flicker.
 */
export async function captureElementToPngBlob(
  sourceEl: HTMLElement,
  options: CaptureQuestionOptions = {},
): Promise<{ blob: Blob; width: number; height: number }> {
  const { domToBlob } = await import('modern-screenshot');
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const paddingPx = options.paddingPx ?? 20;
  const scale = options.scale ?? Math.min(2, Math.max(window.devicePixelRatio || 2, 2));
  const bgColor = resolveCanvasBackground();
  const rect = sourceEl.getBoundingClientRect();
  const contentWidth = Math.max(320, Math.round(rect.width));

  // Build an isolated off-screen host so `stage` itself stays position:static (no negative left offset in clone)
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
  stage.style.color = window.getComputedStyle(document.body).color;
  stage.style.fontFamily = window.getComputedStyle(document.body).fontFamily;

  const clone = sourceEl.cloneNode(true) as HTMLElement;
  clone.style.width = `${contentWidth}px`;
  clone.style.maxWidth = `${contentWidth}px`;
  clone.style.margin = '0';

  // Strip explicitly ignored UI controls (explanations, reset/peek/rating buttons, keyboard hints)
  clone.querySelectorAll('[data-capture-ignore="true"]').forEach((node) => node.remove());

  // Replace textareas with auto-expanded static divs showing the user's complete written answer
  const origTextareas = Array.from(sourceEl.querySelectorAll('textarea'));
  const clonedTextareas = Array.from(clone.querySelectorAll('textarea'));
  const nonIgnoredOrigTAs = origTextareas.filter((ta) => !ta.closest('[data-capture-ignore="true"]'));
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
  document.body.appendChild(host);

  try {
    await waitForImagesDecoded(stage);
    // Allow one animation frame for layout calculation on expanded textarea mirrors
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    const stageRect = stage.getBoundingClientRect();
    const outWidth = Math.max(1, Math.ceil(stageRect.width));
    const outHeight = Math.max(1, Math.ceil(stageRect.height));

    const blob = await domToBlob(stage, {
      width: outWidth,
      height: outHeight,
      scale,
      type: 'image/png',
      backgroundColor: bgColor,
      features: {
        copyScrollbar: false,
      },
    });

    if (!blob || blob.size === 0) {
      throw new Error('截图生成为空');
    }
    return {
      blob,
      width: Math.round(outWidth * scale),
      height: Math.round(outHeight * scale),
    };
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}

/**
 * Captures the question area and copies the PNG directly to the clipboard.
 * Uses Promise-backed ClipboardItem synchronously to keep browser user-gesture activation intact,
 * falling back to resolved-Blob write or PNG file download if clipboard image write is blocked.
 */
export async function captureAndCopyQuestionImage(
  sourceEl: HTMLElement,
  options: CaptureQuestionOptions = {},
): Promise<CaptureQuestionResult> {
  const capturePromise = captureElementToPngBlob(sourceEl, options);
  const blobPromise = capturePromise.then((res) => res.blob);

  const canClipboardWrite =
    typeof window !== 'undefined' &&
    typeof ClipboardItem !== 'undefined' &&
    Boolean(navigator.clipboard) &&
    typeof navigator.clipboard.write === 'function';

  if (canClipboardWrite) {
    try {
      // Modern Chrome / Edge / Safari / Firefox: pass Promise<Blob> synchronously inside click gesture
      const item = new ClipboardItem({ 'image/png': blobPromise });
      await navigator.clipboard.write([item]);
      const resolved = await capturePromise;
      return {
        method: 'clipboard',
        width: resolved.width,
        height: resolved.height,
        byteSize: resolved.blob.size,
      };
    } catch {
      // Secondary try: some older browsers reject Promise<Blob> in ClipboardItem and require resolved Blob
      try {
        const resolved = await capturePromise;
        const item = new ClipboardItem({ 'image/png': resolved.blob });
        await navigator.clipboard.write([item]);
        return {
          method: 'clipboard',
          width: resolved.width,
          height: resolved.height,
          byteSize: resolved.blob.size,
        };
      } catch {
        // Clipboard image write denied / unsupported (e.g., WeChat browser or restricted iframe) -> download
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
  }

  const resolved = await capturePromise;
  triggerBlobDownload(resolved.blob, options.fileName ?? 'question-capture');
  return {
    method: 'download',
    width: resolved.width,
    height: resolved.height,
    byteSize: resolved.blob.size,
  };
}
