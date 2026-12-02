'use client';

import { CurrencyInput, Input, Textarea } from '@/components';
import { Button, DateTimeField, DrawerSection, Select } from '@/components-remake';
import {
  CAR_COST_CAP_DEFAULT,
  FIXED_ASSET_ACQUISITION_OPTIONS,
  FIXED_ASSET_USAGE_GROUP_MAP,
  FIXED_ASSET_USAGE_GROUP_OPTIONS,
  getFixedAssetGroupOptions,
} from '@/config/finance-fixed-asset';
import { useFinanceSetting, useFixedAssetLookups } from '@/hooks/finance';
import type { FixedAssetAcquisitionType, FixedAssetGroup, FixedAssetUsageGroup } from '@/types';
import { formatAssetAmount } from '@/utils/finance';
import { EXPENSE_ACCOUNT_PREFIXES, type FixedAssetFormValues } from './fixed-asset-form.constants';

export interface FixedAssetFormSectionProps {
  values: FixedAssetFormValues;
  set: <K extends keyof FixedAssetFormValues>(key: K, value: FixedAssetFormValues[K]) => void;
  /** Tài sản đã có khấu hao ghi sổ: khóa nhóm, bộ phận, TK chi phí và nhóm trường tài chính */
  locked: boolean;
}

const GRID = 'grid grid-cols-1 gap-3 sm:grid-cols-2';

