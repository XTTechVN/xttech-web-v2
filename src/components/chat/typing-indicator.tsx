'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useChatSocketEvents } from '@/components/chat-call';
import { AvatarStack, type SeenPerson } from './seen-avatars';

const TYPING_TTL_MS = 5000;

/**
 * Người đang soạn tin trong cuộc này, mới nhất trước. Mỗi tín hiệu giữ 5 giây; tin của người đó tới thì bỏ ngay.
 * Chỉ dùng trong cây có `ChatCallProvider` (khung chat thường và cửa sổ chat nhỏ).
 */
export function useTypingUserIds(conversationId: number, meId: string): string[] {
  const [typers, setTypers] = useState<Record<string, number>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const drop = (key: string) => {
    clearTimeout(timers.current.get(key));
    timers.current.delete(key);
    setTypers((cur) => {
      if (!(key in cur)) return cur;
      const rest = { ...cur };
      delete rest[key];
      return rest;
    });
  };

  useChatSocketEvents(
    (event) => {
      if (event.conversationId !== conversationId) return;
      if (event.type === 'typing' && event.userId !== meId) {
        const key = event.userId;
        clearTimeout(timers.current.get(key));
        timers.current.set(key, setTimeout(() => drop(key), TYPING_TTL_MS));
        setTypers((cur) => ({ ...cur, [key]: Date.now() }));
      } else if (event.type === 'message') {
        drop(event.message.senderId);
      }
    },
    () => undefined,
  );

  useEffect(() => {
    const live = timers.current;
    return () => live.forEach((t) => clearTimeout(t));
  }, []);

  return Object.entries(typers)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}

/** Avatar xếp chồng + ba chấm nhảy nhẹ (không có chữ; tên chỉ cho trình đọc màn hình); trượt vào/ra êm */
export function TypingIndicator({ people }: { people: SeenPerson[] }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {people.length > 0 && (
        <motion.div
          key="typing"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className="overflow-hidden"
          role="status"
        >
          <div className="flex items-center gap-2 px-4 pb-1 pt-0.5 text-xs text-slate-500">
            <AvatarStack people={people} />
            <span className="inline-flex items-end gap-[3px]" aria-hidden>
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="size-1.5 rounded-full bg-slate-400"
                  animate={reduce ? undefined : { y: [0, -3, 0], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
                />
              ))}
            </span>
            <span className="sr-only">{people.map((p) => p.name).join(', ')} đang soạn</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
