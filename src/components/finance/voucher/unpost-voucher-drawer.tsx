'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Alert, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import type { VoucherDetail, VoucherSummary } from '@/types';
import { VoucherSummaryBox } from './voucher-summary-box';

const TITLE = 'Bỏ ghi sổ cái chứng từ';

export interface UnpostVoucherDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  voucher: VoucherSummary | VoucherDetail | null;
  loading?: boolean;
  onConfirm: (reason: string) => Promise<void>;
}

function UnpostVoucherFormBody({
  voucher,
  loading = false,
  onClose,
  onConfirm,
}: {
  voucher: VoucherSummary | VoucherDetail;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = reason.trim();
    if (cleaned.length < 5) {
      setValidationError('Vui lòng nhập lý do bỏ ghi sổ (tối thiểu 5 ký tự).');
      return;
    }
    setValidationError(null);
    await onConfirm(cleaned);
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <VoucherSummaryBox voucher={voucher} />

          <Alert variant="warning" title="Ghi nhận Nhật ký Kiểm toán & Bảo vệ Tồn quỹ">
            Thao tác <strong>Bỏ ghi sổ</strong> sẽ gỡ bút toán Sổ Cái, kiểm tra dòng thời gian tồn quỹ tiền mặt (TK 111*) để tránh âm quỹ, kiểm tra khóa cứng tờ khai thuế và lưu vết bất biến vào Audit Log.
          </Alert>

          <div className="space-y-1.5">
            <Textarea
              label="Lý do bỏ ghi sổ cái (Bắt buộc ≥ 5 ký tự) *"
              rows={3}
              fullWidth
              disabled={loading}
              value={reason}
              placeholder="VD: Nhập sai số tiền thuế GTGT trên hóa đơn đầu vào, cần gỡ ra để chỉnh sửa..."
              onChange={(e) => {
                setReason(e.target.value);
                if (validationError) setValidationError(null);
              }}
            />
            {validationError && (
              <p role="alert" className="text-xs font-medium text-red-600">{validationError}</p>
            )}
          </div>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Đóng
          </Button>
          <Button
            type="submit"
            variant="danger"
            loading={loading}
            icon={<RotateCcw size={16} />}
            className="flex-1 md:flex-none"
          >
            Xác nhận Bỏ ghi sổ
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

export function UnpostVoucherDrawer({
  isOpen,
  onClose,
  voucher,
  loading = false,
  onConfirm,
}: UnpostVoucherDrawerProps) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={TITLE}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      {isOpen && voucher && (
        <UnpostVoucherFormBody
          key={`${voucher.id}-${voucher.updatedAt}`}
          voucher={voucher}
          loading={loading}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      )}
    </Drawer>
  );
}
