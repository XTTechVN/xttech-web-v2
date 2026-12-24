'use client';

import React from 'react';
import { Badge } from '@/components';
import { QUOTATION_STATUS_MAP } from '@/config';
import type { ProjectQuotationDetail, ProjectQuotationSaveLock } from '@/types';
import { formatCurrency } from '@/utils';

interface SummaryCardProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  valueClass?: string;
}

function SummaryCard({ label, value, hint, valueClass = 'text-slate-800' }: SummaryCardProps) {
  return (
    <div className="bg-white p-3.5 rounded-control border border-slate-200/70">
      <span className="text-xs font-medium text-slate-500 block">{label}</span>
      <div className={`text-base font-semibold mt-1 ${valueClass}`}>{value}</div>
      {hint && <div className="text-xs text-slate-400 mt-0.5">{hint}</div>}
    </div>
  );
}

interface QuotationSummaryCardsProps {
  quotation: ProjectQuotationDetail;
  saveLock?: ProjectQuotationSaveLock;
}

export function QuotationSummaryCards({ quotation, saveLock }: QuotationSummaryCardsProps) {
  const status = QUOTATION_STATUS_MAP[quotation.status];
  // BE lược giá vốn, lãi khi người dùng thiếu quyền xem đủ: ẩn thẻ thay vì hiện 0
  const hasCostData = quotation.totalProfit !== undefined && quotation.workshopPrice !== undefined;

  // Số lần lưu tính theo dự án, gói có giới hạn hiện dạng n/giới hạn
  const savedTimes = saveLock
    ? ` · Đã lưu ${saveLock.saveCount}${saveLock.saveLimit === null ? '' : `/${saveLock.saveLimit}`} lần`
    : '';

  return (
    <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
      <SummaryCard
        label="Báo giá hiện hành"
        value={
          <span className="flex items-center gap-2">
            {quotation.code}
            <Badge variant={status?.variant ?? 'default'} size="sm">
              {status?.label ?? quotation.status}
            </Badge>
          </span>
        }
        hint={`Phiên bản v${quotation.version}${savedTimes}`}
        valueClass="text-primary"
      />
      {hasCostData && (
        <SummaryCard
          label="Chi phí làm ra"
          value={formatCurrency(quotation.workshopPrice)}
          hint="Giá vốn toàn bộ"
        />
      )}
      <SummaryCard
        label="Khách phải trả (đã gồm thuế)"
        value={formatCurrency(quotation.totalAmount)}
        hint="Giá trị dùng để lập hợp đồng"
      />
      {hasCostData && (
        <SummaryCard
          label="Tiền lãi"
          value={`+${formatCurrency(quotation.totalProfit ?? 0)}`}
          hint={
            quotation.effectiveMarginPercent !== undefined
              ? `${quotation.effectiveMarginPercent.toFixed(1)}% trên giá bán`
              : undefined
          }
          valueClass="text-emerald-600"
        />
      )}
    </div>
  );
}
