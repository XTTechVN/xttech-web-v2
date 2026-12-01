'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import type { BankAccount } from '@/types';
import { JETPAY_ACTIONS } from './bank.constants';

export interface JetpayBankingBannerProps {
  selectedBank?: BankAccount | null;
  onOpenPreview: (actionTitle: string, bank?: BankAccount | null) => void;
}

export function JetpayBankingBanner({
  selectedBank,
  onOpenPreview,
}: JetpayBankingBannerProps) {
  return (
    <div className="flex flex-col gap-3 rounded-block border border-slate-200/80 bg-white p-4 xl:flex-row xl:items-center xl:justify-between">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary">
            <Sparkles size={16} />
            XTTech JetPay — Open Banking
          </span>
          <Tag tone="amber">Sắp ra mắt / Đang phát triển</Tag>
        </div>
        <p className="text-sm text-slate-600">
          Kết nối trực tiếp ngân hàng doanh nghiệp để tự động đồng bộ sao kê Báo Có / Báo Nợ và duyệt Ủy nhiệm chi trực tuyến.
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {JETPAY_ACTIONS.map((action, idx) => {
          const Icon = action.icon;
          return (
            <Button
              key={action.id}
              variant={idx === 0 ? 'primary' : 'outline'}
              icon={<Icon size={16} />}
              onClick={() => onOpenPreview(action.modalTitle, selectedBank)}
            >
              {action.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
