'use client';

import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, CurrencyInput, Input, Textarea } from '@/components';
import { FormDrawer, type FormDrawerBodyProps, useFormDirty } from '@/components/finance/shared';
import { Button, DrawerBody, DrawerFooter } from '@/components-remake';
import { adjustFixedAsset } from '@/actions/finance';
import type { FixedAsset, FixedAssetAdjustPayload } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import {
  buildAdjustPreviewDraft,
  formatAssetAmount,
  formatPeriod,
  formatPeriodKey,
  getFixedAssetErrorMessage,
  getNextDepreciationPeriod,
} from '@/utils/finance';
import { FixedAssetSchedulePreview } from './fixed-asset-schedule-preview';

const MIN_REASON = 5;

interface BodyProps extends FormDrawerBodyProps {
  asset: FixedAsset;
}

function AdjustForm({ asset, onClose, onCancel, onDirtyChange }: BodyProps) {
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [cost, setCost] = useState(asset.originalCost);
  const [residual, setResidual] = useState(asset.residualValue);
  const [remaining, setRemaining] = useState(String(asset.remainingMonths));
  const [reason, setReason] = useState('');

  useFormDirty({ cost, residual, remaining, reason }, onDirtyChange);

  // Backend chỉ nhận điều chỉnh từ ĐÚNG kỳ khấu hao kế tiếp của tài sản: hiện chỉ đọc, không cho chọn
  const { year: effectiveYear, month: effectiveMonth } = getNextDepreciationPeriod(asset);
  const remainingNum = Number.parseInt(remaining, 10);

  const changes = useMemo(
    () => ({
      newOriginalCost: cost !== asset.originalCost ? cost : null,
      newResidualValue: residual !== asset.residualValue ? residual : null,
      newRemainingMonths:
        !Number.isNaN(remainingNum) && remainingNum !== asset.remainingMonths ? remainingNum : null,
    }),
    [cost, residual, remainingNum, asset.originalCost, asset.residualValue, asset.remainingMonths],
  );
  const hasChange = Object.values(changes).some((v) => v !== null);

  const draft = useMemo(
    () => (hasChange ? buildAdjustPreviewDraft(asset, { effectiveYear, effectiveMonth, ...changes }) : null),
    [asset, hasChange, effectiveYear, effectiveMonth, changes],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasChange) return showErrorToast('Hãy đổi ít nhất một giá trị: nguyên giá, giá trị thanh lý hoặc số tháng còn lại.');
    if (reason.trim().length < MIN_REASON) return showErrorToast(`Lý do điều chỉnh phải từ ${MIN_REASON} ký tự.`);
    const payload: FixedAssetAdjustPayload = {
      effectiveYear,
      effectiveMonth,
      ...changes,
      reason: reason.trim(),
    };
    setSubmitting(true);
    try {
      await adjustFixedAsset(asset.id, payload);
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast('Đã điều chỉnh tài sản cố định');
      onClose();
    } catch (err) {
      showErrorToast(getFixedAssetErrorMessage(err, 'Không thể điều chỉnh tài sản cố định'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <dl className="grid grid-cols-2 gap-3 rounded-control border border-slate-200 bg-slate-50 p-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Hao mòn lũy kế</dt>
              <dd className="font-mono tabular-nums font-semibold">{formatAssetAmount(asset.accumulatedDepreciation)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Khấu hao gần nhất</dt>
              <dd className="font-semibold">{formatPeriodKey(asset.lastDepreciatedPeriod)}</dd>
            </div>
          </dl>

          <div className="rounded-control border border-slate-200 bg-white p-3">
            <p className="text-xs text-slate-500">Có hiệu lực từ kỳ</p>
            <p className="font-mono text-base font-semibold text-slate-900">
              {formatPeriod(effectiveYear, effectiveMonth)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Luôn là kỳ khấu hao kế tiếp của tài sản. Các kỳ đã ghi sổ không đổi; từ kỳ này lịch được tính lại, tổng thời gian sử dụng mới do hệ thống tự tính (số tháng đã trích cộng số tháng còn lại mới).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CurrencyInput
              label="Nguyên giá mới (VNĐ)"
              fullWidth
              value={cost || ''}
              className="text-right font-mono tabular-nums"
              onChange={setCost}
            />
            <CurrencyInput
              label="Giá trị thanh lý mới (VNĐ)"
              fullWidth
              value={residual || ''}
              className="text-right font-mono tabular-nums"
              onChange={setResidual}
            />
          </div>
          <Input
            label="Số tháng còn lại phải khấu hao"
            fullWidth
            type="number"
            inputMode="numeric"
            min={0}
            value={remaining}
            onChange={(e) => setRemaining(e.target.value)}
          />
          <Textarea
            label={`Lý do điều chỉnh * (tối thiểu ${MIN_REASON} ký tự)`}
            fullWidth
            rows={3}
            value={reason}
            placeholder="VD: Nâng cấp động cơ, kéo dài thời gian sử dụng"
            onChange={(e) => setReason(e.target.value)}
          />

          {asset.depreciationMethod === 'declining_balance' && (
            <Alert variant="info">
              Số dư giảm dần: kỳ hiệu lực được coi là đầu một năm sử dụng mới và không đổi phương pháp khấu hao.
            </Alert>
          )}

          <FixedAssetSchedulePreview draft={draft} title="Lịch khấu hao sau điều chỉnh" />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel} disabled={submitting}>
            Hủy
          </Button>
          <Button type="submit" loading={submitting} className="flex-1 md:flex-none">
            Lưu điều chỉnh
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  asset: FixedAsset | null;
}

export function FixedAssetAdjustDrawer({ isOpen, onClose, asset }: Props) {
  return (
    <FormDrawer
      isOpen={isOpen && asset !== null}
      onClose={onClose}
      width={560}
      title={asset ? `Điều chỉnh tài sản ${asset.code}` : 'Điều chỉnh tài sản'}
    >
      {(form) => asset && <AdjustForm key={asset.id} asset={asset} {...form} />}
    </FormDrawer>
  );
}
