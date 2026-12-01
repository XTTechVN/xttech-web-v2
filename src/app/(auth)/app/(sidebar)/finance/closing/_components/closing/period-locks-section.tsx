'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { FileCheck2, Lock, LockOpen, ShieldAlert } from 'lucide-react';
import { Alert, Input } from '@/components';
import { Button, ConfirmDelete, Select, TabState, Tag } from '@/components-remake';
import {
  getPeriodLocks,
  lockPeriod,
  markPeriodTaxFiled,
  unlockPeriod,
} from '@/actions';
import { useCan } from '@/hooks';
import type { PeriodLock } from '@/types';
import { getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';
import { MONTH_LABELS } from './closing.constants';
import { MarkTaxFiledDrawer } from './mark-tax-filed-drawer';

interface PeriodLocksSectionProps {
  refreshSignal?: number;
}

export function PeriodLocksSection({ refreshSignal = 0 }: PeriodLocksSectionProps) {
  const canLockPeriod = useCan().can('finance_period:lock');
  const currentYear = dayjs().year();
  const [year, setYear] = useState<number>(currentYear);
  const [note, setNote] = useState('');
  const [pendingAction, setPendingAction] = useState<{
    month: number;
    action: 'lock' | 'unlock';
  } | null>(null);
  const [taxFilingTargetMonth, setTaxFilingTargetMonth] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: locks = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance-period-locks', year, refreshSignal],
    queryFn: () => getPeriodLocks({ year }),
  });

  const lockMap = useMemo(() => {
    const map = new Map<number, PeriodLock>();
    for (const item of locks) {
      if (item.year === year) map.set(item.month, item);
    }
    return map;
  }, [locks, year]);

  const handleConfirm = async () => {
    if (!pendingAction) return;
    if (pendingAction.action === 'unlock' && note.trim().length < 5) {
      showErrorToast('Mở khóa kỳ kế toán bắt buộc nhập lý do tối thiểu 5 ký tự.');
      return;
    }
    setSubmitting(true);
    try {
      if (pendingAction.action === 'lock') {
        await lockPeriod({
          year,
          month: pendingAction.month,
          note: note.trim() || undefined,
        });
        showSuccessToast(`Đã khóa sổ kế toán tháng ${pendingAction.month}/${year}`);
      } else {
        await unlockPeriod({
          year,
          month: pendingAction.month,
          note: note.trim(),
        });
        showSuccessToast(`Đã mở khóa kỳ kế toán tháng ${pendingAction.month}/${year}`);
      }
      setPendingAction(null);
      setNote('');
      await refetch();
    } catch (err) {
      showErrorToast(err, 'Không thể cập nhật khóa kỳ kế toán');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkTaxFiled = async (payload: {
    taxFilingRef?: string;
    note?: string;
  }) => {
    if (!taxFilingTargetMonth) return;
    setSubmitting(true);
    try {
      await markPeriodTaxFiled({
        year,
        month: taxFilingTargetMonth,
        taxFilingRef: payload.taxFilingRef,
        note: payload.note,
      });
      showSuccessToast(
        `Đã khóa cứng kỳ ${taxFilingTargetMonth}/${year} theo trạng thái Đã nộp tờ khai thuế`,
      );
      setTaxFilingTargetMonth(null);
      await refetch();
    } catch (err) {
      showErrorToast(err, 'Không thể đánh dấu kỳ đã nộp tờ khai thuế');
    } finally {
      setSubmitting(false);
    }
  };

  const yearOptions = [currentYear - 1, currentYear, currentYear + 1].map((y) => ({
    value: String(y),
    label: `Năm ${y}`,
  }));

  const isLockAction = pendingAction?.action === 'lock';

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="w-full sm:w-40">
          <Select label="Năm" labelClassName="sr-only" value={String(year)} onChange={(v) => setYear(Number(v))} options={yearOptions} />
        </div>
        <div className="w-full sm:w-96">
          <Input
            aria-label="Lý do khóa / mở khóa kỳ"
            placeholder="Lý do khóa / mở khóa kỳ (Bắt buộc ≥ 5 ký tự khi mở khóa)..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            fullWidth
          />
        </div>
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải trạng thái khóa sổ">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && locks.length === 0}
        onRetry={() => refetch()}
        empty={false}
        emptyText=""
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {MONTH_LABELS.map((m) => {
            const lock = lockMap.get(m.month);
            const isLocked = Boolean(lock?.isLocked);
            const isTaxFiled = Boolean(lock?.isTaxFiled);

            return (
              <div key={m.month} className="flex flex-col justify-between gap-3 rounded-block border border-slate-200/80 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {m.name}/{year}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {isTaxFiled
                        ? `Khóa thuế: ${lock?.taxFiledByName || 'Kế toán trưởng'}`
                        : isLocked
                          ? `Khóa bởi: ${lock?.lockedByName || 'Kế toán'}`
                          : 'Cho phép ghi / sửa sổ'}
                    </div>
                  </div>
                  {isTaxFiled ? (
                    <Tag tone="red">Đã nộp tờ khai (Khóa cứng)</Tag>
                  ) : (
                    <Tag tone={isLocked ? 'amber' : 'green'}>{isLocked ? 'Đã khóa sổ' : 'Đang mở'}</Tag>
                  )}
                </div>

                {(lock?.taxFilingRef || lock?.note) && (
                  <div className="space-y-0.5 rounded-control bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                    {lock.taxFilingRef && (
                      <div className="font-mono font-semibold text-rose-700">
                        Mã HS thuế: {lock.taxFilingRef}
                      </div>
                    )}
                    {lock.note && <div>{lock.note}</div>}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                  {isTaxFiled ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                      <ShieldAlert size={14} />
                      Khóa cứng vĩnh viễn
                    </span>
                  ) : canLockPeriod ? (
                    <>
                      {isLocked ? (
                        <Button
                          variant="outline"
                          icon={<LockOpen size={16} />}
                          onClick={() => setPendingAction({ month: m.month, action: 'unlock' })}
                        >
                          Mở khóa
                        </Button>
                      ) : (
                        <Button
                          icon={<Lock size={16} />}
                          onClick={() => setPendingAction({ month: m.month, action: 'lock' })}
                        >
                          Khóa kỳ
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        icon={<FileCheck2 size={16} />}
                        onClick={() => setTaxFilingTargetMonth(m.month)}
                      >
                        Đã nộp tờ khai
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </TabState>

      <ConfirmDelete
        isOpen={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        tone={isLockAction ? 'primary' : 'danger'}
        warning=""
        confirmLabel={isLockAction ? 'Xác nhận Khóa kỳ' : 'Xác nhận Mở khóa'}
        title={
          isLockAction
            ? `Khóa kỳ kế toán Tháng ${pendingAction?.month}/${year}`
            : `Mở khóa kỳ kế toán Tháng ${pendingAction?.month}/${year}`
        }
        pending={submitting}
        onConfirm={handleConfirm}
      >
        {isLockAction
          ? 'Sau khi khóa kỳ, mọi thao tác ghi sổ hoặc hủy ghi sổ trong tháng này sẽ bị chặn để bảo vệ số liệu báo cáo.'
          : `Mở khóa sẽ lưu Audit Log với lý do: "${note.trim() || '(Chưa nhập lý do ≥ 5 ký tự)'}".`}
      </ConfirmDelete>

      <MarkTaxFiledDrawer
        isOpen={Boolean(taxFilingTargetMonth)}
        onClose={() => setTaxFilingTargetMonth(null)}
        year={year}
        month={taxFilingTargetMonth}
        loading={submitting}
        onConfirm={handleMarkTaxFiled}
      />
    </div>
  );
}
