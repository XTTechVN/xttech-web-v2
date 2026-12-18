import { useEffect, useMemo, useState } from 'react';
import { getChatMessages } from '@/actions/chat';
import { toMessageView } from '@/utils/chat-decrypt';
import { fold } from '@/utils/chat-rich';
import type { ChatConversationView, ChatMessageView } from '@/types';

const PAGE = 50;
/** Trần số trang quét (50 tin mỗi trang): đủ cho cuộc trò chuyện rất dài mà không treo máy */
const MAX_PAGES = 200;

/** Chuỗi để so khớp của một tin: nội dung chữ, tên tệp, mã và tên dự án đính kèm */
const haystack = (m: ChatMessageView): string =>
  fold([m.file ? m.file.name : '', m.text ?? '', m.project ? `${m.project.code} ${m.project.name}` : ''].join(' '));

const searchable = (m: ChatMessageView) => !m.recalledAt && !m.call && m.text !== null;

/**
 * Tìm tin trong cuộc trò chuyện. Nội dung được mã hóa đầu-cuối nên máy chủ không tìm hộ được:
 * máy tải dần toàn bộ lịch sử (mới tới cũ), giải mã rồi tìm tại chỗ. Chỉ quét khi `active` (đã mở ô tìm).
 * Kết quả mới nhất trước; `loaded` là các tin đã có sẵn trong khung chat (tin mới đến sau khi quét xong).
 */
export function useMessageSearch(conversation: ChatConversationView, active: boolean, query: string, loaded: ChatMessageView[]) {
  const [scanned, setScanned] = useState<ChatMessageView[]>([]);
  const [done, setDone] = useState(false);
  const readable = !!conversation.wrappedConvKey;

  useEffect(() => {
    if (!active || !readable || done) return;
    let alive = true;
    (async () => {
      let before: number | undefined;
      for (let page = 0; page < MAX_PAGES && alive; page += 1) {
        const res = await getChatMessages(conversation.id, before, PAGE);
        const views = await Promise.all(res.items.map((m) => toMessageView(conversation, m)));
        if (!alive) return;
        setScanned((cur) => [...cur, ...views.filter(searchable)]);
        before = res.items[res.items.length - 1]?.id;
        if (!res.hasMore || before === undefined) break;
      }
      if (alive) setDone(true);
    })().catch(() => alive && setDone(true));
    return () => {
      alive = false;
    };
    // Quét một lần cho mỗi cuộc trò chuyện (ConversationView được tạo lại theo cuộc); `conversation` đổi tham chiếu liên tục
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, readable, conversation.id, done]);

  const results = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return [];
    const byId = new Map<number, ChatMessageView>();
    for (const m of [...scanned, ...loaded]) if (searchable(m)) byId.set(m.id, m);
    return [...byId.values()].filter((m) => haystack(m).includes(q)).sort((a, b) => b.id - a.id);
  }, [query, scanned, loaded]);

  return { results, scanning: active && readable && !done };
}
