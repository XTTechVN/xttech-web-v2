'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUp, FileText, Loader2, Paperclip, Square, X } from 'lucide-react';
import { ASSISTANT_ATTACHMENT_ACCEPT, ASSISTANT_ATTACHMENT_MAX_COUNT } from '@/config/assistant';
import type { PendingAttachment, useAssistantAttachments } from '@/hooks/use-assistant-attachments';
import type { AssistantThinking } from '@/hooks/use-assistant-thinking';
import type { useDrawingReader } from '@/hooks/use-drawing-reader';
import type { AssistantAttachment } from '@/types';
import { cn } from '@/utils/cn';
import { DrawingCard } from './drawing-card';
import { ThinkingPicker } from './thinking-picker';

const MAX_CHARS = 2000;
// Nút tròn trong thanh công cụ của khung soạn: 44px trên điện thoại, 32px từ 768px
const ROUND_BUTTON =
  'flex size-11 flex-none cursor-pointer items-center justify-center rounded-full outline-none transition focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60 md:size-8';

/** Nội dung đang soạn, do nơi gọi giữ để không mất khi đổi giữa khung chat lớn và khung nhỏ */
export interface ComposerDraft {
  text: string;
  setText: (text: string) => void;
  files: ReturnType<typeof useAssistantAttachments>;
  drawing: ReturnType<typeof useDrawingReader>;
}

interface Props {
  draft: ComposerDraft;
  disabled?: boolean;
  disabledReason?: string;
  error?: string;
  /** Gửi thành công thì xóa ô nhập và tệp; ném lỗi thì giữ nguyên để thử lại */
  onSend: (text: string, attachments: AssistantAttachment[]) => Promise<void>;
  /** Đang nhận câu trả lời: nút Gửi đổi thành nút Dừng, Enter không gửi thêm */
  streaming?: boolean;
  onStop?: () => void;
  thinking: AssistantThinking;
  /** Chỉ báo hạn mức, đứng cạnh nút gửi */
  quota?: ReactNode;
}

