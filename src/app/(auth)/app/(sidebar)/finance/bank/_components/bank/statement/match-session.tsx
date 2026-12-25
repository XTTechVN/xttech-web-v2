'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FilePlus2 } from 'lucide-react';
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerSection,
  InfoRow,
  Tag,
} from '@/components-remake';
import { ignoreBankStatementLine, setBankStatementMatches } from '@/actions/finance/bank-statement';
import type { VoucherPrefill } from '@/components/finance/voucher-editor/voucher-form-helpers';
import { BANK_LINE_STATUS_MAP, BANK_MATCH_MAX_VOUCHERS } from '@/config/finance-bank-statement';
import { useCan } from '@/hooks';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currency';
import { getErrorMessage, showErrorToast, showSuccessToast } from '@/utils/error';
import type { BankAccount, BankStatementCandidate, BankStatementLine, VoucherDetail } from '@/types';
import { MatchCandidates } from './match-candidates';
import { MatchIgnore } from './match-ignore';
import { MatchSelected } from './match-selected';
import { formatDay, formatSigned, signedAmount, STATEMENT_QUERY_KEY } from './statement.utils';
import { pickedKey, toMatchInputs, useMatchSelection, type PickedVoucher } from './use-match-selection';

const VoucherFormDrawer = dynamic(
  () => import('@/components/finance/voucher/voucher-form-drawer').then((m) => m.VoucherFormDrawer),
  { ssr: false },
);

const NOT_MATCHED = 'Đã lưu chứng từ nhưng chưa ghép được';

interface MatchSessionProps {
  bank: BankAccount;
  line: BankStatementLine;
  isOpen: boolean;
  onClose: () => void;
}

