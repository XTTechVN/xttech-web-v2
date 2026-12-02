'use client';

import React from 'react';
import { Scale } from 'lucide-react';
import { Button } from '@/components-remake';
import { useCan } from '@/hooks';

interface OpeningBalanceBannerProps {
  onOpenOpeningBalance: () => void;
}

export function OpeningBalanceBanner({
  onOpenOpeningBalance,
}: OpeningBalanceBannerProps) {
  const { can } = useCan();
  return (
    <div className="flex flex-col justify-between gap-4 rounded-block border border-slate-200/80 bg-white p-4 md:flex-row md:items-center md:p-5">
      <div className="flex items-start gap-3">
        <div className="shrink-0 rounded-control bg-primary/5 p-2.5 text-primary">
          <Scale size={20} />
        </div>
        <div>
          <h4 className="text-sm font-bold text-slate-900">
            Thiết lập Số dư Đầu kỳ (Sổ Tài chính Hợp nhất)
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Nhập số dư Nợ/Có ban đầu cho Hệ thống Tài khoản, Quỹ tiền mặt TK 1111, Tài khoản ngân hàng và Công nợ đầu kỳ (131/331) trên 1 Sổ Tài chính duy nhất.
          </p>
        </div>
      </div>
      {(can('finance_setting:manage') || can('finance_voucher:post')) && (
        <div className="flex shrink-0 items-center">
          <Button onClick={onOpenOpeningBalance} icon={<Scale size={16} />} className="flex-1 md:flex-none">
            Thiết lập Số dư đầu kỳ
          </Button>
        </div>
      )}
    </div>
  );
}
