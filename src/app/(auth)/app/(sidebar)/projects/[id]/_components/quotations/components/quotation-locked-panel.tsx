'use client';

import React from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { useCan, useIsIosApp } from '@/hooks';
import { cn } from '@/utils';

interface QuotationLockedPanelProps {
  saveCount?: number;
  saveLimit?: number | null;
}

const PRIMARY_LINK =
  'flex h-11 w-full items-center justify-center rounded-control bg-primary px-8 text-sm font-medium text-white transition active:scale-95 active:bg-primary/90 md:h-10 md:w-auto md:min-w-48 md:hover:bg-primary/90';

/** Màn khóa của tab Chi tiết từng bộ cửa và Hồ sơ kỹ thuật cửa; không chứa dữ liệu thật */
export function QuotationLockedPanel({ saveCount, saveLimit }: QuotationLockedPanelProps) {
  const { can } = useCan();
  const canSeeSubscription = can('subscription:read');
  const isIos = useIsIosApp();

  return (
    <section
      aria-labelledby="quotation-locked-title"
      className="flex min-h-[360px] flex-col justify-between gap-6 rounded-block border border-slate-200/80 bg-white p-4 font-body md:min-h-[420px] md:p-6"
    >
      <GhostRows />

      <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Lock size={24} aria-hidden="true" />
        </span>
        <h3 id="quotation-locked-title" className="mt-4 font-heading text-base font-semibold text-slate-900">
          Nội dung đã được khóa
        </h3>

        {!isIos && (
          <div className="mt-5 flex w-full flex-col items-center">
            <Link href="/pricing" className={PRIMARY_LINK}>
              Mở khóa
            </Link>
          </div>
        )}

        <p className="mt-3 text-pretty text-sm leading-relaxed text-slate-600">
          Trang Chi tiết từng bộ cửa và Hồ sơ kỹ thuật cửa bị khóa do báo giá đã được cập nhật quá{' '}
          {saveLimit ?? 'số'} lần.{!isIos && ' Vui lòng nâng cấp gói để mở khóa không giới hạn số lần cập nhật.'}
        </p>
        {!isIos && !canSeeSubscription && (
          <p className="mt-1 text-sm text-slate-600">Liên hệ quản trị viên doanh nghiệp để nâng cấp gói.</p>
        )}

        {!isIos && saveCount !== undefined && !!saveLimit && (
          <p className="mt-3 text-xs tabular-nums text-slate-500">
            Đã lưu {saveCount} lần · Gói free: {saveLimit} lần
          </p>
        )}
      </div>

      <GhostRows reverse />
    </section>
  );
}

// Vài dòng khung mờ tĩnh gợi hình nội dung bị che, cân trên và dưới
function GhostRows({ reverse = false }: { reverse?: boolean }) {
  return (
    <div aria-hidden="true" className={cn('flex flex-col gap-3', reverse && 'flex-col-reverse')}>
      {['opacity-70', 'opacity-40'].map((opacity) => (
        <div key={opacity} className={cn('flex items-center gap-3', opacity)}>
          <span className="size-8 flex-none rounded-control bg-slate-100" />
          <span className="h-3 flex-1 rounded-full bg-slate-100" />
          <span className="h-3 w-16 rounded-full bg-slate-100 md:w-32" />
          <span className="hidden h-3 w-24 rounded-full bg-slate-100 md:block" />
        </div>
      ))}
    </div>
  );
}
