'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createMyChatKeys, resetMyChatKeys } from '@/actions/chat';
import { Input } from '@/components';
import { Button } from '@/components-remake';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import { createKeyBundle, unlockPrivateKey } from '@/utils/chat-crypto';
import { saveUnlockedChatKey } from '@/utils/chat-key-storage';
import { CONVERSATIONS_KEY, KEYS_KEY } from '../_utils/chat-cache';
import { CODE_LENGTH, CodeShell, isValidCode, onlyDigits } from './code-shell';

interface Props {
  userId: string;
  /** Đặt lại mã chat (đã quên): tạo khóa mới, các cuộc trò chuyện cũ không còn đọc được */
  reset?: boolean;
  onCancel?: () => void;
}

export function SetupCode({ userId, reset, onCancel }: Props) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const mismatch = confirm.length === CODE_LENGTH && confirm !== code;
  const canSubmit = isValidCode(code) && confirm === code && !busy;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError('');
    try {
      const bundle = await createKeyBundle(code);
      if (reset) await resetMyChatKeys(bundle);
      else await createMyChatKeys(bundle);
      const privateKey = await unlockPrivateKey(bundle, code);
      await saveUnlockedChatKey(userId, bundle.publicKey, privateKey);
      useChatKeysStore.getState().setUnlocked(privateKey, bundle.publicKey);
      queryClient.setQueryData(KEYS_KEY, bundle);
      await queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
    } catch {
      setError('Không đặt được mã chat. Thử lại sau.');
      setBusy(false);
    }
  };

  return (
    <CodeShell
      title={reset ? 'Đặt lại mã chat' : 'Đặt mã chat'}
      description={
        reset
          ? 'Các cuộc trò chuyện cũ của bạn sẽ không đọc được nữa. Tin nhắn mới vẫn dùng được sau khi đặt mã.'
          : 'Mã gồm 6 chữ số, chỉ mình bạn biết. Quên mã là mất toàn bộ tin nhắn cũ, không ai khôi phục được, kể cả quản trị viên.'
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Input
          label="Mã chat"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={CODE_LENGTH}
          value={code}
          onChange={(e) => setCode(onlyDigits(e.target.value))}
          fullWidth
        />
        <Input
          label="Nhập lại mã chat"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={CODE_LENGTH}
          value={confirm}
          onChange={(e) => setConfirm(onlyDigits(e.target.value))}
          error={mismatch ? 'Hai mã chưa giống nhau' : undefined}
          fullWidth
        />
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <Button type="submit" loading={busy} disabled={!canSubmit}>
          {reset ? 'Đặt lại mã' : 'Đặt mã chat'}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            Quay lại
          </Button>
        )}
      </form>
    </CodeShell>
  );
}
