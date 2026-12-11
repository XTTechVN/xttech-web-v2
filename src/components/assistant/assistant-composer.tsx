'use client';

import { useRef, useState } from 'react';
import { FileText, Loader2, Paperclip, Send, Square, X } from 'lucide-react';
import { Button } from '@/components-remake';
import { ASSISTANT_ATTACHMENT_ACCEPT, ASSISTANT_ATTACHMENT_MAX_COUNT } from '@/config/assistant';
import { useAssistantAttachments, type PendingAttachment } from '@/hooks/use-assistant-attachments';
import type { AssistantAttachment } from '@/types';

const MAX_CHARS = 2000;

interface Props {
  disabled?: boolean;
  disabledReason?: string;
  error?: string;
  /** Gửi thành công thì xóa ô nhập và tệp; ném lỗi thì giữ nguyên để thử lại */
  onSend: (text: string, attachments: AssistantAttachment[]) => Promise<void>;
  /** Đang nhận câu trả lời: nút Gửi đổi thành nút Dừng, Enter không gửi thêm */
  streaming?: boolean;
  onStop?: () => void;
}

function PendingChip({ item, onRemove }: { item: PendingAttachment; onRemove: () => void }) {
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
      <button
        type="button"
        aria-label={`Bỏ tệp ${item.name}`}
        onClick={onRemove}
        className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full text-slate-500 md:hover:bg-slate-200"
      >
        <X size={14} />
      </button>
    </li>
  );
}

export function AssistantComposer({ disabled, disabledReason, error, onSend, streaming, onStop }: Props) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const files = useAssistantAttachments();

  const grow = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  const hasContent = !!text.trim() || files.ready.length > 0;
  const canSend = hasContent && !files.isUploading && !disabled;

  const send = async () => {
    const value = text.trim();
    if (!canSend || sending || streaming) return;
    setSending(true);
    try {
      await onSend(value, files.ready);
      setText('');
      files.reset();
      if (inputRef.current) inputRef.current.style.height = 'auto';
    } catch {
      // lỗi hiện ở dòng `error` do nơi gọi đặt; giữ nội dung và tệp để thử lại
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const pick = (list: FileList | File[] | null) => {
    if (list && list.length && !disabled) files.add(Array.from(list));
  };

  return (
    <div
      className={`relative flex-none border-t bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 ${dragging ? 'border-primary bg-primary/5' : 'border-slate-200'}`}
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
        <p role="alert" className="pb-1 text-sm text-red-600">
          {error}
        </p>
      )}
      {files.notice && (
        <p role="alert" className="pb-1 text-sm text-red-600">
          {files.notice}
        </p>
      )}
      {disabled && disabledReason && <p className="pb-1 text-sm text-slate-600">{disabledReason}</p>}
      {files.items.length > 0 && (
        <ul className="flex flex-wrap gap-2 pb-2" aria-label="Tệp đính kèm">
          {files.items.map((item) => (
            <PendingChip key={item.localId} item={item} onRemove={() => files.remove(item.localId)} />
          ))}
        </ul>
      )}
      <div className="flex items-end gap-2">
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
        <button
          type="button"
          aria-label="Đính kèm ảnh hoặc tài liệu"
          title={`Đính kèm ảnh hoặc tài liệu (tối đa ${ASSISTANT_ATTACHMENT_MAX_COUNT} tệp)`}
          disabled={disabled || files.items.length >= ASSISTANT_ATTACHMENT_MAX_COUNT}
          onClick={() => fileRef.current?.click()}
          className="flex size-11 flex-none items-center justify-center rounded-control text-slate-600 active:bg-slate-100 disabled:opacity-40 md:size-10 md:hover:bg-slate-100"
        >
          <Paperclip size={18} />
        </button>
        <textarea
          ref={inputRef}
          value={text}
          rows={1}
          maxLength={MAX_CHARS}
          disabled={disabled}
          aria-label="Nhập tin nhắn"
          placeholder="Nhập tin nhắn"
          onChange={(e) => {
            setText(e.target.value);
            grow();
          }}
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
          className="max-h-30 min-h-11 min-w-0 flex-1 resize-none rounded-control border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-primary focus:ring-1 focus:ring-primary/30 disabled:bg-slate-50 md:min-h-10 md:py-2 md:text-sm"
        />
        {streaming && onStop ? (
          <Button variant="outline" icon={<Square size={14} />} iconOnly="mobile" onClick={onStop}>
            Dừng
          </Button>
        ) : (
          <Button icon={<Send size={16} />} iconOnly="mobile" onClick={send} loading={sending} disabled={!canSend}>
            Gửi
          </Button>
        )}
      </div>
    </div>
  );
}
