/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useEffect, useState } from 'react';
import { BusinessInfoGate } from '@/components/business-info-gate';
import { ChatCallProvider } from '@/components/chat-call';
import { ShareIntake } from '@/components/chat/share-target/share-intake';
import { usePushNotifications } from '@/hooks';
import { useAuthStore } from '@/stores';

export function AuthClientLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { isAuthenticated } = useAuthStore();
  const [hasHydrated, setHasHydrated] = useState(false);
  // Thông báo đẩy công việc và tin nhắn (chỉ app native): đăng ký một lần cho mọi trang của khu vực đã đăng nhập
  usePushNotifications();

  useEffect(() => {
    // Nếu store đã nạp xong từ localStorage
    if (useAuthStore.persist.hasHydrated()) {
      setHasHydrated(true);
    }

    // Lắng nghe sự kiện rehydrate hoàn tất
    const unsubFinish = useAuthStore.persist.onFinishHydration(() => {
      setHasHydrated(true);
    });

    return () => {
      unsubFinish();
    };
  }, []);

  useEffect(() => {
    // Chỉ kiểm tra và chuyển hướng khi đã chắc chắn hoàn tất nạp dữ liệu từ storage
    if (hasHydrated && !isAuthenticated) {
      window.location.replace('/signin');
    }
  }, [hasHydrated, isAuthenticated]);

  // Trong thời gian rehydrate ngắn ban đầu, hiển thị loading nhẹ để tránh chớp màn hình
  if (!hasHydrated || !isAuthenticated) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-gray-50/60">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Cuộc gọi đến + WebSocket chat dùng chung cho mọi trang (chuông reo ngoài /chat, không cúp khi rời /chat)
  return (
    <ChatCallProvider>
      <div className="w-full h-full">{children}</div>
      <BusinessInfoGate />
      <ShareIntake />
    </ChatCallProvider>
  );
}
