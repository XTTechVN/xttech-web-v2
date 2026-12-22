import { useEffect, useRef, useState } from 'react';
import { firstUrl } from '@/utils/chat-link';
import type { ChatLinkPreview } from '@/types';

export type LoadLinkPreview = (url: string) => Promise<ChatLinkPreview | null>;

const SEND_WAIT_MS = 4000;

/** Thẻ xem trước của link đầu tiên đang gõ. Gõ xong một nhịp mới tải; mỗi link chỉ tải một lần */
export function useLinkPreview(text: string, load?: LoadLinkPreview) {
  const url = load ? firstUrl(text) : null;
  const cache = useRef(new Map<string, Promise<ChatLinkPreview | null>>());
  const [done, setDone] = useState<Record<string, ChatLinkPreview | null>>({});
  const [dismissed, setDismissed] = useState<string | null>(null);
  const active = url && url !== dismissed ? url : null;

  const fetchOnce = (target: string) => {
    let pending = cache.current.get(target);
    if (!pending) {
      pending = load!(target).catch(() => null);
      cache.current.set(target, pending);
      void pending.then((preview) => setDone((map) => ({ ...map, [target]: preview })));
    }
    return pending;
  };

  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => void fetchOnce(active), 600);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ theo link đang gõ
  }, [active]);

  const preview = active ? (done[active] ?? null) : null;

  return {
    /** Link đang có dải xem trước (đang tải hoặc đã có thẻ); tải không được thì null */
    url: active && done[active] !== null ? active : null,
    preview,
    dismiss: () => setDismissed(active),
    reset: () => setDismissed(null),
    /** Lúc bấm Gửi: đợi thẻ tối đa vài giây, chậm quá thì gửi không kèm */
    resolve: async (): Promise<ChatLinkPreview | undefined> => {
      if (!active) return undefined;
      const timeout = new Promise<null>((done) => window.setTimeout(() => done(null), SEND_WAIT_MS));
      return (await Promise.race([fetchOnce(active), timeout])) ?? undefined;
    },
  };
}