function PendingChip({ item, onRemove }: { item: PendingAttachment; onRemove?: () => void }) {
  const failed = item.status === 'error';
  return (
    <li
      className={`relative flex h-14 max-w-48 items-center gap-2 rounded-control border bg-slate-50 pr-7 text-xs ${failed ? 'border-red-300 text-red-700' : 'border-slate-200 text-slate-700'}`}
      title={failed ? item.error : item.name}
    >
      {item.previewUrl ? (
        <img src={item.previewUrl} alt="" className="size-14 flex-none rounded-l-control object-cover" />
      ) : (
        <FileText size={18} className="ml-2 flex-none" aria-hidden />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate">{item.name}</span>
        <span className="block truncate text-slate-500">
          {item.status === 'uploading' && `Đang tải ${item.progress}%`}
          {item.status === 'ready' && 'Sẵn sàng'}
          {failed && item.error}
        </span>
      </span>
      {item.status === 'uploading' && <Loader2 size={14} className="absolute right-7 top-1 animate-spin text-slate-400" aria-hidden />}
      {onRemove && (
        <button
          type="button"
          aria-label={`Bỏ tệp ${item.name}`}
          onClick={onRemove}
          className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full text-slate-500 md:hover:bg-slate-200"
        >
          <X size={14} />
        </button>
      )}
    </li>
  );
}

export function AssistantComposer({ draft, disabled, disabledReason, error, onSend, streaming, onStop, thinking, quota }: Props) {
  const { text, setText, files, drawing } = draft;
  // Đang đọc bản vẽ: khóa chữ và tệp, vì đọc xong sẽ tự gửi rồi xóa ô nhập
  const reading = !!drawing.progress;
  const [sending, setSending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Ô nhập cao theo nội dung, kể cả khi dựng lại với chữ đang soạn dở
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [text]);

  const hasContent = !!text.trim() || files.ready.length > 0 || !!drawing.candidate?.on;
  const canSend = hasContent && !files.isUploading && !disabled && !reading && !drawing.candidate?.checking && !drawing.wrongProject;

  const send = async () => {
    const value = text.trim();
    if (!canSend || sending || streaming) return;
    setSending(true);
    try {
      if (drawing.candidate?.on) {
        if (!(await drawing.run(value, files.ready, onSend))) return;
      } else {
        drawing.clearNotice();
        await onSend(value, files.ready);
      }
      setText('');
      files.reset();
    } catch {
      // lỗi hiện ở dòng `error` do nơi gọi đặt; giữ nội dung và tệp để thử lại
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const pick = (list: FileList | File[] | null) => {
    if (list && list.length && !disabled && !reading) drawing.add(Array.from(list));
  };

  const full = files.items.length >= ASSISTANT_ATTACHMENT_MAX_COUNT;

  return (
    <div
      className="relative flex-none bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2"
      onDragOver={(e) => {
        if (disabled || !e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        pick(e.dataTransfer.files);
      }}
    >
      {error && (
        <p role="alert" className="px-1 pb-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
      {files.notice && (
        <p role="alert" className="px-1 pb-1.5 text-sm text-red-600">
          {files.notice}
        </p>
      )}
      {disabled && disabledReason && <p className="px-1 pb-1.5 text-sm text-slate-600">{disabledReason}</p>}

      <DrawingCard drawing={drawing} />

      {/* Một khung soạn tin: chữ ở trên, công cụ ở dưới */}
      <div
        className={cn(
          'rounded-2xl border shadow-sm transition-colors duration-150 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10',
          dragging ? 'border-primary bg-primary/5' : 'border-slate-200',
          !dragging && (disabled ? 'bg-slate-50' : 'bg-white'),
        )}
      >
        {files.items.length > 0 && (
          <ul className="flex flex-wrap gap-2 px-2.5 pt-2.5" aria-label="Tệp đính kèm">
            {files.items.map((item) => (
              <PendingChip key={item.localId} item={item} onRemove={reading ? undefined : () => files.remove(item.localId)} />
            ))}
          </ul>
        )}
        <input
          ref={fileRef}
          type="file"
          multiple
          hidden
          accept={ASSISTANT_ATTACHMENT_ACCEPT}
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = ''; // chọn lại đúng tệp đó vẫn kích hoạt
          }}
        />
        <textarea
          ref={inputRef}
          value={text}
          rows={1}
          maxLength={MAX_CHARS}
          disabled={disabled}
          readOnly={reading}
          aria-label="Nhập tin nhắn"
          placeholder="Nhập tin nhắn"
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            const pasted = Array.from(e.clipboardData.files);
            if (pasted.length) {
              e.preventDefault(); // dán ảnh chụp màn hình thành tệp đính kèm
              pick(pasted);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          className="block max-h-30 min-h-11 w-full resize-none bg-transparent px-3.5 pb-1 pt-3 text-base leading-6 text-slate-900 outline-none placeholder:text-slate-500 md:text-sm"
        />
        <div className="flex items-center gap-1.5 px-2 pb-2">
          <button
            type="button"
            aria-label="Đính kèm ảnh hoặc tài liệu"
            title={`Đính kèm ảnh hoặc tài liệu (tối đa ${ASSISTANT_ATTACHMENT_MAX_COUNT} tệp)`}
            disabled={disabled || full || reading}
            onClick={() => fileRef.current?.click()}
            className={cn(ROUND_BUTTON, 'text-slate-600 active:bg-slate-100 md:hover:bg-slate-100')}
          >
            <Paperclip size={18} />
          </button>
          <ThinkingPicker thinking={thinking} disabled={disabled || streaming} />
          <div className="ml-auto flex items-center gap-1">
          {quota}
          {streaming && onStop ? (
            <button
              type="button"
              aria-label="Dừng"
              title="Dừng trả lời"
              onClick={onStop}
              className={cn(ROUND_BUTTON, 'border border-slate-200 text-slate-700 active:bg-slate-100 md:hover:bg-slate-50')}
            >
              <Square size={14} className="fill-current" />
            </button>
          ) : (
            <button
              type="button"
              aria-label="Gửi"
              title="Gửi (Enter)"
              onClick={send}
              disabled={!canSend || sending}
              className={cn(
                ROUND_BUTTON,
                canSend ? 'bg-primary text-white active:scale-95 md:hover:bg-primary/90' : 'bg-slate-100 text-slate-400',
              )}
            >
              {sending ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={18} />}
            </button>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
