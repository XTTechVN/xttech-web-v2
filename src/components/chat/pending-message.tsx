'use client';

import { FileText, Play, RotateCcw, X } from 'lucide-react';
import { removeQueuedMessage, retryQueuedMessage, useChatOutboxStore } from '@/stores/useChatOutboxStore';
import type { OutboxItem } from '@/utils/chat-outbox';
import { cn } from '@/utils/cn';

const statusOf = (state: OutboxItem['state'], percent: number): string => (state === 'uploading' ? `Đang gửi ${percent}%` : state === 'sending' ? 'Đang gửi…' : 'Đang chờ gửi');

const OVERLAY_BTN = 'absolute right-1 top-1 inline-flex size-8 items-center justify-center rounded-full bg-slate-900/60 text-white active:bg-slate-900/80 md:hover:bg-slate-900/80';

/** Tin của mình đang gửi nền, vẽ sau tin cuối cùng: hủy được khi chưa tạo tin, lỗi thì gửi lại hoặc bỏ */
export function PendingMessage({ item }: { item: OutboxItem }) {
  const { localId, kind, state, label, previewUrl, error, retryable } = item;
  const percent = useChatOutboxStore((s) => s.progress[localId] ?? 0);
  const failed = state === 'error';
  const cancel = !failed && state !== 'sending' && (
    <button type="button" onClick={() => removeQueuedMessage(localId)} aria-label={`Hủy gửi ${label}`} className={cn(OVERLAY_BTN, kind === 'text' || kind === 'file' ? 'static flex-none bg-transparent text-slate-500 md:hover:bg-slate-900/10' : '')}>
      <X size={16} />
    </button>
  );
  return (
    <div className="mt-1 flex flex-col items-end">
      {kind === 'image' || kind === 'video' ? (
        <div className={cn('relative min-h-16 min-w-24 max-w-[85%] overflow-hidden rounded-block bg-slate-200 md:max-w-[70%]', failed && 'ring-2 ring-red-500')}>
          {previewUrl &&
            (kind === 'video' && previewUrl.startsWith('blob:') ? (
              <video src={previewUrl} muted playsInline preload="metadata" aria-label={label} className="block max-h-64 max-w-full" />
            ) : (
              <img src={previewUrl} alt={label} className="block max-h-64 min-w-24 max-w-full object-contain" />
            ))}
          {kind === 'video' && (
            <span aria-hidden className="absolute inset-0 flex items-center justify-center">
              <Play size={28} className="fill-white text-white drop-shadow" />
            </span>
          )}
          {!failed && (
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-white/50">
              <span className="block h-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
            </span>
          )}
          {cancel}
        </div>
      ) : (
        <div className="flex max-w-[85%] items-center gap-1 rounded-control border border-primary/30 bg-[color-mix(in_srgb,var(--color-primary)_14%,white)] px-3.5 py-2 text-sm text-slate-900 opacity-80 md:max-w-[70%]">
          {kind === 'file' && <FileText size={20} aria-hidden className="mr-1 flex-none text-primary" />}
          <span className={cn('min-w-0', kind === 'file' ? 'truncate' : 'whitespace-pre-wrap leading-[1.35] [overflow-wrap:anywhere]')}>{label}</span>
          {cancel}
        </div>
      )}
      {failed ? (
        <div role="alert" className="flex items-center gap-1 text-xs text-red-600">
          <span>{error}</span>
          {retryable && (
            <button type="button" onClick={() => retryQueuedMessage(localId)} className="inline-flex min-h-9 items-center gap-1 rounded-control px-2 font-medium text-primary active:bg-primary/10">
              <RotateCcw size={13} aria-hidden /> Gửi lại
            </button>
          )}
          <button type="button" onClick={() => removeQueuedMessage(localId)} className="min-h-9 rounded-control px-2 font-medium text-slate-600 active:bg-slate-900/10">
            Bỏ
          </button>
        </div>
      ) : (
        <p className="mt-0.5 pr-1 text-xs tabular-nums text-slate-500">{statusOf(state, percent)}</p>
      )}
    </div>
  );
}
