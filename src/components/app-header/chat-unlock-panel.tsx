'use client';

import { useState } from 'react';
import { Lock, TriangleAlert } from 'lucide-react';
import { Button, CodeInput } from '@/components-remake';
import { CODE_LENGTH, isValidCode, setupChat, unlockChat } from '@/utils/chat-key-flow';
import type { ChatKeys } from '@/types';

interface Props {
  userId: string;
  /** Khóa của mình trên máy chủ; null = chưa đặt mã chat lần nào */
  keys: ChatKeys | null;
  /** Có quyền đặt/đặt lại mã chat (`chat:create`) */
  canSetup: boolean;
  /** Mở khóa hoặc đặt mã xong (khóa đã nằm trong bộ nhớ) */
  onDone: () => void;
}

type Mode = 'unlock' | 'reset';

/**
 * Nhập mã chat ngay trong hộp tin nhắn ở thanh đầu. Mã đúng thì mở khóa; sai thì báo và đề nghị đặt lại,
 * kèm cảnh báo: tin mã hóa đầu cuối nên đặt lại là mất toàn bộ tin cũ, không ai khôi phục được.
 */
export function ChatUnlockPanel({ userId, keys, canSetup, onDone }: Props) {
  const [mode, setMode] = useState<Mode>(keys ? 'unlock' : 'reset');
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  // Đổi key để dựng lại ô nhập: con trỏ về ô đầu sau khi xóa mã sai
  const [attempt, setAttempt] = useState(0);
  const firstTime = !keys;

  const change = (value: string) => {
    setCode(value);
    setWrong(false);
    setFailed(false);
  };
  const switchMode = (next: Mode) => {
    setMode(next);
    change('');
    setAttempt((n) => n + 1);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidCode(code) || busy) return;
    setBusy(true);
    try {
      if (mode === 'unlock' && keys) await unlockChat(userId, keys, code);
      else await setupChat(userId, code, !firstTime);
      onDone();
    } catch {
      if (mode === 'unlock') {
        setWrong(true);
        setCode('');
        setAttempt((n) => n + 1);
      } else setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (!canSetup && (firstTime || mode === 'reset')) return <p className="p-4 text-center text-sm text-slate-600">Bạn chưa được phép nhắn tin.</p>;

  const title = mode === 'unlock' ? 'Nhập mã chat' : firstTime ? 'Đặt mã chat' : 'Đặt lại mã chat';
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <span className="flex size-8 flex-none items-center justify-center rounded-full bg-primary/10 text-primary">
          <Lock size={16} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          <p className="text-xs text-slate-500">
            {mode === 'unlock'
              ? 'Nhập mã 6 số để đọc tin nhắn. Khóa ở lại trên máy này đến khi bạn đăng xuất.'
              : firstTime
                ? 'Mã gồm 6 số, chỉ mình bạn biết.'
                : 'Chọn mã mới gồm 6 số để nhắn tin trở lại.'}
          </p>
        </div>
      </div>
      {mode === 'reset' && (
        <p role="note" className="flex gap-2 rounded-control bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <TriangleAlert size={14} className="mt-0.5 flex-none" aria-hidden />
          <span>
            {firstTime
              ? 'Quên mã là mất toàn bộ tin nhắn, không ai khôi phục được, kể cả quản trị viên.'
              : 'Tin nhắn được mã hóa đầu cuối: đặt lại mã sẽ làm mất toàn bộ tin nhắn cũ của bạn, không ai khôi phục được, kể cả quản trị viên. Chỉ tin nhắn mới đọc được.'}
          </span>
        </p>
      )}
      <CodeInput
        key={attempt}
        label="Mã chat 6 số"
        value={code}
        onChange={change}
        length={CODE_LENGTH}
        disabled={busy}
        masked={mode === 'unlock'}
        status={wrong ? 'error' : undefined}
        autoFocus
      />
      {wrong && (
        <div role="alert" className="flex flex-col gap-2 rounded-control bg-red-50 px-3 py-2 text-xs text-red-700">
          <p className="font-medium">Mã chat không đúng.</p>
          {canSetup && (
            <p>
              Nếu bạn quên mã, phải đặt lại mã chat. Vì tin nhắn mã hóa đầu cuối nên <strong>toàn bộ tin nhắn cũ sẽ bị mất</strong>, không khôi phục được.
            </p>
          )}
        </div>
      )}
      {failed && <p role="alert" className="text-xs text-red-600">Không đặt được mã chat. Thử lại sau.</p>}
      <Button type="submit" loading={busy} disabled={!isValidCode(code) || busy}>
        {mode === 'unlock' ? 'Mở khóa' : firstTime ? 'Đặt mã chat' : 'Đặt lại và bỏ tin cũ'}
      </Button>
      {mode === 'unlock' && wrong && canSetup && (
        <Button variant="outline" onClick={() => switchMode('reset')} disabled={busy}>
          Đặt lại mã chat
        </Button>
      )}
      {mode === 'reset' && !firstTime && (
        <Button variant="ghost" onClick={() => switchMode('unlock')} disabled={busy}>
          Quay lại nhập mã
        </Button>
      )}
    </form>
  );
}
