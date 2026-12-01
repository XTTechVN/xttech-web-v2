'use client';

import React from 'react';
import { Eye } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP, VOUCHER_STATUS_MAP, VOUCHER_TYPE_MAP } from '@/config/finance';
import type { VoucherSummary } from '@/types';
import { formatCurrency } from '@/utils';

interface EmployeeAdvanceVoucherListProps {
  vouchers: VoucherSummary[];
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function EmployeeAdvanceVoucherList({
  vouchers,
  onOpenVoucherDetail,
}: EmployeeAdvanceVoucherListProps) {
  return (
    <section className="min-w-0 space-y-2">
      <h3 className="text-sm font-bold text-slate-900">
        Chứng từ Tạm ứng / Thanh toán của Nhân viên ({vouchers.length})
      </h3>
      {vouchers.length === 0 ? (
        <p className="rounded-block border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
          Chưa có phiếu thu/chi gắn đối tượng nhân viên.
        </p>
      ) : (
        <ul className="max-h-105 divide-y divide-slate-100 overflow-y-auto rounded-block border border-slate-200/80 bg-white">
          {vouchers.map((v) => {
            const statusMeta = VOUCHER_STATUS_MAP[v.status];
            const typeMeta = VOUCHER_TYPE_MAP[v.voucherType];
            return (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 p-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">{v.voucherNo}</span>
                    <Tag tone={FINANCE_BADGE_TONE_MAP[typeMeta?.variant || 'default']}>
                      {typeMeta?.shortLabel || v.voucherType}
                    </Tag>
                    <Tag tone={FINANCE_BADGE_TONE_MAP[statusMeta?.variant || 'default']}>
                      {statusMeta?.shortLabel || v.status}
                    </Tag>
                  </div>
                  <div className="truncate text-sm text-slate-700">
                    {v.contactName || v.partnerName || 'Nhân viên'} — {v.description}
                  </div>
                  <div className="text-xs text-slate-400">{v.voucherDate.slice(0, 10)}</div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                    {formatCurrency(v.totalAmount)}
                  </span>
                  <Button variant="ghost" icon={<Eye size={16} />} onClick={() => onOpenVoucherDetail(v.id)}>
                    Xem
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
