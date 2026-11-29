'use client';

import { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/utils/cn';

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 2.5;
const ZOOM_STEP = 0.1;
const ZOOM_BTN =
  'flex size-11 items-center justify-center rounded-full text-slate-700 active:bg-slate-200 disabled:opacity-40 md:size-10 md:hover:bg-slate-100';

// Xem tệp .docx dạng trang giấy: tự thu vừa bề ngang khung, có nút thu phóng.
export function WordViewer({ buffer, fill }: { buffer: ArrayBuffer; fill?: boolean }) {
  const frame = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [pageWidth, setPageWidth] = useState(0);
  const [frameWidth, setFrameWidth] = useState(0);
  /** null = tự vừa bề ngang */
  const [zoom, setZoom] = useState<number | null>(null);

  const head = new Uint8Array(buffer.slice(0, 2));
  const oldFormat = head[0] === 0xd0 && head[1] === 0xcf;
  const message = oldFormat ? 'Tệp Word cũ (.doc) không xem trực tiếp được, hãy tải về máy.' : error;
  const fit = pageWidth && frameWidth ? Math.min(1, frameWidth / pageWidth) : 1;
  const scale = zoom ?? fit;
  const stepZoom = (delta: number) => setZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, scale + delta)));

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setFrameWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (oldFormat) return;
    let live = true;
    const el = box.current;
    import('docx-preview')
      .then(async ({ renderAsync }) => {
        if (!el || !live) return;
        await renderAsync(buffer, el, undefined, { inWrapper: false, breakPages: true, useBase64URL: true });
        if (live) setPageWidth(Math.max(0, ...Array.from(el.querySelectorAll('section'), (page) => page.offsetWidth)));
      })
      .catch(() => live && setError('Không xem trực tiếp được tệp Word này, hãy tải về máy.'));
    return () => {
      live = false;
      if (el) el.innerHTML = '';
    };
  }, [buffer, oldFormat]);

  if (message)
    return (
      <p role="alert" className="p-4 text-sm text-red-600">
        {message}
      </p>
    );

  return (
    <div className={cn('relative flex flex-col bg-slate-100', fill ? 'h-full' : 'h-[70dvh]')}>
      <div ref={frame} className="min-h-0 flex-1 overflow-auto p-3 pb-20 [scrollbar-gutter:stable] md:p-6 md:pb-20">
        <div
          ref={box}
          style={{ zoom: scale }}
          className={cn('mx-auto w-fit [&>section]:mx-auto [&>section]:mb-4 [&>section]:bg-white [&>section]:shadow-md', !pageWidth && 'invisible')}
        />
      </div>
      {!pageWidth ? (
        <p role="status" className="absolute inset-x-0 top-6 text-center text-sm text-slate-500">
          Đang dựng văn bản…
        </p>
      ) : (
        <div
          role="group"
          aria-label="Thu phóng"
          className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center rounded-full border border-slate-200 bg-white shadow-md"
        >
          <button type="button" onClick={() => stepZoom(-ZOOM_STEP)} disabled={scale <= ZOOM_MIN} aria-label="Thu nhỏ" className={ZOOM_BTN}>
            <ZoomOut size={18} />
          </button>
          <button
            type="button"
            onClick={() => setZoom(null)}
            title="Vừa bề ngang"
            aria-label={`Đang ${Math.round(scale * 100)}%, bấm để vừa bề ngang`}
            className="h-11 min-w-14 text-sm tabular-nums text-slate-900 active:bg-slate-200 md:h-10 md:hover:bg-slate-100"
          >
            {Math.round(scale * 100)}%
          </button>
          <button type="button" onClick={() => stepZoom(ZOOM_STEP)} disabled={scale >= ZOOM_MAX} aria-label="Phóng to" className={ZOOM_BTN}>
            <ZoomIn size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
