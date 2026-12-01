'use client';

import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Banknote, Save } from 'lucide-react';
import { Alert, Input, Textarea } from '@/components';
import {
  Button,
  DateTimeField,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  Select,
} from '@/components-remake';
import { createCashCount } from '@/actions/finance';
import { VN_BANKNOTE_DENOMINATIONS } from '@/config/finance';
import { getLocalDateString } from '@/hooks/use-local-today';
import type { CashCountMinute } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import { useFinanceEmployees } from '@/components/finance/voucher-editor';

const TITLE = 'Lập Biên bản Kiểm kê Quỹ Tiền mặt (TT99)';

export interface CashCountFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  bookBalanceHint?: number;
  onSuccess?: (minute: CashCountMinute) => void;
}

function CashCountFormBody({
  bookBalanceHint = 0,
  onClose,
  onSuccess,
}: {
  bookBalanceHint?: number;
  onClose: () => void;
  onSuccess?: (minute: CashCountMinute) => void;
}) {
  const queryClient = useQueryClient();
  const [countDate, setCountDate] = useState(() => getLocalDateString());
  const [quantities, setQuantities] = useState<Record<number, number>>(() =>
    Object.fromEntries(VN_BANKNOTE_DENOMINATIONS.map((d) => [d, 0])),
  );
  const [cashierId, setCashierId] = useState('');
  const [accountantId, setAccountantId] = useState('');
  const [witnessName, setWitnessName] = useState('');
  const [differenceReason, setDifferenceReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const employees = useFinanceEmployees();

  const employeeOptions = useMemo(
    () => [
      { value: '', label: '-- Chọn nhân sự --' },
      ...employees.map((emp) => ({ value: emp.id, label: emp.fullName || emp.id })),
    ],
    [employees],
  );

  const actualBalance = useMemo(
    () =>
      VN_BANKNOTE_DENOMINATIONS.reduce(
        (sum, denom) => sum + denom * Math.max(0, quantities[denom] || 0),
        0,
      ),
    [quantities],
  );

  const estimatedDiff = actualBalance - bookBalanceHint;

  const handleQtyChange = (denom: number, raw: string) => {
    const parsed = Math.max(0, Math.floor(Number(raw) || 0));
    setQuantities((prev) => ({ ...prev, [denom]: parsed }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!countDate) {
      showErrorToast('Vui lòng chọn ngày kiểm kê quỹ.');
      return;
    }
    const breakdown = VN_BANKNOTE_DENOMINATIONS.map((denomination) => {
      const quantity = Math.max(0, quantities[denomination] || 0);
      return {
        denomination,
        quantity,
        subtotal: denomination * quantity,
      };
    });
    setSubmitting(true);
    try {
      const created = await createCashCount({
        countDate,
        denominationBreakdown: breakdown,
        cashierId: cashierId || undefined,
        accountantId: accountantId || undefined,
        witnessName: witnessName.trim() || undefined,
        differenceReason: differenceReason.trim() || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(`Đã lập Biên bản kiểm kê ${created.minuteNo}`);
      onSuccess?.(created);
      onClose();
    } catch (err) {
      showErrorToast(err, 'Không thể lập biên bản kiểm kê quỹ');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <DateTimeField
              label="Ngày kiểm kê *"
              value={countDate}
              onChange={setCountDate}
              disabled={submitting}
            />
            <Select
              side
              searchable
              label="Thủ quỹ"
              value={cashierId}
              onChange={setCashierId}
              options={employeeOptions}
              disabled={submitting}
            />
            <Select
              side
              searchable
              label="Kế toán kiểm kê"
              value={accountantId}
              onChange={setAccountantId}
              options={employeeOptions}
              disabled={submitting}
            />
            <Input
              label="Người chứng kiến (nếu có)"
              value={witnessName}
              placeholder="Họ tên người chứng kiến..."
              onChange={(e) => setWitnessName(e.target.value)}
              disabled={submitting}
              fullWidth
            />
          </div>

          <div className="overflow-hidden rounded-block border border-slate-200/80 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50 px-3 py-2">
              <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                <Banknote size={16} className="flex-none text-primary" />
                Bảng kê chi tiết mệnh giá tiền mặt thực kiểm (VNĐ)
              </span>
              <span className="font-mono font-bold tabular-nums text-primary">
                Tổng thực kiểm: {formatCurrency(actualBalance)}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-px bg-slate-200 md:grid-cols-2">
              {VN_BANKNOTE_DENOMINATIONS.map((denom) => {
                const qty = quantities[denom] || 0;
                const sub = denom * qty;
                return (
                  <div key={denom} className="flex items-center justify-between gap-2 bg-white px-3 py-2">
                    <span className="w-24 font-mono font-semibold text-slate-700">
                      {formatCurrency(denom)}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={qty}
                      disabled={submitting}
                      aria-label={`Số tờ mệnh giá ${formatCurrency(denom)}`}
                      onChange={(e) => handleQtyChange(denom, e.target.value)}
                      className="h-11 w-20 rounded-control border border-slate-200 px-2 text-right font-mono text-base focus:border-primary focus:outline-none md:h-10 md:text-sm"
                    />
                    <span className="w-28 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatCurrency(sub)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <Alert variant={estimatedDiff === 0 ? 'info' : 'warning'} title="Đối chiếu tạm tính với Sổ Quỹ hiện tại">
            Số dư Sổ Quỹ (tham khảo): <strong>{formatCurrency(bookBalanceHint)}</strong> • Thực kiểm:{' '}
            <strong>{formatCurrency(actualBalance)}</strong> • Chênh lệch dự kiến:{' '}
            <strong className={estimatedDiff >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
              {estimatedDiff >= 0 ? '+' : ''}
              {formatCurrency(estimatedDiff)}
            </strong>{' '}
            (Hệ thống sẽ chốt chính xác số dư Sổ Quỹ tại cuối ngày kiểm kê khi lưu).
          </Alert>

          <Textarea
            label="Nguyên nhân chênh lệch / Ghi chú kiểm kê"
            rows={2}
            fullWidth
            disabled={submitting}
            value={differenceReason}
            placeholder="VD: Kiểm kê định kỳ cuối tháng, khớp 100% hoặc ghi rõ nguyên nhân thừa/thiếu..."
            onChange={(e) => setDifferenceReason(e.target.value)}
          />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Hủy
          </Button>
          <Button type="submit" loading={submitting} icon={<Save size={16} />} className="flex-1 md:flex-none">
            Lưu Biên bản Kiểm kê
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

export function CashCountFormDrawer({
  isOpen,
  onClose,
  bookBalanceHint = 0,
  onSuccess,
}: CashCountFormDrawerProps) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={TITLE} width={720}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      {isOpen && (
        <CashCountFormBody
          bookBalanceHint={bookBalanceHint}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </Drawer>
  );
}
