'use client';

import { ChevronRight } from 'lucide-react';
import { DrawerSection, Tag } from '@/components-remake';
import { RECEIPT_REASON_MAP } from '@/config';
import type { WarehouseReceipt } from '@/types';
import { RECEIPT_STATUS, fmtDateTime, money } from '../format';

interface Props {
  receipt: WarehouseReceipt;
  /** Không truyền = chỉ hiện chữ, không mở được */
  onOpen?: (receiptId: number) => void;
}

const ROW = 'flex w-full items-center gap-2 p-3 text-left';
const LINK = 'cursor-pointer transition active:bg-slate-100 md:hover:bg-slate-50';

// Liên kết hai chiều: phiếu trả / nhập lại trỏ về phiếu gốc, phiếu gốc liệt kê các phiếu đó
export function ReceiptRelations({ receipt, onOpen }: Props) {
  const related = receipt.relatedReceipts ?? [];
  if (!receipt.sourceReceiptId && !related.length) return null;

  const row = (id: number, content: React.ReactNode) =>
    onOpen ? (
      <button type="button" onClick={() => onOpen(id)} className={`${ROW} ${LINK}`}>
        {content}
        <ChevronRight size={16} className="flex-none text-slate-400" aria-hidden />
      </button>
    ) : (
      <div className={ROW}>{content}</div>
    );

  return (
    <DrawerSection title="Chứng từ liên quan">
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-block border border-slate-200/80">
        {receipt.sourceReceiptId != null && (
          <li>
            {row(
              receipt.sourceReceiptId,
              <span className="min-w-0 flex-1 text-sm text-slate-500">
                {receipt.receiptReason === 'issue_return' ? 'Phiếu xuất gốc' : 'Phiếu nhập gốc'}{' '}
                <strong className="font-semibold text-primary">{receipt.sourceReceiptCode ?? `#${receipt.sourceReceiptId}`}</strong>
              </span>,
            )}
          </li>
        )}
        {related.map((r) => (
          <li key={r.id}>
            {row(
              r.id,
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <strong className="text-sm font-semibold text-primary">{r.code}</strong>
                  <Tag tone={RECEIPT_STATUS[r.status]?.tone}>{RECEIPT_STATUS[r.status]?.label ?? r.status}</Tag>
                </span>
                <span className="text-xs tabular-nums text-slate-500">
                  {RECEIPT_REASON_MAP[r.receiptReason] ?? r.receiptReason} · {money(r.totalAmount)} · {fmtDateTime(r.approvedAt ?? r.createdAt)}
                </span>
              </span>,
            )}
          </li>
        ))}
      </ul>
    </DrawerSection>
  );
}
