'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components';
import { type FormDrawerBodyProps, useFormDirty } from '@/components/finance/shared';
import { Button, DrawerBody, DrawerFooter } from '@/components-remake';
import { createFixedAsset, updateFixedAsset } from '@/actions/finance';
import type { FixedAsset } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import { firstDayOfNextMonth } from '@/utils/finance';
import { type FixedAssetFormValues, buildInitialFormValues } from './fixed-asset-form.constants';
import {
  buildCreatePayload,
  buildScheduleDraft,
  buildUpdatePayload,
  startsMidMonth,
  validateFixedAssetForm,
} from './fixed-asset-form.helpers';
import {
  FixedAssetCostCenterSection,
  FixedAssetInfoSection,
  FixedAssetTaxSection,
} from './fixed-asset-form-sections';
import { FixedAssetValueSection } from './fixed-asset-form-value-section';
import { FixedAssetSchedulePreview } from './fixed-asset-schedule-preview';

export interface FixedAssetFormProps extends FormDrawerBodyProps {
  /** Tài sản đang sửa; bỏ trống khi thêm mới */
  asset?: FixedAsset | null;
  /** Mở drawer điều chỉnh (tài sản đã có khấu hao không sửa trực tiếp nguyên giá / thời gian) */
  onRequestAdjust?: (asset: FixedAsset) => void;
  onSaved?: (asset: FixedAsset) => void;
}

/** Form thêm / sửa tài sản cố định; nằm trong `FormDrawer` */
export function FixedAssetForm({
  asset,
  onRequestAdjust,
  onSaved,
  onClose,
  onCancel,
  onDirtyChange,
}: FixedAssetFormProps) {
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [values, setValues] = useState<FixedAssetFormValues>(() => buildInitialFormValues(asset));
  // Đã có khấu hao ghi sổ: khóa nhóm trường tài chính, chỉ đổi được bằng Điều chỉnh
  const locked = Boolean(asset && asset.lastDepreciatedPeriod !== null);

  useFormDirty(values, onDirtyChange);

  const set = useCallback(
    <K extends keyof FixedAssetFormValues>(key: K, value: FixedAssetFormValues[K]) => {
      setValues((prev) => {
        const next = { ...prev, [key]: value };
        // Gợi ý sẵn "ngày 1 của tháng sau ngày đưa vào sử dụng" khi chưa chọn ngày bắt đầu
        if (key === 'inServiceDate' && !prev.depreciationStartDate && typeof value === 'string' && value) {
          next.depreciationStartDate = firstDayOfNextMonth(value);
        }
        return next;
      });
    },
    [],
  );

  const draft = useMemo(() => (locked ? null : buildScheduleDraft(values)), [locked, values]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateFixedAssetForm(values);
    if (problem) {
      showErrorToast(problem);
      return;
    }
    setSubmitting(true);
    try {
      const saved = asset
        ? await updateFixedAsset(asset.id, buildUpdatePayload(values, locked))
        : await createFixedAsset(buildCreatePayload(values));
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(asset ? 'Đã cập nhật tài sản cố định' : 'Đã khai báo tài sản cố định');
      onSaved?.(saved);
      onClose();
    } catch (err) {
      showErrorToast(err, 'Không thể lưu tài sản cố định');
    } finally {
      setSubmitting(false);
    }
  };

  const sectionProps = { values, set, locked };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-5 pt-4">
          {locked && asset && (
            <Alert variant="info" title="Tài sản đã có khấu hao ghi sổ">
              <div className="space-y-2">
                <p>
                  Nguyên giá, giá trị thanh lý, thời gian sử dụng, phương pháp và ngày bắt đầu bị khóa. Muốn đổi, dùng chức năng Điều chỉnh để giữ nguyên lịch sử đã ghi sổ.
                </p>
                {asset._can?.adjust && onRequestAdjust && (
                  <Button variant="outline" onClick={() => onRequestAdjust(asset)}>
                    Điều chỉnh nguyên giá / thời gian
                  </Button>
                )}
              </div>
            </Alert>
          )}

          <FixedAssetInfoSection {...sectionProps} />
          <FixedAssetValueSection {...sectionProps} />
          {!locked && <FixedAssetSchedulePreview draft={draft} startsMidMonth={startsMidMonth(values)} />}
          <FixedAssetCostCenterSection {...sectionProps} />
          <FixedAssetTaxSection {...sectionProps} />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel} disabled={submitting}>
            Hủy
          </Button>
          <Button type="submit" loading={submitting} className="flex-1 md:flex-none">
            {asset ? 'Lưu thay đổi' : 'Khai báo tài sản'}
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}
