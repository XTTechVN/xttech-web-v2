'use client';

import { useSyncExternalStore } from 'react';
import { MAX_EXPANDED, useMiniChatStore } from '@/stores/useMiniChatStore';
import { BUBBLE_COLUMN, DOCK_EDGE, MiniChatWindow, WINDOW_STEP } from './mini-chat-window';

const subscribe = (cb: () => void) => {
  window.addEventListener('resize', cb);
  return () => window.removeEventListener('resize', cb);
};
const readWidth = () => window.innerWidth;

/**
 * Các cửa sổ chat nhanh ở góc dưới phải: tối đa 3 cửa sổ mở cạnh nhau (ít hơn nếu màn hình hẹp), cửa sổ thu gọn
 * thành biểu tượng xếp dần lên ở cột sát mép phải. Mở thêm khi đã đủ 3 thì cửa sổ mở lâu nhất tự thu gọn.
 */
export function MiniChatDock() {
  const chats = useMiniChatStore((s) => s.chats);
  const { setMinimized, close } = useMiniChatStore.getState();
  const width = useSyncExternalStore(subscribe, readWidth, () => 1280);
  const room = Math.max(1, Math.min(MAX_EXPANDED, Math.floor((width - DOCK_EDGE * 2 - BUBBLE_COLUMN) / WINDOW_STEP)));

  // Màn hình hẹp hơn số cửa sổ đang mở: các cửa sổ mở lâu nhất hiện như biểu tượng thu gọn (không đổi dữ liệu)
  const expandedIds = chats.filter((c) => !c.minimized).map((c) => c.conversation.id);
  const shownIds = new Set(expandedIds.slice(-room));
  const view = chats.map((c) => ({ chat: c, minimized: !shownIds.has(c.conversation.id) }));
  const hasBubbles = view.some((v) => v.minimized);

  // Cửa sổ mới nhất sát phải nhất; biểu tượng thu gọn xếp từ dưới lên theo thứ tự cũ → mới
  const expanded = view.filter((v) => !v.minimized);
  const collapsed = view.filter((v) => v.minimized);
  return (
    <>
      {view.map(({ chat, minimized }) => {
        const id = chat.conversation.id;
        return (
          <MiniChatWindow
            key={id}
            conversation={chat.conversation}
            minimized={minimized}
            slot={Math.max(0, expanded.length - 1 - expanded.findIndex((v) => v.chat === chat))}
            bubbleSlot={Math.max(0, collapsed.findIndex((v) => v.chat === chat))}
            hasBubbles={hasBubbles}
            onMinimize={() => setMinimized(id, true)}
            onRestore={() => setMinimized(id, false)}
            onClose={() => close(id)}
          />
        );
      })}
    </>
  );
}
