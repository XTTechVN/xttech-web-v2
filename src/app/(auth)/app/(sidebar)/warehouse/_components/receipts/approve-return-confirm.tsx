'use client';

import { ConfirmDelete } from '@/components-remake';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { WarehouseReceiptItem } from '@/types';
import { money, num } from '../format';

interface Props {
  isOpen: boolean;
  /** Các dòng phiếu trả có gắn hóa đơn */
  lines: WarehouseReceiptItem[];
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

// Duyệt phiếu trả theo hóa đơn là không quay lại được, nên cho xem lại từng dòng trước
export function ApproveReturnConfirm({ isOpen, lines, pending, onClose, onConfirm }: Props) {
  return (
    <ConfirmDelete
      isOpen={isOpen}
      title="Duyệt phiếu trả hàng theo hóa đơn"
      confirmLabel="Duyệt phiếu"
      tone="primary"
      warning=""
      pending={pending}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      <p>
        Duyệt xong <strong>không hủy được</strong> phiếu này. Vòng đối chiếu của hóa đơn cũng không hủy được nữa, dù chỉ trả một dòng.
      </p>
      <ul className="mt-3 max-h-[40vh] divide-y divide-slate-100 overflow-y-auto rounded-block border border-slate-200/80">
        {lines.map((it) => (
          <li key={it.id} className="px-3 py-2">
            <p className="font-medium text-slate-900 [overflow-wrap:anywhere]">{it.itemName}</p>
            <p className="text-xs tabular-nums text-slate-500">
              {num(it.quantity)} {toDisplayUnit(it.unit)} × {money(it.unitPrice)} · HĐ {it.originalInvoiceNumber}
            </p>
          </li>
        ))}
      </ul>
    </ConfirmDelete>
  );
}
