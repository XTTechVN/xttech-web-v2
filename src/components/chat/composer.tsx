'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Paperclip, SendHorizontal, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { StagedStrip, useStagedFiles } from './composer-staged';
import { ImageEditor } from './image-editor';

const MAX_CHARS = 2000;

interface Props {
  disabled?: boolean;
  disabledReason?: string;
  error?: string;
  /** Gửi thành công thì xóa ô nhập; ném lỗi thì giữ nguyên nội dung để thử lại */
  onSend: (text: string) => Promise<void>;
  /** Có thì hiện nút chọn ảnh/tệp. Tệp chỉ được gửi khi bấm Gửi (sau khi xem trước). Ném lỗi khi gửi tệp lỗi (lỗi hiện ở `error` do nơi gọi đặt); hủy qua `signal` */
  /** Đang sửa một tin: ô nhập có sẵn nội dung cũ, Gửi thành Lưu, Esc hoặc X để hủy. Đổi tin sửa thì đổi `key` của Composer */
  editing?: { initialText: string; onSave: (text: string) => Promise<void>; onCancel: () => void };
  onAttach?: (file: File, options: { onProgress: (percent: number) => void; signal: AbortSignal }) => Promise<void>;
}

const TOOL_BTN =
  'inline-flex size-11 flex-none items-center justify-center rounded-full text-primary transition active:bg-primary/10 disabled:text-slate-400 md:size-10 md:hover:bg-primary/10';

export function Composer({ disabled, disabledReason, error, onSend, onAttach, editing }: Props) {
  const [text, setText] = useState(editing?.initialText ?? '');
  const [sending, setSending] = useState(false);
  const staged = useStagedFiles();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const [editingImage, setEditingImage] = useState<number | null>(null);
  const imageBeingEdited = staged.items.find((s) => s.id === editingImage);

  const pick = (input: HTMLInputElement) => {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length) staged.add(files);
  };

  const grow = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  const hasContent = !!text.trim() || (!editing && staged.items.length > 0);

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
    grow();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ khi vào chế độ sửa (Composer được tạo lại theo `key`)
  }, []);

  const send = async () => {
    const value = text.trim();
    if (!hasContent || sending || disabled) return;
    setSending(true);
    if (editing) {
      try {
        await editing.onSave(value);
        editing.onCancel();
      } catch {
        // lỗi hiện ở dòng `error` do nơi gọi đặt; giữ nội dung để thử lại
      } finally {
        setSending(false);
      }
      return;
    }
    controllerRef.current = new AbortController();
    const { signal } = controllerRef.current;
    try {
      // Ảnh/tệp gửi lần lượt trước, chữ gửi sau cùng; tệp nào lỗi thì dừng, giữ lại phần còn lại để thử lại
      for (const item of staged.items) {
        if (!onAttach) break;
        staged.patch(item.id, { state: 'sending', percent: 0 });
        try {
          await onAttach(item.file, { signal, onProgress: (percent) => staged.patch(item.id, { percent }) });
        } catch {
          staged.patch(item.id, { state: 'idle', percent: 0 });
          if (!signal.aborted) staged.patch(item.id, { state: 'error' });
          return;
        }
        if (signal.aborted) {
          staged.patch(item.id, { state: 'idle', percent: 0 });
          return;
        }
        staged.remove(item.id);
      }
      if (value) {
        await onSend(value);
        setText('');
        if (inputRef.current) inputRef.current.style.height = 'auto';
      }
    } catch {
      // lỗi hiện ở dòng `error` do nơi gọi đặt; giữ nội dung để thử lại
    } finally {
      controllerRef.current = null;
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const removeStaged = (id: number) => {
    const item = staged.items.find((s) => s.id === id);
    if (item?.state === 'sending') controllerRef.current?.abort();
    else staged.remove(id);
  };

  return (
    <div className="flex-none bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 md:rounded-b-block">
      {error && (
        <p role="alert" className="pb-1 text-sm text-red-600">
          {error}
        </p>
      )}
      {staged.error && (
        <p role="alert" className="pb-1 text-sm text-red-600">
          {staged.error}
        </p>
      )}
      {disabled && disabledReason && <p className="pb-1 text-sm text-slate-600">{disabledReason}</p>}
      {editing ? (
        <div className="mb-2 flex items-center gap-2 rounded-control bg-slate-100 py-1 pl-3 pr-1 text-sm text-slate-700" role="status">
          <span className="min-w-0 flex-1 truncate">Đang sửa tin nhắn</span>
          <button type="button" onClick={editing.onCancel} aria-label="Hủy sửa" className="inline-flex size-9 flex-none items-center justify-center rounded-full active:bg-slate-200 md:hover:bg-slate-200">
            <X size={16} />
          </button>
        </div>
      ) : (
        <StagedStrip items={staged.items} onRemove={removeStaged} onEdit={setEditingImage} />
      )}
      <div className="flex items-end gap-1">
        {onAttach && !editing && (
          <>
            <input ref={imageRef} type="file" accept="image/*" multiple hidden tabIndex={-1} onChange={(e) => pick(e.target)} />
            <input ref={fileRef} type="file" multiple hidden tabIndex={-1} onChange={(e) => pick(e.target)} />
            <button type="button" onClick={() => imageRef.current?.click()} disabled={disabled || sending} aria-label="Chọn ảnh" title="Chọn ảnh" className={TOOL_BTN}>
              <ImagePlus size={22} />
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} disabled={disabled || sending} aria-label="Chọn tệp" title="Chọn tệp (tối đa 50MB)" className={TOOL_BTN}>
              <Paperclip size={22} />
            </button>
          </>
        )}
        <textarea
          ref={inputRef}
          value={text}
          rows={1}
          maxLength={MAX_CHARS}
          disabled={disabled}
          aria-label="Nhập tin nhắn"
          placeholder="Aa"
          onChange={(e) => {
            setText(e.target.value);
            if (staged.error) staged.clearError();
            grow();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            } else if (e.key === 'Escape' && editing) editing.onCancel();
          }}
          className="max-h-30 min-h-11 min-w-0 flex-1 resize-none rounded-[22px] bg-slate-100 px-4 py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:ring-1 focus:ring-primary/30 disabled:opacity-60 md:min-h-10 md:py-2 md:text-sm"
        />
        <button
          type="button"
          onClick={send}
          disabled={disabled || sending || !hasContent}
          aria-label={editing ? 'Lưu' : 'Gửi'}
          className={cn(TOOL_BTN, sending && 'animate-pulse')}
        >
          <SendHorizontal size={22} />
        </button>
      </div>
      {imageBeingEdited && (
        <ImageEditor
          key={imageBeingEdited.id}
          file={imageBeingEdited.file}
          onCancel={() => setEditingImage(null)}
          onDone={(edited) => {
            staged.replace(imageBeingEdited.id, edited);
            setEditingImage(null);
          }}
        />
      )}
    </div>
  );
}
