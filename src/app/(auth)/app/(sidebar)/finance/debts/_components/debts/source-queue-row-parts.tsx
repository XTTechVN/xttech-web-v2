import React from 'react';
import { Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP, SOURCE_TYPE_MAP } from '@/config/finance';
import type { SourceQueueItem, SourceQueueType } from '@/types';

export function SourceTag({ item }: { item: SourceQueueItem }) {
  const meta = SOURCE_TYPE_MAP[item.sourceType as SourceQueueType];
  return (
    <Tag tone={FINANCE_BADGE_TONE_MAP[meta?.variant || 'default']}>
      {meta?.shortLabel || item.sourceType}
    </Tag>
  );
}

/** Nhắc đối chiếu khi nhà cung cấp còn hóa đơn treo chờ hàng */
export function SupplierPendingNote({ item }: { item: SourceQueueItem }) {
  if (item.alreadyImported || !item.supplierPendingInvoiceAmount) return null;
  return (
    <div className="mt-0.5 text-xs font-medium text-amber-700">
      {item.supplierClaimInvoiceNumber
        ? `Nhà cung cấp này còn nợ hàng giao thiếu của hóa đơn số ${item.supplierClaimInvoiceNumber}, phiếu này có phải hàng giao bù không?`
        : 'Nhà cung cấp còn hóa đơn chờ hàng, hãy đối chiếu ngay sau khi ghi sổ.'}
    </div>
  );
}

/** Lý do bị chặn hoặc lý do bỏ qua của dòng biên bản nghiệm thu */
export function AcceptanceNote({ item }: { item: SourceQueueItem }) {
  if (item.alreadyImported) return null;
  if (item.skippedAt) {
    return (
      <div className="mt-0.5 text-xs font-medium text-slate-500">
        {`Đã ghi tay: ${item.skipReason || 'không ghi lý do'}`}
      </div>
    );
  }
  if (!item.blockedCode) return null;
  return (
    <div className="mt-0.5 text-xs font-medium text-amber-700">{item.blockedMessage || item.blockedCode}</div>
  );
}
