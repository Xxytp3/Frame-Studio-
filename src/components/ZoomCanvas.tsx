import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

interface Inset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface ZoomCanvasProps {
  /** Frame aspect (width / height). The canvas is fitted inside the stage. */
  aspect: number;
  /** Draws the frame at pixel size (width x height) on a cleared canvas. */
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  /** Free space kept around the canvas for overlay buttons and zoom controls. */
  inset?: Inset;
  /** Overlay content (absolute within the stage). */
  children?: ReactNode;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 8;

/**
 * Interactive HTML5 canvas stage: fits the frame to the viewport, renders at device
 * pixel ratio, and supports drag-to-pan, pinch zoom, wheel zoom and double-tap reset.
 */
export function ZoomCanvas({
  aspect,
  draw,
  inset = { top: 16, right: 16, bottom: 16, left: 16 },
  children,
}: ZoomCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);
  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  // Measure the stage
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const availW = Math.max(0, box.w - inset.left - inset.right);
  const availH = Math.max(0, box.h - inset.top - inset.bottom);
  let dispW = availW;
  let dispH = dispW / safeAspect;
  if (dispH > availH) {
    dispH = availH;
    dispW = dispH * safeAspect;
  }
  const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2.5);

  const clampPan = useCallback(
    (p: { x: number; y: number }, z: number) => {
      if (z <= 1.001) return { x: 0, y: 0 };
      const maxX = (dispW * (z - 1)) / 2 + 24;
      const maxY = (dispH * (z - 1)) / 2 + 24;
      return {
        x: Math.max(-maxX, Math.min(maxX, p.x)),
        y: Math.max(-maxY, Math.min(maxY, p.y)),
      };
    },
    [dispW, dispH],
  );
  const clampPanRef = useRef(clampPan);
  clampPanRef.current = clampPan;

  // Reset view when the frame shape changes (new template / aspect / grid)
  useEffect(() => {
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [aspect]);

  // Keep pan inside bounds when the stage resizes
  useEffect(() => {
    setPan((p) => clampPan(p, zoomRef.current));
  }, [dispW, dispH, clampPan]);

  // Draw the frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || dispW < 4 || dispH < 4) return;
    const pxW = Math.max(2, Math.round(dispW * dpr));
    const pxH = Math.max(2, Math.round(dispH * dpr));
    if (canvas.width !== pxW) canvas.width = pxW;
    if (canvas.height !== pxH) canvas.height = pxH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pxW, pxH);
    draw(ctx, pxW, pxH);
  }, [dispW, dispH, dpr, draw]);

  const applyZoom = useCallback((next: number) => {
    const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
    zoomRef.current = z;
    setZoom(z);
    setPan((p) => {
      const nextPan = z <= 1.001 ? { x: 0, y: 0 } : clampPanRef.current(p, z);
      panRef.current = nextPan;
      return nextPan;
    });
  }, []);

  const resetView = useCallback(() => {
    zoomRef.current = 1;
    const p = { x: 0, y: 0 };
    panRef.current = p;
    setZoom(1);
    setPan(p);
  }, []);

  // Wheel zoom needs a non-passive listener to stop the page from scrolling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      applyZoom(zoomRef.current * factor);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [applyZoom]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture is best effort.
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom: zoomRef.current };
      drag.current = null;
    } else if (pointers.current.size === 1) {
      drag.current = {
        x: e.clientX,
        y: e.clientY,
        panX: panRef.current.x,
        panY: panRef.current.y,
      };
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      applyZoom(pinch.current.zoom * (dist / pinch.current.dist));
      return;
    }

    if (drag.current && zoomRef.current > 1.001) {
      const dx = e.clientX - drag.current.x;
      const dy = e.clientY - drag.current.y;
      const p = clampPanRef.current(
        { x: drag.current.panX + dx, y: drag.current.panY + dy },
        zoomRef.current,
      );
      panRef.current = p;
      setPan(p);
    }
  };

  const endPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) {
      drag.current = null;
    } else if (pointers.current.size === 1) {
      const [a] = Array.from(pointers.current.values());
      drag.current = { x: a.x, y: a.y, panX: panRef.current.x, panY: panRef.current.y };
    }
  };

  return (
    <div
      ref={containerRef}
      className="no-scrollbar relative min-h-0 flex-1 touch-none select-none overflow-hidden"
      style={{
        background: 'radial-gradient(120% 90% at 50% 30%, #17171C 0%, #0B0B0D 72%)',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onDoubleClick={resetView}
    >
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{
          paddingTop: inset.top,
          paddingRight: inset.right,
          paddingBottom: inset.bottom,
          paddingLeft: inset.left,
        }}
      >
        <div
          className="will-change-transform"
          style={{
            width: dispW,
            height: dispH,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          <canvas
            ref={canvasRef}
            className="block rounded-[3px] shadow-canvas"
            style={{ width: dispW, height: dispH }}
          />
        </div>
      </div>

      {children}

      <div className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-0.5 rounded-full border border-line bg-drawer/90 p-1 backdrop-blur">
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => applyZoom(zoomRef.current / 1.25)}
          disabled={zoom <= MIN_ZOOM + 0.001}
          className="flex h-7 w-7 items-center justify-center rounded-full text-muted active:bg-raised disabled:opacity-35"
        >
          <ZoomOut size={15} />
        </button>
        <span className="w-9 text-center font-mono text-[10px] text-muted">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => applyZoom(zoomRef.current * 1.25)}
          className="flex h-7 w-7 items-center justify-center rounded-full text-muted active:bg-raised"
        >
          <ZoomIn size={15} />
        </button>
        <button
          type="button"
          aria-label="Reset view"
          onClick={resetView}
          className="flex h-7 w-7 items-center justify-center rounded-full text-muted active:bg-raised"
        >
          <RotateCcw size={13} />
        </button>
      </div>
    </div>
  );
}