export function MatchSession({ bank, line, isOpen, onClose }: MatchSessionProps) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  const canUpdate = can('finance_voucher:update');
  const canCreateVoucher = can('finance_voucher:create') && canUpdate;
  const selection = useMatchSelection(line);
  const { picked, total, need } = selection;
  const [form, setForm] = useState<{ open: boolean; prefill: VoucherPrefill | null }>({ open: false, prefill: null });
  const ignored = line.status === 'ignored';
  const validCount = line.matches.filter((m) => m.isValid).length;
  const invalidMatches = line.matches.filter((m) => !m.isValid);
  const status = BANK_LINE_STATUS_MAP[line.status];

  const refresh = () => queryClient.invalidateQueries({ queryKey: STATEMENT_QUERY_KEY });

  const save = useMutation({
    mutationFn: (next: PickedVoucher[]) => setBankStatementMatches(line.id, toMatchInputs(next)),
    onSuccess: async (_, next) => {
      showSuccessToast(next.length ? 'Đã ghép chứng từ.' : 'Đã bỏ ghép.');
      await refresh();
      onClose();
    },
  });
  const ignore = useMutation({
    mutationFn: (reason: string | null) => ignoreBankStatementLine(line.id, reason),
    onSuccess: async (_, reason) => {
      showSuccessToast(reason ? 'Đã bỏ qua dòng này.' : 'Đã bỏ đánh dấu bỏ qua.');
      await refresh();
      onClose();
    },
    onError: (err) => showErrorToast(err, 'Không thể cập nhật dòng sao kê'),
  });

  const toggle = (c: BankStatementCandidate) => {
    const key = pickedKey(c);
    if (selection.isPicked(key)) return selection.remove(key);
    const current = line.matches.find((m) => m.isValid && pickedKey(m) === key);
    // Cùng chiều với phần còn thiếu thì chỉ lấy đủ phần thiếu
    const fitsNeed = signedAmount(c.direction, 1) * need > 0;
    selection.add({
      voucherId: c.voucherId,
      direction: c.direction,
      voucherNo: c.voucherNo,
      voucherStatus: c.voucherStatus,
      amount: current?.amount ?? (fitsNeed ? Math.min(c.remainingAmount, Math.abs(need)) : c.remainingAmount),
    });
  };

  const openForm = (description: string) => {
    const voucherType = need > 0 ? 'bank_receipt' : 'bank_payment';
    setForm({
      open: true,
      prefill: {
        voucherType,
        bankAccountId: bank.id,
        bankGlAccountId: bank.glAccountId,
        date: line.txnDate,
        amount: Math.abs(need),
        description,
        contactName: voucherType === 'bank_payment' ? bank.bankName : '',
      },
    });
  };

  const handleVoucherSaved = (voucher: VoucherDetail) => {
    if (!form.prefill) return;
    const direction = form.prefill.voucherType === 'bank_receipt' ? 'in' : 'out';
    const added: PickedVoucher = {
      voucherId: voucher.id,
      direction,
      voucherNo: voucher.voucherNo,
      voucherStatus: voucher.status,
      amount: Math.min(voucher.totalAmount, form.prefill.amount),
    };
    selection.add(added);
    if (need - signedAmount(direction, added.amount) !== 0) {
      showErrorToast(`${NOT_MATCHED}: tổng đã chọn chưa bằng số tiền trên sao kê.`);
      void refresh();
      return;
    }
    save.mutate([...picked, added], {
      onError: (err) => {
        showErrorToast(`${NOT_MATCHED}: ${getErrorMessage(err)}`);
        void refresh();
      },
    });
  };

  const handleSave = () =>
    save.mutate(picked, { onError: (err) => showErrorToast(err, 'Không thể ghép chứng từ') });

  const canSave = picked.length
    ? need === 0 && picked.every((v) => v.amount > 0) && picked.length <= BANK_MATCH_MAX_VOUCHERS
    : validCount > 0;

  return (
    <>
      <Drawer isOpen={isOpen} onClose={onClose} label="Ghép chứng từ" width={640}>
        <DrawerHeader compact title="Ghép chứng từ" onClose={onClose} />
        <DrawerBody>
          <div className="pt-3">
            <DrawerSection>
              <dl className="flex flex-col gap-1">
                <InfoRow label="Ngày">{formatDay(line.txnDate)}</InfoRow>
                <InfoRow label="Số tiền">
                  <span className={cn('font-mono font-semibold tabular-nums', line.amount > 0 ? 'text-emerald-700' : 'text-rose-600')}>
                    {formatSigned(line.amount)}
                  </span>
                </InfoRow>
                <InfoRow label="Nội dung">{line.description}</InfoRow>
                {line.bankReference && <InfoRow label="Mã giao dịch">{line.bankReference}</InfoRow>}
                <InfoRow label="Trạng thái">
                  <Tag tone={status.tone}>{status.label}</Tag>
                </InfoRow>
                {ignored && <InfoRow label="Lý do bỏ qua">{line.ignoredReason || '---'}</InfoRow>}
              </dl>
            </DrawerSection>

            {!ignored && (
              <DrawerSection title="Chứng từ đang chọn">
                {invalidMatches.length > 0 && (
                  <p className="rounded-control bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Ghép cũ không còn hợp lệ: {invalidMatches.map((m) => m.voucherNo).join(', ')} (chứng từ đã hủy, xóa hoặc đổi số tiền).
                  </p>
                )}
                <MatchSelected picked={picked} readOnly={!canUpdate} onRemove={selection.remove} onAmount={selection.setAmount} />
                <p className={cn('text-sm font-medium tabular-nums', need === 0 ? 'text-emerald-700' : 'text-amber-700')} aria-live="polite">
                  Đã chọn {formatSigned(total)} / {formatSigned(line.amount)}
                  {need !== 0 && ` (còn lệch ${formatSigned(need)})`}
                </p>
                {canCreateVoucher && need !== 0 && (
                  <div>
                    {picked.length > 0 && need < 0 ? (
                      <Button variant="outline" icon={<FilePlus2 size={16} />} onClick={() => openForm(`Phí ngân hàng: ${line.description}`)}>
                        Lập phiếu phí cho phần chênh
                      </Button>
                    ) : (
                      <Button variant="outline" icon={<FilePlus2 size={16} />} onClick={() => openForm(line.description)}>
                        Lập chứng từ
                      </Button>
                    )}
                    <p className="mt-1 text-xs text-slate-500">Số tiền điền sẵn: {formatCurrency(Math.abs(need))}. Lưu xong sẽ tự ghép.</p>
                  </div>
                )}
              </DrawerSection>
            )}

            {!ignored && canUpdate && (
              <DrawerSection title="Chọn chứng từ">
                <MatchCandidates lineId={line.id} isPicked={selection.isPicked} full={picked.length >= BANK_MATCH_MAX_VOUCHERS} onToggle={toggle} />
              </DrawerSection>
            )}

            {!ignored && canUpdate && validCount === 0 && (
              <MatchIgnore pending={ignore.isPending} onIgnore={(reason) => ignore.mutate(reason)} />
            )}
          </div>
        </DrawerBody>
        {canUpdate && (
          <DrawerFooter>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="outline" onClick={onClose}>
                Đóng
              </Button>
              {ignored ? (
                <Button loading={ignore.isPending} onClick={() => ignore.mutate(null)}>
                  Bỏ đánh dấu bỏ qua
                </Button>
              ) : (
                <Button loading={save.isPending} disabled={!canSave} onClick={handleSave}>
                  {picked.length === 0 && validCount > 0 ? 'Bỏ ghép' : 'Lưu ghép'}
                </Button>
              )}
            </div>
          </DrawerFooter>
        )}
      </Drawer>

      {form.prefill && (
        <VoucherFormDrawer
          isOpen={isOpen && form.open}
          onClose={() => setForm((prev) => ({ ...prev, open: false }))}
          prefill={form.prefill}
          onSuccess={handleVoucherSaved}
        />
      )}
    </>
  );
}
