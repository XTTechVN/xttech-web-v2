'use client';

import { useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { Button } from '@/components-remake';
import { IosInstallSheet } from './ios-install-sheet';
import type { useInstallApp } from '@/components/profile/use-install-app';

/** Nhắc khách ghim phòng chat ra màn hình chính; đóng rồi thì thôi, nhớ theo từng phòng trên máy này */
export function GuestInstallBanner({ code, app }: { code: string; app: ReturnType<typeof useInstallApp> }) {
  const key = `xt-guest-install-hidden:${code}`;
  // Chỉ dựng sau khi đã vào phòng (phía trình duyệt) nên đọc localStorage được ngay
  const [hidden, setHidden] = useState(() => window.localStorage.getItem(key) === '1');
  const [guideOpen, setGuideOpen] = useState(false);
  if (hidden || app.installed) return null;
  // iPhone không cho web tự thêm: mở bảng hướng dẫn thay vì hộp thoại cài
  const add = () => {
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) setGuideOpen(true);
    else void app.install();
  };
  return (
    <div className="flex flex-none items-center gap-2 border-b border-slate-200 bg-primary/5 py-1.5 pl-4 pr-2 md:pl-6">
      <Smartphone size={18} strokeWidth={1.5} aria-hidden className="flex-none text-primary" />
      <p className="min-w-0 flex-1 text-xs text-slate-700 md:text-sm">Ghim phòng chat ra màn hình chính. Nhớ giữ link mời.</p>
      <Button variant="ghost" onClick={add}>
        Thêm
      </Button>
      <button
        type="button"
        aria-label="Ẩn nhắc nhở"
        onClick={() => {
          window.localStorage.setItem(key, '1');
          setHidden(true);
        }}
        className="inline-flex size-11 flex-none items-center justify-center rounded-control text-slate-500 active:bg-slate-200 md:size-9 md:hover:bg-slate-100"
      >
        <X size={16} aria-hidden />
      </button>
      <IosInstallSheet isOpen={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
