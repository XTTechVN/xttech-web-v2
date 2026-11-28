'use client';

import { ExternalLink, Headphones } from 'lucide-react';
import { ZALO_SUPPORT_URL } from '@/config/app';

// Thẻ "Hỗ trợ kỹ thuật" ở chân sidebar: mở nhóm Zalo để góp ý hoặc báo sự cố
export function SupportCard() {
  return (
    <a
      href={ZALO_SUPPORT_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-11 items-center gap-3 rounded-control border border-primary/20 bg-primary/5 px-3 py-2 text-left transition active:bg-primary/10 md:hover:bg-primary/10"
    >
      <Headphones size={18} className="flex-none text-primary" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-slate-900">Hỗ trợ kỹ thuật (Zalo)</span>
        <span className="block text-xs text-slate-600">Góp ý hoặc báo sự cố hệ thống</span>
      </span>
      <ExternalLink size={14} className="flex-none text-slate-400" aria-hidden />
    </a>
  );
}
