'use client';

import { useRef, useState } from 'react';
import { Send, Square } from 'lucide-react';
import { Button } from '@/components-remake';

const MAX_CHARS = 2000;

interface Props {
  disabled?: boolean;
  disabledReason?: string;
  error?: string;
  /** Gửi thành công thì xóa ô nhập; ném lỗi thì giữ nguyên nội dung để thử lại */
  onSend: (text: string) => Promise<void>;
  /** Đang nhận câu trả lời: nút Gửi đổi thành nút Dừng, Enter không gửi thêm */
  streaming?: boolean;
  onStop?: () => void;
}

export function Composer({ disabled, disabledReason, error, onSend, streaming, onStop }: Props) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const grow = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  const send = async () => {
    const value = text.trim();
    if (!value || sending || disabled || streaming) return;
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
      {disabled && disabledReason && <p className="pb-1 text-sm text-slate-600">{disabledReason}</p>}
      <div className="flex items-end gap-2">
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
          <Button icon={<Send size={16} />} iconOnly="mobile" onClick={send} loading={sending} disabled={disabled || !text.trim()}>
            Gửi
          </Button>
        )}
      </div>
    </div>
  );
}
