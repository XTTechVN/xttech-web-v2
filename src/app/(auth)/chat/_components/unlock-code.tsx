'use client';

import { useState } from 'react';
import { Input } from '@/components';
import { Button } from '@/components-remake';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import { unlockPrivateKey } from '@/utils/chat-crypto';
import { saveUnlockedChatKey } from '@/utils/chat-key-storage';
import type { ChatKeys } from '@/types';
import { CODE_LENGTH, CodeShell, isValidCode, onlyDigits } from './code-shell';

interface Props {
  userId: string;
  keys: ChatKeys;
  /** Không truyền thì ẩn liên kết (người không có quyền đặt mã chat) */
  onForgot?: () => void;
}

export function UnlockCode({ userId, keys, onForgot }: Props) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidCode(code) || busy) return;
    setBusy(true);
    setError('');
    try {
      const privateKey = await unlockPrivateKey(keys, code);
      await saveUnlockedChatKey(userId, keys.publicKey, privateKey);
      useChatKeysStore.getState().setUnlocked(privateKey, keys.publicKey);
    } catch {
      setError('Mã chat không đúng');
      setBusy(false);
    }
  };

  return (
    <CodeShell title="Nhập mã chat" description="Nhập mã 6 chữ số để đọc tin nhắn. Khóa sẽ ở lại trên máy này cho tới khi bạn đăng xuất.">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Input
          label="Mã chat"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          maxLength={CODE_LENGTH}
          value={code}
          onChange={(e) => setCode(onlyDigits(e.target.value))}
          error={error || undefined}
          fullWidth
        />
        <Button type="submit" loading={busy} disabled={!isValidCode(code)}>
          Mở khóa
        </Button>
        {onForgot && (
          <button type="button" onClick={onForgot} className="self-center py-2 text-sm text-slate-600 underline-offset-2 md:hover:underline">
            Quên mã chat?
          </button>
        )}
      </form>
    </CodeShell>
  );
}
