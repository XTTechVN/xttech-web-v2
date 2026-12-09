'use client';

import { useEffect, useRef, useState } from 'react';
import { Crop, Pencil, RotateCcw, Undo2, X } from 'lucide-react';
import { Button } from '@/components-remake';
import { isTopLayer, popLayer, pushLayer } from '@/components-remake/layers';
import { cn } from '@/utils/cn';
import { canvasToFile, compose, drawStrokes, loadCanvas, type Rect, type Stroke } from '@/utils/chat-image';

interface Props {
  file: File;
  onDone: (edited: File) => void;
  onCancel: () => void;
}

const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#ffffff', '#111827'];
const SIZES = [4, 8, 14]; // px trên màn hình; đổi sang px của ảnh khi vẽ
const MIN_CROP = 40;

type Mode = 'draw' | 'crop';
type Drag = { kind: 'move' | 'nw' | 'ne' | 'sw' | 'se'; startX: number; startY: number; rect: Rect };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Trình sửa ảnh toàn màn hình: Vẽ (bút, màu, cỡ, hoàn tác) và Cắt (kéo khung). Xong thì trả tệp mới, Hủy/Esc thì bỏ
export function ImageEditor({ file, onDone, onCancel }: Props) {
  const [base, setBase] = useState<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<Mode>('draw');
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const [strokeCount, setStrokeCount] = useState(0);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [crop, setCrop] = useState<Rect | null>(null);
  const [busy, setBusy] = useState(false);
  const [cropped, setCropped] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const drag = useRef<Drag | null>(null);
  const original = useRef<HTMLCanvasElement | null>(null);
  const cancelRef = useRef(onCancel);

  useEffect(() => {
    cancelRef.current = onCancel;
  });

  useEffect(() => {
    let alive = true;
    loadCanvas(file)
      .then((c) => {
        if (!alive) return;
        original.current = c;
        setBase(c);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [file]);

  useEffect(() => {
    const id = pushLayer();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && isTopLayer(id) && cancelRef.current();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      popLayer(id);
    };
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStage({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Cỡ hiển thị: vừa khung, không phóng to quá ảnh thật
  const scale = base && stage.w ? Math.min((stage.w - 24) / base.width, (stage.h - 8) / base.height, 1) : 1;
  const view = base ? { w: Math.round(base.width * scale), h: Math.round(base.height * scale) } : { w: 0, h: 0 };

  const redraw = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !base) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);
    drawStrokes(ctx, strokes.current);
  };

  useEffect(redraw);

  const toImage = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };

  const onDrawStart = (e: React.PointerEvent) => {
    if (mode !== 'draw') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    strokes.current.push({ color, size: size / scale, points: [toImage(e)] });
    redraw();
  };
  const onDrawMove = (e: React.PointerEvent) => {
    const current = strokes.current[strokes.current.length - 1];
    if (mode !== 'draw' || !current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    current.points.push(toImage(e));
    redraw();
  };
  const onDrawEnd = (e: React.PointerEvent) => {
    if (mode === 'draw' && e.currentTarget.hasPointerCapture(e.pointerId)) setStrokeCount(strokes.current.length);
  };

  const undo = () => {
    strokes.current.pop();
    setStrokeCount(strokes.current.length);
  };

  const enterMode = (next: Mode) => {
    setMode(next);
    setCrop(next === 'crop' ? { x: 0, y: 0, w: view.w, h: view.h } : null);
  };

  const startCrop = (e: React.PointerEvent, kind: Drag['kind']) => {
    if (!crop) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { kind, startX: e.clientX, startY: e.clientY, rect: crop };
  };
  const moveCrop = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const { x, y, w, h } = d.rect;
    let next: Rect;
    if (d.kind === 'move') next = { x: clamp(x + dx, 0, view.w - w), y: clamp(y + dy, 0, view.h - h), w, h };
    else {
      const left = d.kind.endsWith('w') ? clamp(x + dx, 0, x + w - MIN_CROP) : x;
      const right = d.kind.endsWith('e') ? clamp(x + w + dx, x + MIN_CROP, view.w) : x + w;
      const top = d.kind.startsWith('n') ? clamp(y + dy, 0, y + h - MIN_CROP) : y;
      const bottom = d.kind.startsWith('s') ? clamp(y + h + dy, y + MIN_CROP, view.h) : y + h;
      next = { x: left, y: top, w: right - left, h: bottom - top };
    }
    setCrop(next);
  };

  /** Áp dụng khung cắt: nướng nét vẽ vào ảnh rồi cắt, ảnh mới thành nền */
  const applyCrop = () => {
    if (!base || !crop) return;
    const rect = { x: crop.x / scale, y: crop.y / scale, w: crop.w / scale, h: crop.h / scale };
    setBase(compose(base, strokes.current, rect));
    setCropped(true);
    strokes.current = [];
    setStrokeCount(0);
    setMode('draw');
    setCrop(null);
  };

  const reset = () => {
    strokes.current = [];
    setStrokeCount(0);
    setBase(original.current);
    setCropped(false);
    setMode('draw');
    setCrop(null);
  };

  const finish = async () => {
    if (!base || busy) return;
    setBusy(true);
    try {
      onDone(await canvasToFile(compose(base, strokes.current), file));
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  const edited = strokeCount > 0 || cropped;

  return (
    <div role="dialog" aria-modal="true" aria-label="Chỉnh sửa ảnh" className="fixed inset-0 z-[260] flex flex-col bg-slate-900 font-body text-white">
      <header className="flex flex-none items-center gap-2 px-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <button type="button" onClick={onCancel} aria-label="Hủy chỉnh sửa" className="inline-flex size-11 items-center justify-center rounded-full active:bg-white/10 md:hover:bg-white/10">
          <X size={22} />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-base font-semibold">Chỉnh sửa ảnh</h2>
        <Button onClick={finish} loading={busy} disabled={!base}>
          Xong
        </Button>
      </header>

      <div ref={stageRef} className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3">
        {failed && <p role="alert" className="text-sm text-red-300">Không mở được ảnh này để chỉnh sửa.</p>}
        {base && (
          <div className="relative" style={{ width: view.w, height: view.h }}>
            <canvas
              ref={canvasRef}
              width={base.width}
              height={base.height}
              style={{ width: view.w, height: view.h }}
              className={cn('block touch-none select-none rounded-control bg-slate-800', mode === 'draw' && 'cursor-crosshair')}
              onPointerDown={onDrawStart}
              onPointerMove={onDrawMove}
              onPointerUp={onDrawEnd}
              onPointerCancel={onDrawEnd}
            />
            {mode === 'crop' && crop && (
              <div
                className="absolute cursor-move touch-none border-2 border-white shadow-[0_0_0_9999px_rgba(15,23,42,0.6)]"
                style={{ left: crop.x, top: crop.y, width: crop.w, height: crop.h }}
                onPointerDown={(e) => startCrop(e, 'move')}
                onPointerMove={moveCrop}
                onPointerUp={() => (drag.current = null)}
                onPointerCancel={() => (drag.current = null)}
              >
                {(['nw', 'ne', 'sw', 'se'] as const).map((k) => (
                  <span
                    key={k}
                    onPointerDown={(e) => startCrop(e, k)}
                    onPointerMove={moveCrop}
                    onPointerUp={() => (drag.current = null)}
                    className={cn(
                      'absolute size-6 touch-none rounded-full border-2 border-white bg-primary md:size-4',
                      k[0] === 'n' ? '-top-3 md:-top-2' : '-bottom-3 md:-bottom-2',
                      k[1] === 'w' ? '-left-3 md:-left-2' : '-right-3 md:-right-2',
                      k === 'nw' || k === 'se' ? 'cursor-nwse-resize' : 'cursor-nesw-resize',
                    )}
                  />
                ))}
              </div>
            )}
          </div>
        )}
        {!base && !failed && <p role="status" className="text-sm text-white/70">Đang mở ảnh…</p>}
      </div>

      <footer className="flex-none px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        <div className="flex min-h-12 flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {mode === 'draw' ? (
            <>
              <div className="flex items-center gap-2" role="group" aria-label="Màu bút">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Màu ${c}`}
                    aria-pressed={color === c}
                    onClick={() => setColor(c)}
                    style={{ backgroundColor: c }}
                    className={cn('size-8 rounded-full border-2 transition md:size-7', color === c ? 'scale-110 border-white' : 'border-white/30')}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1" role="group" aria-label="Cỡ bút">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={`Nét ${s}px`}
                    aria-pressed={size === s}
                    onClick={() => setSize(s)}
                    className={cn('inline-flex size-11 items-center justify-center rounded-full md:size-9', size === s ? 'bg-white/20' : 'active:bg-white/10 md:hover:bg-white/10')}
                  >
                    <span className="rounded-full bg-white" style={{ width: s + 2, height: s + 2 }} />
                  </button>
                ))}
              </div>
              <button type="button" onClick={undo} disabled={strokeCount === 0} aria-label="Hoàn tác nét vẽ" className="inline-flex size-11 items-center justify-center rounded-full disabled:opacity-40 active:bg-white/10 md:size-9 md:hover:bg-white/10">
                <Undo2 size={20} />
              </button>
            </>
          ) : (
            <button type="button" onClick={applyCrop} className="inline-flex min-h-11 items-center rounded-control border border-white/40 px-4 text-sm font-medium text-white active:bg-white/10 md:hover:bg-white/10">
              Áp dụng khung cắt
            </button>
          )}
        </div>
        <div className="mt-2 flex items-center justify-center gap-2" role="tablist" aria-label="Công cụ">
          {(
            [
              { id: 'draw', label: 'Vẽ', icon: <Pencil size={18} /> },
              { id: 'crop', label: 'Cắt', icon: <Crop size={18} /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={mode === t.id}
              onClick={() => enterMode(t.id)}
              disabled={!base}
              className={cn('inline-flex min-h-11 items-center gap-2 rounded-control px-4 text-sm font-medium md:min-h-10', mode === t.id ? 'bg-white text-slate-900' : 'active:bg-white/10 md:hover:bg-white/10')}
            >
              {t.icon} {t.label}
            </button>
          ))}
          <button type="button" onClick={reset} disabled={!edited} className="inline-flex min-h-11 items-center gap-2 rounded-control px-4 text-sm disabled:opacity-40 active:bg-white/10 md:min-h-10 md:hover:bg-white/10">
            <RotateCcw size={16} /> Làm lại
          </button>
        </div>
      </footer>
    </div>
  );
}
