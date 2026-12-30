'use client';

import { createContext, useContext } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components-remake';
import { CARD } from './ui';
import type { useInstallApp } from './use-install-app';

// Layout giữ hook từ đầu để không lỡ sự kiện beforeinstallprompt khi chuyển giữa các trang con
export const InstallContext = createContext<ReturnType<typeof useInstallApp> | null>(null);

export function InstallCard() {
  const app = useContext(InstallContext);
  if (!app) return null;
  return (
    <section className={`${CARD} flex flex-col gap-3 p-4 md:flex-row md:items-center`}>
      <span className="grid size-10 flex-none place-items-center rounded-control bg-primary/10 text-primary">
        <Download size={18} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-heading text-sm font-semibold text-slate-900">Cài đặt ứng dụng</h2>
        <p className="text-xs text-slate-500">Tạo lối tắt trên màn hình chính để mở nhanh</p>
      </div>
      <Button onClick={app.install} disabled={app.installed}>
        {app.installed ? 'Đã cài đặt' : 'Cài đặt ngay'}
      </Button>
    </section>
  );
}
