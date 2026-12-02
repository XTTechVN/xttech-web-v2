'use client';

import { Alert, CurrencyInput, Input, Switch } from '@/components';
import { Button, DateTimeField, DrawerSection, Select } from '@/components-remake';
import {
  DECLINING_MIN_LIFE_MONTHS,
  FIXED_ASSET_METHOD_OPTIONS,
} from '@/config/finance-fixed-asset';
import type { FixedAssetDepreciationMethod } from '@/types';
import {
  firstDayOfNextMonth,
  getDecliningCoefficient,
  isFirstDayOfMonth,
  isLastDayOfMonth,
  suggestRemainingMonths,
} from '@/utils/finance';
import type { FixedAssetFormSectionProps } from './fixed-asset-form-sections';
import { getUsefulLife, startsMidMonth } from './fixed-asset-form.helpers';

const GRID = 'grid grid-cols-1 gap-3 sm:grid-cols-2';

function MethodNotes({ values }: Pick<FixedAssetFormSectionProps, 'values'>) {
  const life = getUsefulLife(values);
  if (values.depreciationMethod !== 'declining_balance') {
    return startsMidMonth(values) ? (
      <p className="text-xs text-slate-500">
        Ngày bắt đầu không phải mùng 1: tháng đầu tính theo số ngày thực tế (gồm ngày bắt đầu). Muốn tròn tháng, bắt đầu từ mùng 1 tháng sau.
      </p>
    ) : null;
  }
  return (
    <div className="space-y-1.5">
      {life !== null && life >= DECLINING_MIN_LIFE_MONTHS && (
        <p className="text-xs text-slate-600">
          Hệ số dự kiến <strong>{getDecliningCoefficient(life)}</strong> theo thời gian sử dụng {life} tháng (hệ số thật do hệ thống chốt khi lưu).
        </p>
      )}
      {life !== null && life < DECLINING_MIN_LIFE_MONTHS && (
        <Alert variant="danger">Số dư giảm dần chỉ áp dụng khi thời gian sử dụng từ {DECLINING_MIN_LIFE_MONTHS} tháng.</Alert>
      )}
      {values.depreciationStartDate !== '' && !isFirstDayOfMonth(values.depreciationStartDate) && (
        <Alert variant="danger">Số dư giảm dần phải bắt đầu trích từ ngày 1 của tháng.</Alert>
      )}
      {values.assetGroup !== 'machinery' && (
        <Alert variant="warning">
          Số dư giảm dần chỉ dành cho máy móc, thiết bị (hoặc dụng cụ đo lường thí nghiệm) đầu tư mới. Kế toán chịu trách nhiệm đăng ký phương pháp này với cơ quan thuế.
        </Alert>
      )}
    </div>
  );
}

function OpeningFields({ values, set, locked }: FixedAssetFormSectionProps) {
  const life = getUsefulLife(values);
  const suggested =
    life !== null && values.depreciationStartDate && values.openingAsOf
      ? suggestRemainingMonths(values.depreciationStartDate, values.openingAsOf, life)
      : null;

  return (
    <div className="space-y-3 rounded-control border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-semibold text-slate-700">Tài sản có sẵn: số liệu tại ngày chốt</p>
      <div className={GRID}>
        <CurrencyInput
          label="Hao mòn lũy kế đầu kỳ (VNĐ)"
          fullWidth
          disabled={locked}
          value={values.openingAccumulated || ''}
          className="text-right font-mono tabular-nums"
          onChange={(v) => set('openingAccumulated', v)}
        />
        <DateTimeField
          label="Ngày chốt số liệu (cuối tháng) *"
          disabled={locked}
          value={values.openingAsOf}
          onChange={(v) => set('openingAsOf', v)}
          error={values.openingAsOf && !isLastDayOfMonth(values.openingAsOf) ? 'Phải là ngày cuối tháng' : undefined}
        />
      </div>
      {values.isDepreciable && (
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto]">
          <Input
            label="Số tháng còn lại phải khấu hao *"
            fullWidth
            type="number"
            inputMode="numeric"
            min={0}
            disabled={locked}
            value={values.openingRemainingMonths}
            onChange={(e) => set('openingRemainingMonths', e.target.value)}
          />
          <Button
            variant="outline"
            disabled={locked || suggested === null}
            onClick={() => suggested !== null && set('openingRemainingMonths', String(suggested))}
          >
            {suggested === null ? 'Gợi ý số tháng' : `Gợi ý: ${suggested} tháng`}
          </Button>
        </div>
      )}
      <p className="text-xs text-slate-500">
        Hệ thống tính tiếp từ kỳ ngay sau ngày chốt và không ghi sổ cái cho phần đầu kỳ: nhập số dư TK 211x / 214x ở Số dư đầu kỳ, khung đối soát phía trên sẽ báo nếu lệch. Với số dư giảm dần, kỳ đầu hệ thống được coi là đầu một năm sử dụng (xấp xỉ).
      </p>
    </div>
  );
}

/** Phần 2: giá trị và khấu hao */
export function FixedAssetValueSection(props: FixedAssetFormSectionProps) {
  const { values, set, locked } = props;
  const life = getUsefulLife(values);

  return (
    <DrawerSection title="2. Giá trị và khấu hao">
      <div className={GRID}>
        <CurrencyInput
          label="Nguyên giá (VNĐ) *"
          fullWidth
          disabled={locked}
          value={values.originalCost || ''}
          className="text-right font-mono tabular-nums"
          onChange={(v) => set('originalCost', v)}
        />
        <CurrencyInput
          label="Giá trị thanh lý ước tính (VNĐ)"
          fullWidth
          disabled={locked}
          value={values.residualValue || ''}
          className="text-right font-mono tabular-nums"
          onChange={(v) => set('residualValue', v)}
        />
      </div>

      <Switch
        label="Tài sản có khấu hao"
        checked={values.isDepreciable}
        disabled={locked}
        onChange={(e) => set('isDepreciable', e.target.checked)}
      />

      {values.isDepreciable && (
        <>
          <div className={GRID}>
            <Input
              label="Thời gian sử dụng (tháng) *"
              fullWidth
              type="number"
              inputMode="numeric"
              min={1}
              max={1200}
              disabled={locked}
              value={values.usefulLifeMonths}
              onChange={(e) => set('usefulLifeMonths', e.target.value)}
            />
            <Select
              side
              label="Phương pháp khấu hao *"
              value={values.depreciationMethod}
              options={FIXED_ASSET_METHOD_OPTIONS}
              disabled={locked}
              onChange={(v) => set('depreciationMethod', v as FixedAssetDepreciationMethod)}
            />
          </div>
          {life !== null && life > 0 && (
            <p className="-mt-1 text-xs text-slate-500">
              {Math.floor(life / 12)} năm {life % 12} tháng
            </p>
          )}
          <MethodNotes values={values} />
        </>
      )}

      {values.isDepreciable && (
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto]">
          <DateTimeField
            label="Ngày bắt đầu trích khấu hao *"
            disabled={locked}
            value={values.depreciationStartDate}
            onChange={(v) => set('depreciationStartDate', v)}
          />
          <Button
            variant="outline"
            disabled={locked || !values.inServiceDate}
            onClick={() => set('depreciationStartDate', firstDayOfNextMonth(values.inServiceDate))}
          >
            Tròn tháng: ngày 1 tháng sau
          </Button>
        </div>
      )}

      {values.acquisitionType === 'opening' && <OpeningFields {...props} />}
    </DrawerSection>
  );
}
