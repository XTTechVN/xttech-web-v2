'use client';

import { useEffect } from 'react';
import { useMeStore } from '@/stores';

// Giao diện chat toàn màn hình, không dùng sidebar của /app. Layout của /app là nơi tải quyền (/me), nên /chat phải tự tải
// để mở thẳng đường dẫn hoặc tải lại trang vẫn kiểm được quyền.
export default function ChatLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  useEffect(() => {
    void useMeStore.getState().load();
  }, []);

  return <div className="h-dvh w-full overflow-hidden bg-slate-50 font-body [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">{children}</div>;
}
