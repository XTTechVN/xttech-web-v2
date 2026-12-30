'use client';

import { use } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useInstallApp } from '@/components/profile/use-install-app';
import { GuestChat } from './_components/guest-chat';
import { GuestVerify } from './_components/guest-verify';
import { useGuestRoom } from './_hooks/use-guest-room';

export default function GuestChatPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const room = useGuestRoom(code);
  // Gọi ở trang để không lỡ sự kiện cài đặt của trình duyệt trong lúc khách còn nhập OTP
  const app = useInstallApp({ otherHint: 'Mở menu của trình duyệt, chọn "Thêm vào màn hình chính".' });

  if (room.state === 'loading') {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <Loader2 className="animate-spin text-primary" aria-label="Đang tải" />
      </main>
    );
  }
  if (room.state === 'invalid') {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
        <ShieldAlert className="text-amber-500" size={40} aria-hidden />
        <h1 className="text-lg font-semibold text-slate-900">Link không dùng được</h1>
        <p className="text-sm text-slate-600">Link đã hết hạn hoặc bị thu hồi. Hãy nhờ người mời cấp lại link cho bạn.</p>
      </main>
    );
  }
  if (room.state === 'verify' && room.invite) return <GuestVerify invite={room.invite} hasSecret={room.hasSecret} onSendOtp={room.sendOtp} onVerify={room.verify} />;
  return <GuestChat code={code} room={room} app={app} />;
}
