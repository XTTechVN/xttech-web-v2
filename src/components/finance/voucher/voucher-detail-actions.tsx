'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BookCheck,
  CheckCheck,
  Edit3,
  Printer,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components-remake';
import {
  approveInternalVoucher,
  cashierConfirmVoucher,
  getFinanceSetting,
  postVoucher,
  unpostVoucher,
} from '@/actions/finance';
import { useVoucherPrintOptions } from '@/hooks/finance/use-voucher-print-options';
import { useAuthStore } from '@/stores';
import type { VoucherDetail } from '@/types';
import { showErrorToast } from '@/utils/error';
import { printAccountingVoucher } from '@/utils/finance';
import { ApproveInternalDrawer } from './approve-internal-drawer';
import { UnpostVoucherDrawer } from './unpost-voucher-drawer';

export interface VoucherDetailActionsProps {
  voucher: VoucherDetail;
  actionLoading: boolean;
  onRunAction: (
    fn: (id: number) => Promise<VoucherDetail>,
    successMsg: string,
  ) => Promise<void>;
  onClose: () => void;
  onEdit?: (voucher: VoucherDetail) => void;
  onVoid?: (voucher: VoucherDetail) => void;
}

export function VoucherDetailActions({
  voucher,
  actionLoading,
  onRunAction,
  onClose,
  onEdit,
  onVoid,
}: VoucherDetailActionsProps) {
  const currentUser = useAuthStore((state) => state.user);
  const [unpostOpen, setUnpostOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const loadPrintOptions = useVoucherPrintOptions();

  const handlePrint = async () => {
    try {
      const options = await loadPrintOptions();
      if (options) await printAccountingVoucher(voucher, options);
    } catch (err) {
      showErrorToast(err, 'Không thể in chứng từ');
    }
  };

  const { data: setting } = useQuery({
    queryKey: ['finance', 'settings'],
    queryFn: getFinanceSetting,
    staleTime: 60_000,
  });

  const enforceMakerChecker = setting?.enforceMakerChecker ?? true;
  const isSameMaker =
    Boolean(currentUser?.id) &&
    Boolean(voucher.createdById) &&
    String(currentUser?.id) === String(voucher.createdById);
  // Nút bật/tắt theo _can của Backend; hai giá trị dưới chỉ để giải thích vì sao bị tắt
  const can = voucher._can;
  const canPost = Boolean(can?.post);
  const postBlockedByMakerChecker = enforceMakerChecker && isSameMaker;
  const isCashVoucher =
    voucher.voucherType === 'cash_receipt' || voucher.voucherType === 'cash_payment';

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          icon={<Printer size={16} />}
          onClick={() => void handlePrint()}
        >
          In chứng từ
        </Button>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {!voucher.hasValidInvoice &&
            !voucher.approvedById &&
            voucher.status !== 'voided' &&
            can?.approve_non_invoice && (
              <Button
                variant="outline"
                disabled={actionLoading}
                icon={<ShieldCheck size={16} />}
                onClick={() => setApproveOpen(true)}
              >
                Duyệt nội bộ
              </Button>
            )}

          {isCashVoucher &&
            !voucher.cashierConfirmedById &&
            voucher.status !== 'voided' &&
            can?.cashier_confirm && (
              <Button
                variant="outline"
                disabled={actionLoading}
                icon={<CheckCheck size={16} />}
                onClick={() =>
                  onRunAction(
                    cashierConfirmVoucher,
                    'Thủ quỹ đã xác nhận thu/chi tiền mặt thực tế.',
                  )
                }
              >
                Thủ quỹ xác nhận
              </Button>
            )}

          {voucher.status === 'draft' && onEdit && can?.update && (
            <Button
              variant="outline"
              disabled={actionLoading}
              icon={<Edit3 size={16} />}
              onClick={() => {
                onClose();
                onEdit(voucher);
              }}
            >
              Sửa phiếu
            </Button>
          )}

          {voucher.status === 'draft' && (
            <span
              className="inline-flex"
              title={
                !canPost
                  ? 'Bạn không có quyền Ghi sổ cái'
                  : postBlockedByMakerChecker
                    ? 'Chế độ Người lập ≠ Người ghi sổ đang bật: người tạo chứng từ không thể tự ghi sổ'
                    : undefined
              }
            >
              <Button
                loading={actionLoading}
                disabled={!canPost || postBlockedByMakerChecker}
                icon={<BookCheck size={16} />}
                onClick={() => onRunAction(postVoucher, 'Đã ghi sổ cái thành công!')}
              >
                {postBlockedByMakerChecker ? 'Chờ người khác ghi sổ' : 'Ghi sổ cái'}
              </Button>
            </span>
          )}

          {voucher.status === 'posted' && can?.unpost && (
            <Button
              variant="outline"
              disabled={actionLoading}
              icon={<RotateCcw size={16} />}
              onClick={() => setUnpostOpen(true)}
            >
              Bỏ ghi sổ
            </Button>
          )}

          {voucher.status !== 'voided' && onVoid && can?.void && (
            <Button
              variant="danger"
              disabled={actionLoading}
              icon={<XCircle size={16} />}
              onClick={() => {
                onClose();
                onVoid(voucher);
              }}
            >
              Hủy phiếu
            </Button>
          )}

          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>

      <UnpostVoucherDrawer
        isOpen={unpostOpen}
        onClose={() => setUnpostOpen(false)}
        voucher={voucher}
        loading={actionLoading}
        onConfirm={async (reason) => {
          await onRunAction(
            (id) => unpostVoucher(id, { reason }),
            'Đã bỏ ghi sổ cái chứng từ và lưu Nhật ký Kiểm toán.',
          );
          setUnpostOpen(false);
        }}
      />

      <ApproveInternalDrawer
        isOpen={approveOpen}
        onClose={() => setApproveOpen(false)}
        voucherNo={voucher.voucherNo}
        loading={actionLoading}
        onConfirm={async (note) => {
          await onRunAction(
            (id) => approveInternalVoucher(id, { approvalNote: note }),
            'Đã duyệt nội bộ chứng từ!',
          );
          setApproveOpen(false);
        }}
      />
    </>
  );
}
