'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Room } from 'livekit-client';
import { isAxiosError } from 'axios';
import { joinChatGroupCall, leaveChatGroupCall } from '@/actions/chat';
import { getConversationKey } from '@/stores/useChatKeysStore';
import type { ChatConversation } from '@/types';
import { mediaErrorText } from '@/utils/chat-call';
import { decryptText, encryptText, fromB64, toB64 } from '@/utils/chat-crypto';

export interface GroupCallSession {
  conversationId: number;
  title: string;
  video: boolean;
  /** `null` khi đang nối */
  room: Room | null;
  startedAt: number | null;
  /** id thành viên -> đường dẫn ảnh đại diện */
  avatars: Record<string, string>;
}

export const groupCallKey = (conversationId: number) => ['chat', 'group-call', conversationId] as const;

const errorText = (error: unknown): string => {
  const message = isAxiosError(error) ? error.response?.data?.message : null;
  return typeof message === 'string' ? message : 'Không vào được cuộc gọi. Hãy thử lại.';
};

/** Cuộc sắp vào: nhân viên và khách của phòng khách lấy vé, khóa theo hai đường khác nhau */
export interface GroupCallTarget {
  conversationId: number;
  title: string;
  video: boolean;
  avatars: Record<string, string>;
  /** Xin vé vào phòng và giải khóa của cuộc; ném `Error('no-key')` khi máy này không giải được */
  enter: () => Promise<{ url: string; token: string; video: boolean; secret: string }>;
  /** Báo máy chủ đã rời */
  exit: () => Promise<unknown>;
  /** Vừa vào hoặc vừa rời: cập nhật lại trạng thái cuộc gọi của đoạn chat */
  changed: () => unknown;
}

/** Vào / rời một phòng LiveKit, mã hóa đầu cuối bằng khóa riêng của từng cuộc */
export function useGroupCallRoom() {
  const [session, setSession] = useState<GroupCallSession | null>(null);
  const [error, setError] = useState('');
  // Tăng mỗi lần vào / rời: kết quả của lần cũ về trễ thì bỏ
  const attempt = useRef(0);
  const current = useRef<{ target: GroupCallTarget; room: Room | null; worker: Worker | null } | null>(null);

  const leave = useCallback(() => {
    const active = current.current;
    if (!active) return;
    current.current = null;
    attempt.current += 1;
    setSession(null);
    void (async () => {
      await active.room?.disconnect();
      active.worker?.terminate();
      await active.target.exit().catch(() => undefined);
      await active.target.changed();
    })();
  }, []);

  const connect = async (target: GroupCallTarget) => {
    if (current.current) return;
    const mine = ++attempt.current;
    const stale = () => attempt.current !== mine;
    current.current = { target, room: null, worker: null };
    setError('');
    const { conversationId, title, video, avatars } = target;
    const base: GroupCallSession = { conversationId, title, video, avatars, room: null, startedAt: null };
    setSession(base);
    try {
      const joined = await target.enter();
      const lk = await import('livekit-client');
      if (stale()) return;
      if (!lk.isE2EESupported()) throw new Error('unsupported');
      const keyProvider = new lk.ExternalE2EEKeyProvider();
      const worker = new Worker(new URL('livekit-client/e2ee-worker', import.meta.url));
      const room = new lk.Room({ adaptiveStream: true, dynacast: true, encryption: { keyProvider, worker } });
      current.current = { target, room, worker };
      await keyProvider.setKey(fromB64(joined.secret).buffer as ArrayBuffer);
      await room.setE2EEEnabled(true);
      await room.connect(joined.url, joined.token);
      if (stale()) return void room.disconnect();
      // Máy chủ đẩy ra (bị bớt khỏi nhóm, nhóm bị xóa) hoặc mất mạng hẳn
      room.once(lk.RoomEvent.Disconnected, () => {
        if (stale()) return;
        leave();
        setError('Bạn đã rời khỏi cuộc gọi.');
      });
      setSession({ ...base, video: joined.video, room, startedAt: Date.now() });
      void target.changed();
      // Lỗi micro / camera không đẩy ra khỏi cuộc: vẫn nghe và xem được
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
        if (video) await room.localParticipant.setCameraEnabled(true);
      } catch (e) {
        if (!stale()) setError(mediaErrorText(e, video));
      }
    } catch (e) {
      if (stale()) return;
      leave();
      const reason = e instanceof Error ? e.message : '';
      setError(
        reason === 'no-key'
          ? 'Không mở được khóa của nhóm trên máy này.'
          : reason === 'unsupported'
            ? 'Trình duyệt này không hỗ trợ gọi có mã hóa đầu cuối.'
            : errorText(e),
      );
    }
  };

  useEffect(() => leave, [leave]);

  return { session, error, setError, connect, leave };
}

/** Gọi nhóm của nhân viên: khóa cuộc gọi được bọc bằng khóa chung của nhóm */
export function useGroupCall(meId: string) {
  const queryClient = useQueryClient();
  const { session, error, setError, connect, leave } = useGroupCallRoom();

  const join = (conversation: ChatConversation, video: boolean) => {
    const conversationId = conversation.id;
    return connect({
      conversationId,
      title: conversation.name ?? 'Nhóm',
      video,
      avatars: Object.fromEntries(conversation.members.flatMap((m) => (m.avatar ? [[m.id, m.avatar]] : []))),
      enter: async () => {
        const convKey = await getConversationKey(conversation);
        if (!convKey) throw new Error('no-key');
        const fresh = toB64(crypto.getRandomValues(new Uint8Array(32)));
        const wrapped = await encryptText(convKey, fresh, { conversationId, senderId: meId, keyVersion: conversation.keyVersion });
        const joined = await joinChatGroupCall(conversationId, { video, keyVersion: conversation.keyVersion, ...wrapped });
        const secret = await decryptText(convKey, joined.nonce, joined.ciphertext, { conversationId, senderId: joined.startedById, keyVersion: joined.keyVersion });
        if (!secret) throw new Error('no-key');
        return { ...joined, secret };
      },
      exit: () => leaveChatGroupCall(conversationId),
      changed: () => queryClient.invalidateQueries({ queryKey: groupCallKey(conversationId) }),
    });
  };

  return { session, error, setError, join, leave };
}
