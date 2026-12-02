'use client';

import React from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { Alert } from '@/components';
import { Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerSummary, LedgerTable } from '@/components/finance/shared';
import { ACCOUNT_CATEGORY_MAP, FINANCE_BADGE_TONE_MAP, getTaxDeductibleBadge } from '@/config/finance';
import type { ClosingPreview } from '@/types';
import { cn, formatCurrency } from '@/utils';
import { TRANSFER_DIRECTION_MAP } from './closing.constants';

interface ClosingPreviewPanelProps {
  preview: ClosingPreview;
  onOpenVoucherDetail: (voucherId: number) => void;
}

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Mã TK, Tên TK (phần còn lại), Loại TK, Chiều kết chuyển, Hợp lệ thuế, Dư Nợ, Dư Có, Số tiền kết chuyển
const COLS = ['w-[9%]', '', 'w-[10%]', 'w-[12%]', 'w-[12%]', 'w-[12%]', 'w-[12%]', 'w-[13%]'];

export function ClosingPreviewPanel({
  preview,
  onOpenVoucherDetail,
}: ClosingPreviewPanelProps) {
  return (
    <div className="space-y-4">
      {preview.hasUnallocatedOverhead && (
        <Alert
          variant="danger"
          title="Chưa phân bổ hết Chi phí sản xuất chung (TK 627 / 154 chung)"
        >
          Tháng {preview.month}/{preview.year} còn số dư chi phí sản xuất chung chưa gắn công trình. Vui lòng chuyển sang mục{' '}
          <strong>Phân bổ chi phí chung (627 / 154)</strong> để phân bổ trước khi thực hiện Kết chuyển 911 → 4212.
        </Alert>
      )}

      {preview.isPeriodLocked && (
        <Alert variant="danger" title="Kỳ kế toán đã bị khóa sổ" icon={<Lock size={16} />}>
          Tháng {preview.month}/{preview.year} đang khóa sổ. Hãy mở khóa ở mục &quot;Khóa kỳ Kế toán&quot; trước khi chạy lại kết chuyển.
        </Alert>
      )}

      {preview.alreadyClosedVoucherId && (
        <Alert variant="warning" title="Kỳ này đã từng kết chuyển trước đó">
          <div className="flex flex-wrap items-center gap-2">
            <span>Chứng từ hiện có:</span>
            <button
              type="button"
              onClick={() => onOpenVoucherDetail(preview.alreadyClosedVoucherId!)}
              className="min-h-11 cursor-pointer font-mono font-bold underline lg:min-h-0"
            >
              {preview.alreadyClosedVoucherNo || `#${preview.alreadyClosedVoucherId}`}
            </button>
            <span>— Nếu chạy lại trong kỳ đang mở, hệ thống sẽ tự hủy và lập bộ kết chuyển mới.</span>
          </div>
        </Alert>
      )}

      <div className="space-y-1.5">
        <LedgerSummary
          className="grid-cols-1 sm:grid-cols-3"
          items={[
            { label: 'Tổng Doanh thu & Thu nhập (511, 515, 711)', value: formatCurrency(preview.revenueTotal), valueClassName: 'text-emerald-700' },
            { label: 'Tổng Chi phí & Giá vốn (632, 641, 642, 811...)', value: formatCurrency(preview.expenseTotal), valueClassName: 'text-rose-700' },
            { label: 'Lãi / Lỗ trước thuế (911 → 4212)', value: formatCurrency(preview.netProfitBeforeTax), valueClassName: 'text-primary' },
          ]}
        />
        {(preview.b4NonDeductibleTotal ?? 0) > 0 && (
          <p className="text-right text-xs text-amber-700">
            Điều chỉnh B4 (CP loại trừ TNDN): {formatCurrency(preview.b4NonDeductibleTotal ?? 0)}
          </p>
        )}
      </div>

      <LedgerTable caption="Xem trước kết chuyển cuối kỳ" cols={COLS} tableClassName="min-w-[72rem]">
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th className={LEDGER_CLASS.th}>Mã TK</th>
            <th className={LEDGER_CLASS.th}>Tên tài khoản</th>
            <th className={LEDGER_CLASS.th}>Loại TK</th>
            <th className={LEDGER_CLASS.th}>Chiều kết chuyển</th>
            <th className={cn(LEDGER_CLASS.th, 'text-center')}>Tính hợp lệ thuế (B4)</th>
            <th className={NUM_TH}>Dư Nợ</th>
            <th className={NUM_TH}>Dư Có</th>
            <th className={NUM_TH}>Số tiền kết chuyển</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {preview.items.length === 0 ? (
            <tr>
              <td colSpan={8} className="p-8 text-center text-slate-500">
                Không có phát sinh tài khoản loại 5, 6, 7, 8 cần kết chuyển trong kỳ này.
              </td>
            </tr>
          ) : (
            preview.items.map((line, idx) => {
              const catMeta = ACCOUNT_CATEGORY_MAP[line.category];
              const dirMeta = TRANSFER_DIRECTION_MAP[line.transferDirection];
              const taxBadge = getTaxDeductibleBadge(line.isTaxDeductible);
              return (
                <tr
                  key={`${line.accountId}-${line.transferDirection}-${line.isTaxDeductible ? 'tax' : 'b4'}-${idx}`}
                  className={LEDGER_CLASS.row}
                >
                  <td className={cn(LEDGER_CLASS.td, 'font-mono font-bold text-slate-900')}>{line.accountCode}</td>
                  <td className={cn(LEDGER_CLASS.td, 'min-w-44 font-medium text-slate-800')}>{line.accountName}</td>
                  <td className={LEDGER_CLASS.td}>
                    <Tag tone={FINANCE_BADGE_TONE_MAP[catMeta?.variant || 'default']}>
                      {catMeta?.shortLabel || line.category}
                    </Tag>
                  </td>
                  <td className={LEDGER_CLASS.td}>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold',
                        dirMeta?.badgeClass,
                      )}
                    >
                      <ArrowRight size={11} />
                      {dirMeta?.label || line.transferDirection}
                    </span>
                  </td>
                  <td className={cn(LEDGER_CLASS.td, 'text-center')}>
                    <Tag tone={FINANCE_BADGE_TONE_MAP[taxBadge.variant]}>
                      {taxBadge.shortLabel || taxBadge.label}
                    </Tag>
                  </td>
                  <td className={NUM_TD}>{formatCurrency(line.debitBalance)}</td>
                  <td className={NUM_TD}>{formatCurrency(line.creditBalance)}</td>
                  <td className={cn(NUM_TD, 'font-bold text-primary')}>{formatCurrency(line.closingAmount)}</td>
                </tr>
              );
            })
          )}
        </tbody>
        <tfoot className={LEDGER_CLASS.foot}>
          <tr>
            <td colSpan={7} className={cn(LEDGER_CLASS.th, 'text-right')}>
              Lợi nhuận kế toán trước thuế kết chuyển 911 → 4212
            </td>
            <td className={NUM_TH}>{formatCurrency(preview.netProfitBeforeTax)}</td>
          </tr>
        </tfoot>
      </LedgerTable>
    </div>
  );
}