/** Phần 1: thông tin tài sản */
export function FixedAssetInfoSection({ values, set, locked }: FixedAssetFormSectionProps) {
  const regime = useFinanceSetting()?.accountingRegime;
  const { suppliers } = useFixedAssetLookups();
  const groupOptions = getFixedAssetGroupOptions(regime);

  return (
    <DrawerSection title="1. Thông tin tài sản">
      <div className={GRID}>
        <Input
          label="Mã tài sản"
          fullWidth
          value={values.code}
          placeholder="Để trống: hệ thống tự sinh TSCD-năm-số"
          onChange={(e) => set('code', e.target.value)}
        />
        <Input
          label="Tên tài sản *"
          fullWidth
          value={values.name}
          placeholder="VD: Máy cắt nhôm hai đầu"
          onChange={(e) => set('name', e.target.value)}
        />
      </div>
      <div className={GRID}>
        <Select
          side
          label="Nhóm tài sản *"
          value={values.assetGroup}
          options={groupOptions}
          disabled={locked}
          onChange={(v) => set('assetGroup', v as FixedAssetGroup)}
        />
        <Select
          side
          label="Bộ phận sử dụng *"
          value={values.usageGroup}
          options={FIXED_ASSET_USAGE_GROUP_OPTIONS}
          disabled={locked}
          onChange={(v) => set('usageGroup', v as FixedAssetUsageGroup)}
        />
      </div>
      <Select
        side
        label="Hình thức *"
        value={values.acquisitionType}
        options={FIXED_ASSET_ACQUISITION_OPTIONS}
        disabled={locked}
        onChange={(v) => set('acquisitionType', v as FixedAssetAcquisitionType)}
      />
      <div className={GRID}>
        <DateTimeField
          label="Ngày mua / ghi tăng"
          value={values.acquisitionDate}
          onChange={(v) => set('acquisitionDate', v)}
        />
        <DateTimeField
          label="Ngày đưa vào sử dụng *"
          value={values.inServiceDate}
          onChange={(v) => set('inServiceDate', v)}
        />
      </div>
      <div className={GRID}>
        <Select
          side
          searchable
          label="Nhà cung cấp"
          value={values.supplierId}
          clearLabel="Không chọn"
          placeholder="Không chọn"
          options={suppliers.map((s) => ({ value: String(s.id), label: s.name }))}
          onChange={(v) => set('supplierId', v)}
        />
        <Input
          label="Vị trí đặt tài sản"
          fullWidth
          value={values.location}
          placeholder="VD: Xưởng 1"
          onChange={(e) => set('location', e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Input
          label="Số máy / seri"
          fullWidth
          value={values.serialNo}
          onChange={(e) => set('serialNo', e.target.value)}
        />
        <Input
          label="Nhà sản xuất"
          fullWidth
          value={values.manufacturer}
          onChange={(e) => set('manufacturer', e.target.value)}
        />
        <Input
          label="Năm sản xuất"
          fullWidth
          type="number"
          inputMode="numeric"
          min={1900}
          max={2100}
          value={values.manufactureYear}
          onChange={(e) => set('manufactureYear', e.target.value)}
        />
      </div>
      <Textarea
        label="Ghi chú"
        fullWidth
        rows={2}
        value={values.description}
        onChange={(e) => set('description', e.target.value)}
      />
    </DrawerSection>
  );
}

/** Phần 3: đơn vị chịu chi phí */
export function FixedAssetCostCenterSection({ values, set, locked }: FixedAssetFormSectionProps) {
  const { departments, projects, costItems, accounts } = useFixedAssetLookups();
  const expenseAccounts = accounts.filter(
    (a) => a.isPostable && EXPENSE_ACCOUNT_PREFIXES.some((p) => a.accountCode.startsWith(p)),
  );
  const usage = FIXED_ASSET_USAGE_GROUP_MAP[values.usageGroup];

  return (
    <DrawerSection title="3. Đơn vị chịu chi phí" hint="Khấu hao hạch toán vào đây">
      <p className="text-xs text-slate-500">
        TK chi phí mặc định theo bộ phận sử dụng: {usage?.hint}. Chỉ chọn TK chi phí bên dưới khi cần ghi đè.
      </p>
      <div className={GRID}>
        <Select
          side
          searchable
          label="Bộ phận / phòng ban"
          value={values.departmentId}
          clearLabel="Không chọn"
          placeholder="Không chọn"
          options={departments.map((d) => ({ value: String(d.id), label: d.name }))}
          onChange={(v) => set('departmentId', v)}
        />
        <Select
          side
          searchable
          label="Công trình"
          value={values.projectId}
          clearLabel="Không chọn"
          placeholder="Không chọn"
          options={projects.map((p) => ({ value: String(p.id), label: `${p.code} - ${p.name}` }))}
          onChange={(v) => set('projectId', v)}
        />
      </div>
      {values.usageGroup === 'production' && values.projectId && (
        <p className="text-xs text-amber-700">
          Tài sản xưởng nên để trống công trình: khấu hao sẽ vào chi phí chung rồi mới phân bổ theo công trình.
        </p>
      )}
      <div className={GRID}>
        <Select
          side
          searchable
          label="Khoản mục chi phí"
          value={values.costItemId}
          clearLabel="Không chọn"
          placeholder="Không chọn"
          options={costItems.map((c) => ({ value: String(c.id), label: `${c.code} - ${c.name}` }))}
          onChange={(v) => set('costItemId', v)}
        />
        <Select
          side
          searchable
          label="TK chi phí (ghi đè)"
          value={values.expenseAccountId}
          clearLabel="Theo bộ phận sử dụng"
          placeholder="Theo bộ phận sử dụng"
          disabled={locked}
          options={expenseAccounts.map((a) => ({ value: String(a.id), label: `${a.accountCode} - ${a.name}` }))}
          onChange={(v) => set('expenseAccountId', v)}
        />
      </div>
    </DrawerSection>
  );
}

/** Phần 4: thuế */
export function FixedAssetTaxSection({ values, set }: FixedAssetFormSectionProps) {
  const isVehicle = values.assetGroup === 'vehicle';
  return (
    <DrawerSection title="4. Thuế" hint="Tùy chọn">
      <CurrencyInput
        label="Nguyên giá tối đa được trừ thuế (VNĐ)"
        fullWidth
        value={values.taxCostLimit || ''}
        className="text-right font-mono tabular-nums"
        onChange={(v) => set('taxCostLimit', v)}
      />
      <p className="text-xs text-slate-500">
        Phần khấu hao ứng với nguyên giá vượt mức này ghi nhận là chi phí không được trừ (B4). Để trống nếu không giới hạn.
      </p>
      {isVehicle && values.taxCostLimit === 0 && (
        <div>
          <Button variant="outline" onClick={() => set('taxCostLimit', CAR_COST_CAP_DEFAULT)}>
            {`Điền trần xe ô tô ${formatAssetAmount(CAR_COST_CAP_DEFAULT)}`}
          </Button>
          <p className="mt-1 text-xs text-slate-500">
            Chỉ áp dụng xe từ 9 chỗ trở xuống không dùng kinh doanh vận tải; kế toán trưởng cần đối chiếu quy định hiện hành.
          </p>
        </div>
      )}
    </DrawerSection>
  );
}
