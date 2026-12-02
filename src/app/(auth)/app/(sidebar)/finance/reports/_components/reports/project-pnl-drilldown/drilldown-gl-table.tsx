'use client';

import React from 'react';
import { Eye } from 'lucide-react';
import { Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import {
  FINANCE_BADGE_TONE_MAP,
  getTaxDeductibleBadge,
  PROJECT_PNL_COST_BUCKET_LABELS,
  VOUCHER_TYPE_MAP,
} from '@/config/finance';
import type { ProjectPnlDrilldownItem } from '@/types';
import { cn, formatCurrency } from '@/utils';

// Ngày GS, Số CT, TK / TK ĐƯ, Nhóm CP / Khoản mục, Diễn giải (phần còn lại), Thuế, Số tiền
const COLS = ['w-[11%]', 'w-[14%]', 'w-[12%]', 'w-[16%]', '', 'w-[9%]', 'w-[15%]'];

interface DrilldownGlTableProps {
  items: ProjectPnlDrilldownItem[];
  filteredTotal: number;
  overallTotal: number;
  hasSearch: boolean;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function DrilldownGlTable({
  items,
  filteredTotal,
  overallTotal,
  hasSearch,
  onOpenVoucherDetail,
}: DrilldownGlTableProps) {
  const { th, td, num } = LEDGER_CLASS;

  return (
    <LedgerTable caption="Bút toán chứng từ tạo nên chỉ tiêu lãi lỗ công trình" cols={COLS} tableClassName="min-w-[60rem]">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          <th scope="col" className={cn(th, 'whitespace-nowrap')}>Ngày GS</th>
          <th scope="col" className={cn(th, 'whitespace-nowrap')}>Số CT</th>
          <th scope="col" className={cn(th, 'whitespace-nowrap')}>TK / TK ĐƯ</th>
          <th scope="col" className={th}>Nhóm CP / Khoản mục</th>
          <th scope="col" className={th}>Diễn giải &amp; Đối tượng</th>
          <th scope="col" className={cn(th, 'whitespace-nowrap text-center')}>Thuế (B4)</th>
          <th scope="col" className={cn(th, 'whitespace-nowrap text-right')}>Số tiền (VNĐ)</th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {items.length === 0 ? (
          <tr>
            <td colSpan={7} className="p-8 text-center text-slate-500">
              Không có bút toán chứng từ phù hợp.
            </td>
          </tr>
        ) : (
          items.map((item) => {
            const voucherMeta = item.voucherType ? VOUCHER_TYPE_MAP[item.voucherType] : undefined;
            const deductibleMeta = getTaxDeductibleBadge(Boolean(item.isTaxDeductible));
            const bucketLabel = item.costBucket
              ? PROJECT_PNL_COST_BUCKET_LABELS[item.costBucket] || item.costBucket
              : null;
            return (
              <tr key={item.id} className={LEDGER_CLASS.row}>
                <td className={cn(td, 'whitespace-nowrap font-mono')}>{item.entryDate.slice(0, 10)}</td>
                <td className={cn(td, 'whitespace-nowrap')}>
                  {item.voucherId ? (
                    <button
                      type="button"
                      onClick={() => onOpenVoucherDetail(item.voucherId!)}
                      className="inline-flex cursor-pointer items-center gap-1 font-mono font-bold text-primary hover:underline"
                      title="Mở chi tiết chứng từ"
                    >
                      <Eye size={12} />
                      {item.documentNo}
                    </button>
                  ) : (
                    <span className="font-mono font-bold text-slate-900">{item.documentNo}</span>
                  )}
                  {voucherMeta && (
                    <div className="mt-0.5 text-xs text-slate-400">
                      {voucherMeta.shortLabel || voucherMeta.label}
                    </div>
                  )}
                </td>
                <td className={cn(td, 'whitespace-nowrap')}>
                  <div className="flex items-center gap-1 font-mono">
                    <span className="font-bold text-slate-900">{item.accountCode || '--'}</span>
                    <span className="text-slate-400">/</span>
                    <Tag>{item.contraAccountCode || '--'}</Tag>
                  </div>
                  {item.accountName && (
                    <div className="mt-0.5 max-w-40 truncate text-xs text-slate-400" title={item.accountName}>
                      {item.accountName}
                    </div>
                  )}
                </td>
                <td className={td}>
                  {bucketLabel && <div className="font-medium text-slate-800">{bucketLabel}</div>}
                  {item.costItemName && <div className="text-xs text-slate-500">{item.costItemName}</div>}
                  {!bucketLabel && !item.costItemName && <span className="text-slate-400">—</span>}
                </td>
                <td className={cn(td, 'max-w-xs')}>
                  <div className="line-clamp-2 font-medium text-slate-900">{item.description}</div>
                  {item.partnerName && <div className="mt-0.5 text-xs text-slate-500">{item.partnerName}</div>}
                </td>
                <td className={cn(td, 'whitespace-nowrap text-center')}>
                  <Tag tone={FINANCE_BADGE_TONE_MAP[deductibleMeta.variant]}>
                    {deductibleMeta.shortLabel || deductibleMeta.label}
                  </Tag>
                </td>
                <td className={cn(td, num, 'font-bold', item.amount < 0 ? 'text-rose-700' : 'text-slate-900')}>
                  {formatCurrency(item.amount)}
                </td>
              </tr>
            );
          })
        )}
      </tbody>
      <tfoot className={LEDGER_CLASS.foot}>
        <tr>
          <td colSpan={6} className={cn(th, 'text-right')}>
            {hasSearch
              ? `TỔNG THEO BỘ LỌC (${items.length} dòng — Tổng gốc ${formatCurrency(overallTotal)})`
              : `TỔNG CỘNG (${items.length} bút toán)`}
          </td>
          <td className={cn(th, num, 'font-bold')}>{formatCurrency(filteredTotal)}</td>
        </tr>
      </tfoot>
    </LedgerTable>
  );
}
