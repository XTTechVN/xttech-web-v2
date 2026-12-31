'use client';

import { joinGuestGroupCall, leaveGuestGroupCall } from '@/actions/chat/guest';
import { useGroupCallRoom } from '@/hooks/use-group-call';
import { decryptText, encryptText, toB64 } from '@/utils/chat-crypto';
import type { GuestRoom } from './use-guest-room';

/** Khách gọi hoặc tham gia cuộc trong phòng: vé xin bằng phiên khách, khóa cuộc bọc bằng khóa phòng trên máy */
export function useGuestCall(room: GuestRoom) {
  const { session, error, setError, connect, leave } = useGroupCallRoom();

  /** `video` chỉ có tác dụng khi phòng chưa có cuộc: đang có thì theo loại của cuộc đó */
  const join = (video = false) => {
    const { info, roomKey, sessionToken, groupCall } = room;
    if (!info || !roomKey) return;
    const { conversationId, keyVersion } = info;
    return connect({
      conversationId,
      title: info.roomName || 'Phòng chat',
      video: groupCall?.video ?? video,
      avatars: Object.fromEntries(room.people.flatMap((p) => (p.avatar ? [[p.id, p.avatar]] : []))),
      enter: async () => {
        const fresh = toB64(crypto.getRandomValues(new Uint8Array(32)));
        const wrapped = await encryptText(roomKey, fresh, { conversationId, senderId: `g:${info.guestId}`, keyVersion });
        const joined = await joinGuestGroupCall(sessionToken, { video: groupCall?.video ?? video, keyVersion, ...wrapped });
        const secret = await decryptText(roomKey, joined.nonce, joined.ciphertext, { conversationId, senderId: joined.startedById, keyVersion: joined.keyVersion });
        if (!secret) throw new Error('no-key');
        return { ...joined, secret };
      },
      exit: () => leaveGuestGroupCall(sessionToken),
      changed: room.loadGroupCall,
    });
  };

  return { session, error, setError, join, leave };
}
