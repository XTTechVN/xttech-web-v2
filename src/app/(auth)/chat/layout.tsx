'use client';

import { useEffect } from 'react';
import { useMeStore } from '@/stores';
import { useVisualViewport } from './_hooks/use-visual-viewport';

// Giao diện chat toàn màn hình, không dùng sidebar của /app. Layout của /app là nơi tải quyền (/me), nên /chat phải tự tải
// để mở thẳng đường dẫn hoặc tải lại trang vẫn kiểm được quyền.
export default function ChatLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const viewport = useVisualViewport();
  useEffect(() => {
    void useMeStore.getState().load();
  }, []);

  // Cố định theo khung nhìn thật (trừ bàn phím) để mobile bật bàn phím không đẩy cả trang lên
  return (
    <div
      data-chat-font
      style={{
        // Không dùng transition: iOS tự cuộn trang theo bàn phím và bắn `visualViewport.scroll` liên tục, transition chạy chồng lên
        // các giá trị đích đổi từng khung hình sẽ làm màn hình rung/nháy. Đổi tức thì thì bám đúng vị trí thật.
        ...(viewport ? { height: viewport.height, transform: `translateY(${viewport.top}px)` } : {}),
      }}
      className="fixed inset-x-0 top-0 h-dvh w-full overflow-hidden overscroll-none bg-slate-50 font-body [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading"
    >
      {children}
    </div>
  );
}
