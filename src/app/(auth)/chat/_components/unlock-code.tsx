'use client';

import { useState } from 'react';
import { Button, CodeInput } from '@/components-remake';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import { unlockPrivateKey } from '@/utils/chat-crypto';
import { saveUnlockedChatKey } from '@/utils/chat-key-storage';
import type { ChatKeys } from '@/types';
import { CODE_LENGTH, CodeShell, isValidCode } from './code-shell';

interface Props {
  userId: string;
  keys: ChatKeys;
  /** Không truyền thì ẩn liên kết (người không có quyền đặt mã chat) */
  onForgot?: () => void;
}

type Status = 'checking' | 'success' | 'error' | null;

// Giữ màu xanh + dấu check một chút rồi mới mở khung chat; ô đỏ rung xong thì xóa mã để gõ lại
const SUCCESS_HOLD_MS = 800;
const ERROR_CLEAR_MS = 600;

export function UnlockCode({ userId, keys, onForgot }: Props) {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<Status>(null);
  // Đổi key để dựng lại ô nhập: con trỏ về ô đầu sau khi xóa mã sai
  const [attempt, setAttempt] = useState(0);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidCode(code) || status === 'checking' || status === 'success') return;
    setStatus('checking');
    try {
      const privateKey = await unlockPrivateKey(keys, code);
      await saveUnlockedChatKey(userId, keys.publicKey, privateKey);
      setStatus('success');
      setTimeout(() => useChatKeysStore.getState().setUnlocked(privateKey, keys.publicKey), SUCCESS_HOLD_MS);
    } catch {
      setStatus('error');
      setTimeout(() => {
        setCode('');
        setAttempt((n) => n + 1);
      }, ERROR_CLEAR_MS);
    }
  };

  const busy = status === 'checking' || status === 'success';

  return (
    <CodeShell
      title="Nhập mã chat"
      description="Nhập mã 6 chữ số để đọc tin nhắn. Khóa sẽ ở lại trên máy này cho tới khi bạn đăng xuất."
      done={status === 'success'}
    >
      <form onSubmit={submit} className="flex flex-col gap-3">
        <CodeInput
          key={attempt}
          label="Mã chat 6 số"
          value={code}
          onChange={(value) => {
            setCode(value);
            if (status === 'error') setStatus(null);
          }}
          length={CODE_LENGTH}
          disabled={busy}
          masked
          status={status === 'success' || status === 'error' ? status : undefined}
          autoFocus
        />
        {status === 'error' && <p role="alert" className="text-sm text-red-600">Mã chat không đúng</p>}
        {status === 'success' && <p role="status" className="sr-only">Đã mở khóa</p>}
        <Button type="submit" loading={status === 'checking'} disabled={!isValidCode(code) || busy}>
          Mở khóa
        </Button>
        {onForgot && (
          <button type="button" onClick={onForgot} disabled={busy} className="self-center py-2 text-sm text-slate-600 underline-offset-2 md:hover:underline">
            Quên mã chat?
          </button>
        )}
      </form>
    </CodeShell>
  );
}
