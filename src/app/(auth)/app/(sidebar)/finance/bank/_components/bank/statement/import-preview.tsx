'use client';

import { DrawerSection, Tag } from '@/components-remake';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currency';
import type { BankStatementPreview, BankStatementPreviewRow } from '@/types';
import { formatDay, formatSigned } from './statement.utils';

const MAX_ROWS = 100;
const MAX_SKIPPED_SHOWN = 30;

function PreviewRow({ row }: { row: BankStatementPreviewRow }) {
  return (
    <li className={cn('flex flex-col gap-0.5 p-2 text-sm', row.errorCode && 'bg-red-50', row.isDuplicate && 'opacity-60')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          Dòng {row.rowNo} • {formatDay(row.txnDate)}
          {row.isDuplicate && <Tag>Đã có, sẽ bỏ qua</Tag>}
          {row.errorCode && <Tag tone="red">Lỗi</Tag>}
        </span>
        <span
          className={cn(
            'font-mono font-semibold tabular-nums',
            (row.amount ?? 0) > 0 ? 'text-emerald-700' : 'text-rose-600',
          )}
        >
          {row.amount === null ? '---' : formatSigned(row.amount)}
        </span>
      </div>
      <span className="text-slate-800 [overflow-wrap:anywhere]">{row.description}</span>
      {row.balanceAfter !== null && (
        <span className="text-xs text-slate-500">Số dư: {formatCurrency(row.balanceAfter)}</span>
      )}
      {row.errorMessage && <span className="text-xs text-red-600">{row.errorMessage}</span>}
    </li>
  );
}

export function ImportPreviewResult({ preview }: { preview: BankStatementPreview }) {
  if (preview.rows.length === 0 && preview.validCount === 0 && preview.errorCount === 0) {
    return (
      <DrawerSection title="3. Xem trước">
        <p className="text-sm text-slate-600">
          Chưa đọc được dòng nào. Chọn cột Ngày, Nội dung và Số tiền (hoặc Ghi nợ, Ghi có).
        </p>
      </DrawerSection>
    );
  }
  // Dòng lỗi lên đầu để thấy ngay cả khi danh sách bị cắt
  const rows = [...preview.rows].sort((a, b) => Number(Boolean(b.errorCode)) - Number(Boolean(a.errorCode)));
  const skipped = preview.skippedRowNos;

  return (
    <DrawerSection title="3. Xem trước">
      <p className="text-sm tabular-nums text-slate-700">
        {preview.validCount} dòng hợp lệ, {preview.duplicateCount} dòng trùng (sẽ bỏ qua), {preview.errorCount} dòng lỗi.
      </p>
      <p className="text-sm tabular-nums text-slate-700">
        Từ {formatDay(preview.fromDate)} đến {formatDay(preview.toDate)}. Tiền vào {formatCurrency(preview.totalIn)},
        tiền ra {formatCurrency(preview.totalOut)}.
      </p>
      {preview.skippedCount > 0 && (
        <p className="text-xs text-slate-500">
          Bỏ qua {preview.skippedCount} dòng không có ngày hoặc số tiền
          {skipped.length > 0 &&
            `: dòng ${skipped.slice(0, MAX_SKIPPED_SHOWN).join(', ')}${skipped.length > MAX_SKIPPED_SHOWN ? '...' : ''}`}
          .
        </p>
      )}
      {preview.errorCount > 0 && (
        <p className="rounded-control bg-red-50 px-3 py-2 text-sm text-red-700">
          Còn dòng lỗi nên chưa nhập được. Sửa tệp hoặc chọn lại cột.
        </p>
      )}
      {preview.warnings.map((w) => (
        <p key={w.code} className="rounded-control bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {w.message}
        </p>
      ))}
      <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80">
        {rows.slice(0, MAX_ROWS).map((row) => (
          <PreviewRow key={row.rowNo} row={row} />
        ))}
      </ul>
      {rows.length > MAX_ROWS && (
        <p className="text-xs text-slate-500">
          Chỉ hiện {MAX_ROWS} dòng đầu trong tổng số {rows.length} dòng.
        </p>
      )}
    </DrawerSection>
  );
}
