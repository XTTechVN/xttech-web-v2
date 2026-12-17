'use client';

import { useEffect } from 'react';
import { useMeStore } from '@/stores';
import { KEYBOARD_SLIDE_MS, useVisualViewport } from './_hooks/use-visual-viewport';

// Giao diện chat toàn màn hình, không dùng sidebar của /app. Layout của /app là nơi tải quyền (/me), nên /chat phải tự tải
// để mở thẳng đường dẫn hoặc tải lại trang vẫn kiểm được quyền.
export default function ChatLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { box: viewport, sliding } = useVisualViewport();
  useEffect(() => {
    void useMeStore.getState().load();
  }, []);

  // Cố định theo khung nhìn thật (trừ bàn phím) để mobile bật bàn phím không đẩy cả trang lên
  return (
    <div
      style={{
        ...(viewport ? { height: viewport.height, transform: `translateY(${viewport.top}px)` } : {}),
        // Bàn phím mở/đóng: khung trượt êm thay vì nhảy một phát (tắt khi người dùng bật giảm chuyển động)
        ...(sliding ? { transition: `height ${KEYBOARD_SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1), transform ${KEYBOARD_SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)` } : {}),
      }}
      className="fixed inset-x-0 top-0 h-dvh w-full motion-reduce:!transition-none overflow-hidden overscroll-none bg-slate-50 font-body [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading"
    >
      {children}
    </div>
  );
}
