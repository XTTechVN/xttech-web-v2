'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createMyChatKeys, resetMyChatKeys } from '@/actions/chat';
import { Button, CodeInput } from '@/components-remake';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import { createKeyBundle, unlockPrivateKey } from '@/utils/chat-crypto';
import { saveUnlockedChatKey } from '@/utils/chat-key-storage';
import { CONVERSATIONS_KEY, KEYS_KEY } from '../_utils/chat-cache';
import { CODE_LENGTH, CodeShell, isValidCode } from './code-shell';

interface Props {
  userId: string;
  /** Đặt lại mã chat (đã quên): tạo khóa mới, các cuộc trò chuyện cũ không còn đọc được */
  reset?: boolean;
  onCancel?: () => void;
  /** Gọi khi đặt mã xong và khóa đã vào store */
  onDone?: () => void;
}

type Status = 'saving' | 'success' | 'error' | null;

// Giữ màu xanh + dấu check một chút rồi mới mở khung chat
const SUCCESS_HOLD_MS = 800;

export function SetupCode({ userId, reset, onCancel, onDone }: Props) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<Status>(null);

  const busy = status === 'saving' || status === 'success';
  const canSubmit = isValidCode(code) && !busy;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setStatus('saving');
    try {
      const bundle = await createKeyBundle(code);
      if (reset) await resetMyChatKeys(bundle);
      else await createMyChatKeys(bundle);
      const privateKey = await unlockPrivateKey(bundle, code);
      await saveUnlockedChatKey(userId, bundle.publicKey, privateKey);
      setStatus('success');
      setTimeout(() => {
        useChatKeysStore.getState().setUnlocked(privateKey, bundle.publicKey);
        queryClient.setQueryData(KEYS_KEY, bundle);
        void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
        onDone?.();
      }, SUCCESS_HOLD_MS);
    } catch {
      setStatus('error');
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
      done={status === 'success'}
    >
      <form onSubmit={submit} className="flex flex-col gap-3">
        <CodeInput
          label="Mã chat 6 số"
          value={code}
          onChange={(value) => {
            setCode(value);
            if (status === 'error') setStatus(null);
          }}
          length={CODE_LENGTH}
          disabled={busy}
          status={status === 'success' || status === 'error' ? status : undefined}
          autoFocus
        />
        {status === 'error' && <p role="alert" className="text-sm text-red-600">Không đặt được mã chat. Thử lại sau.</p>}
        {status === 'success' && <p role="status" className="sr-only">Đã đặt mã chat</p>}
        <Button type="submit" loading={status === 'saving'} disabled={!canSubmit}>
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
