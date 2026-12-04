import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Hand,
  Maximize2,
  Minimize2,
  MousePointerClick,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface Props {
  src: string;
  alt: string;
  downloadName: string;
  title: string;
  subtitle?: string;
}

const MIN_SCALE = 0.6;
const MAX_SCALE = 4.5;

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

export function InteractiveMindMapStage({ src, alt, downloadName, title, subtitle }: Props) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [wheelZoomEnabled, setWheelZoomEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, pointerId: -1, startX: 0, startY: 0, origX: 0, origY: 0 });

  // Multi-touch pinch state
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null);

  // Reset transform when switching mindmap image
  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [src]);

  // ESC exits fullscreen & lock body scroll when fullscreen
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  const resetView = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const zoomAtPoint = useCallback(
    (nextScaleRaw: number, clientX?: number, clientY?: number) => {
      const nextScale = Number(clamp(nextScaleRaw, MIN_SCALE, MAX_SCALE).toFixed(3));
      const el = stageRef.current;
      if (!el || clientX === undefined || clientY === undefined) {
        setScale(nextScale);
        if (nextScale <= 1.02) setOffset({ x: 0, y: 0 });
        return;
      }
      const rect = el.getBoundingClientRect();
      // Pointer relative to stage center
      const px = clientX - (rect.left + rect.width / 2);
      const py = clientY - (rect.top + rect.height / 2);

      setScale((prevScale) => {
        const ratio = nextScale / prevScale;
        setOffset((prev) => {
          if (nextScale <= 1.01) return { x: 0, y: 0 };
          return {
            x: px - (px - prev.x) * ratio,
            y: py - (py - prev.y) * ratio,
          };
        });
        return nextScale;
      });
    },
    [],
  );

  // Attach non-passive wheel listener so e.preventDefault() works smoothly without page jump
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      if (!wheelZoomEnabled && !e.ctrlKey && !e.metaKey && !isFullscreen) {
        return;
      }
      e.preventDefault();
      // Smooth exponential zoom factor feels natural on both trackpads and mouse wheels
      const factor = Math.exp(-e.deltaY * 0.0018);
      setScale((prevScale) => {
        const nextScale = Number(clamp(prevScale * factor, MIN_SCALE, MAX_SCALE).toFixed(3));
        const rect = el.getBoundingClientRect();
        const px = e.clientX - (rect.left + rect.width / 2);
        const py = e.clientY - (rect.top + rect.height / 2);
        const ratio = nextScale / prevScale;
        setOffset((prev) => {
          if (nextScale <= 1.01 && prevScale > 1.01) return { x: 0, y: 0 };
          return {
            x: px - (px - prev.x) * ratio,
            y: py - (py - prev.y) * ratio,
          };
        });
        return nextScale;
      });
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [wheelZoomEnabled, isFullscreen]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = { dist: Math.max(dist, 1), scale };
      dragRef.current.active = false;
      setIsDragging(false);
      return;
    }

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const next = clamp(
        pinchStartRef.current.scale * (dist / pinchStartRef.current.dist),
        MIN_SCALE,
        MAX_SCALE,
      );
      setScale(Number(next.toFixed(3)));
      return;
    }

    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset({
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy,
    });
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
      setIsDragging(false);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (scale > 1.35) {
      resetView();
    } else {
      zoomAtPoint(2.2, e.clientX, e.clientY);
    }
  };

  const toolbar = (
    <div className="mm-toolbar" role="toolbar" aria-label="思维导图缩放与画布控制">
      <div className="mm-toolbar__group">
        <button
          type="button"
          className="btn btn--quiet btn--sm"
          onClick={() => zoomAtPoint(scale - 0.3)}
          aria-label="缩小导图"
          title="缩小"
        >
          <ZoomOut size={14} aria-hidden="true" />
        </button>

        <input
          type="range"
          className="mm-slider"
          min={60}
          max={450}
          step={5}
          value={Math.round(scale * 100)}
          aria-label="动态缩放比例滑块"
          onChange={(e) => {
            const next = Number(e.target.value) / 100;
            zoomAtPoint(next);
          }}
        />

        <span className="mm-zoom-readout num">{Math.round(scale * 100)}%</span>

        <button
          type="button"
          className="btn btn--quiet btn--sm"
          onClick={() => zoomAtPoint(scale + 0.3)}
          aria-label="放大导图"
          title="放大"
        >
          <ZoomIn size={14} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="btn btn--quiet btn--sm"
          onClick={resetView}
          title="重置为 100% 居中"
        >
          <RotateCcw size={13} aria-hidden="true" />
          复位
        </button>
      </div>

      <div className="mm-toolbar__group">
        {!isFullscreen && (
          <button
            type="button"
            className={wheelZoomEnabled ? 'btn btn--accent-outline btn--sm' : 'btn btn--quiet btn--sm'}
            aria-pressed={wheelZoomEnabled}
            onClick={() => setWheelZoomEnabled((v) => !v)}
            title="开启后鼠标在导图区域滚动即可动态缩放；关闭则恢复滚动网页（按住 Ctrl+滚轮仍可缩放）"
          >
            <MousePointerClick size={13} aria-hidden="true" />
            {wheelZoomEnabled ? '滚轮缩放：开' : '滚轮缩放：关'}
          </button>
        )}

        <button
          type="button"
          className="btn btn--primary btn--sm"
          onClick={() => setIsFullscreen((v) => !v)}
        >
          {isFullscreen ? (
            <>
              <Minimize2 size={14} aria-hidden="true" />
              退出全屏 (ESC)
            </>
          ) : (
            <>
              <Maximize2 size={14} aria-hidden="true" />
              全屏放大看细节
            </>
          )}
        </button>

        <a className="btn btn--quiet btn--sm" href={src} download={downloadName}>
          <Download size={14} aria-hidden="true" />
          下载矢量 SVG
        </a>
      </div>
    </div>
  );

  const canvas = (
    <div
      ref={stageRef}
      className={`mm-canvas ${isDragging ? 'mm-canvas--dragging' : ''} ${isFullscreen ? 'mm-canvas--fullscreen' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onDoubleClick={handleDoubleClick}
      role="application"
      aria-label={`${title} 交互画布：支持滚轮缩放、拖拽平移和双击放大`}
    >
      <div
        className="mm-canvas__inner"
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
          transition: isDragging ? 'none' : 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <img
          src={src}
          alt={alt}
          className="mm-svg-img"
          draggable={false}
        />
      </div>

      <div className="mm-hud-hint" aria-hidden="true">
        <Hand size={12} />
        <span>
          {wheelZoomEnabled || isFullscreen
            ? '滚轮定点缩放（60%–450%）· 按住拖拽平移 · 双击放大/复位'
            : '按住拖拽平移 · 双击放大/复位 · Ctrl+滚轮缩放'}
        </span>
      </div>
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="mm-fullscreen-overlay" role="dialog" aria-modal="true" aria-label={`全屏查看：${title}`}>
        <div className="mm-fullscreen-header">
          <div className="mm-fullscreen-title-group">
            <strong className="mm-fullscreen-title">{title}</strong>
            {subtitle && <span className="mm-fullscreen-sub">{subtitle}</span>}
          </div>
          {toolbar}
        </div>
        {canvas}
      </div>
    );
  }

  return (
    <div className="mm-shell">
      {toolbar}
      {canvas}
    </div>
  );
}
