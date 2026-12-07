'use client';

import { useRef, useState } from 'react';
import { Paperclip, Send, X } from 'lucide-react';
import { Button } from '@/components-remake';
import { CHAT_FILE_MAX_BYTES } from '@/utils/chat-file';

const MAX_CHARS = 2000;

interface Props {
  disabled?: boolean;
  disabledReason?: string;
  error?: string;
  /** Gửi thành công thì xóa ô nhập; ném lỗi thì giữ nguyên nội dung để thử lại */
  onSend: (text: string) => Promise<void>;
  /** Có thì hiện nút đính kèm. Ném lỗi khi gửi tệp lỗi (lỗi hiện ở `error` do nơi gọi đặt); hủy qua `signal` */
  onAttach?: (file: File, options: { onProgress: (percent: number) => void; signal: AbortSignal }) => Promise<void>;
}

type Upload = { name: string; percent: number; controller: AbortController };

export function Composer({ disabled, disabledReason, error, onSend, onAttach }: Props) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [upload, setUpload] = useState<Upload | null>(null);
  const [fileError, setFileError] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const attach = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = '';
    if (!file || !onAttach || upload) return;
    if (file.size > CHAT_FILE_MAX_BYTES) {
      setFileError('Tệp quá lớn, tối đa 50MB.');
      return;
    }
    setFileError('');
    const controller = new AbortController();
    setUpload({ name: file.name, percent: 0, controller });
    try {
      await onAttach(file, { signal: controller.signal, onProgress: (percent) => setUpload((u) => (u ? { ...u, percent } : u)) });
    } catch {
      // lỗi hiện ở dòng `error` do nơi gọi đặt (bấm hủy thì nơi gọi bỏ qua)
    } finally {
      setUpload(null);
    }
  };

  const grow = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  const send = async () => {
    const value = text.trim();
    if (!value || sending || disabled) return;
    setSending(true);
    try {
      await onSend(value);
      setText('');
      if (inputRef.current) inputRef.current.style.height = 'auto';
    } catch {
      // lỗi hiện ở dòng `error` do nơi gọi đặt; giữ nội dung để thử lại
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="flex-none border-t border-slate-200 bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
      {error && (
        <p role="alert" className="pb-1 text-sm text-red-600">
          {error}
        </p>
      )}
      {fileError && (
        <p role="alert" className="pb-1 text-sm text-red-600">
          {fileError}
        </p>
      )}
      {disabled && disabledReason && <p className="pb-1 text-sm text-slate-600">{disabledReason}</p>}
      {upload && (
        <div className="mb-2 flex items-center gap-2 rounded-control bg-slate-100 py-1 pl-3 pr-1" role="status">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-slate-900">{upload.name}</span>
            <span className="mt-1 block h-1 overflow-hidden rounded-full bg-slate-200">
              <span className="block h-full bg-primary transition-[width]" style={{ width: `${upload.percent}%` }} />
            </span>
          </span>
          <button
            type="button"
            onClick={() => upload.controller.abort()}
            aria-label="Hủy gửi tệp"
            className="inline-flex size-11 flex-none items-center justify-center rounded-full text-slate-600 active:bg-slate-200 md:size-9 md:hover:bg-slate-200"
          >
            <X size={18} />
          </button>
        </div>
      )}
      <div className="flex items-end gap-2">
        {onAttach && (
          <>
            <input ref={fileRef} type="file" hidden tabIndex={-1} onChange={(e) => void attach(e.target.files?.[0])} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={disabled || !!upload}
              aria-label="Gửi tệp"
              title="Gửi tệp (tối đa 50MB)"
              className="inline-flex size-11 flex-none items-center justify-center rounded-full text-slate-600 active:bg-slate-100 disabled:opacity-50 md:size-10 md:hover:bg-slate-100"
            >
              <Paperclip size={20} />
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
          placeholder="Nhập tin nhắn"
          onChange={(e) => {
            setText(e.target.value);
            if (fileError) setFileError('');
            grow();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          className="max-h-30 min-h-11 min-w-0 flex-1 resize-none rounded-control border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-primary focus:ring-1 focus:ring-primary/30 disabled:bg-slate-50 md:min-h-10 md:py-2 md:text-sm"
        />
        <Button icon={<Send size={16} />} iconOnly="mobile" onClick={send} loading={sending} disabled={disabled || !text.trim()}>
          Gửi
        </Button>
      </div>
    </div>
  );
}
