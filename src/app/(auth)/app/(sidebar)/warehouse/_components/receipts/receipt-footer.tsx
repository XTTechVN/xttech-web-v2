'use client';

import { CheckCircle2, Undo2, XCircle } from 'lucide-react';
import { Button, DrawerFooter } from '@/components-remake';
import type { ReceiptStatus } from '@/types';

interface Props {
  status: ReceiptStatus;
  approving: boolean;
  /** Không truyền = không được làm thao tác đó */
  onApprove?: () => void;
  onCancel?: () => void;
  onReturn?: () => void;
  /** Nhãn nút theo loại phiếu gốc: trả hàng NCC hay nhập lại kho */
  returnLabel: string;
}

const ROW = 'flex flex-col-reverse gap-2 md:flex-row md:justify-end';

// Phiếu chờ duyệt: duyệt / hủy. Phiếu đã duyệt còn trả được: trả hàng (phiếu nhập) hoặc nhập lại kho (phiếu xuất).
export function ReceiptFooter({ status, approving, onApprove, onCancel, onReturn, returnLabel }: Props) {
  if (status !== 'draft' && !onReturn) return null;

  return (
    <DrawerFooter>
      {onApprove || onCancel || onReturn ? (
        <div className={ROW}>
          {onCancel && (
            <Button variant="outline" icon={<XCircle size={18} />} disabled={approving} onClick={onCancel}>
              Hủy phiếu
            </Button>
          )}
          {onReturn && (
            <Button variant="outline" icon={<Undo2 size={18} />} onClick={onReturn}>
              {returnLabel}
            </Button>
          )}
          {onApprove && (
            <Button icon={<CheckCircle2 size={18} />} loading={approving} onClick={onApprove}>
              Duyệt phiếu
            </Button>
          )}
        </div>
      ) : (
        <p className="text-center text-sm text-slate-500">Bạn không duyệt hay hủy được phiếu này (thiếu quyền).</p>
      )}
    </DrawerFooter>
  );
}
