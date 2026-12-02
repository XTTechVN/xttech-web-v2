import { DrawerSection, InfoRow } from '@/components-remake';
import {
  FIXED_ASSET_ACQUISITION_MAP,
  FIXED_ASSET_GROUP_MAP,
  FIXED_ASSET_METHOD_MAP,
  FIXED_ASSET_USAGE_GROUP_MAP,
} from '@/config/finance-fixed-asset';
import type { FixedAsset } from '@/types';
import { formatAssetAmount, formatAssetDate, formatPeriodKey } from '@/utils/finance';
import { FixedAssetStatusTags } from './fixed-asset-status-tags';

const MONEY = 'font-mono tabular-nums';

function Rows({ children }: { children: React.ReactNode }) {
  return <dl className="flex flex-col gap-2">{children}</dl>;
}

const orDash = (v: string | number | null | undefined) => (v === null || v === undefined || v === '' ? '—' : v);

/** Các khối thông tin của một tài sản cố định, dùng trong drawer chi tiết */
export function FixedAssetInfoSections({ asset }: { asset: FixedAsset }) {
  const group = FIXED_ASSET_GROUP_MAP[asset.assetGroup];
  const method = FIXED_ASSET_METHOD_MAP[asset.depreciationMethod];
  const usage = FIXED_ASSET_USAGE_GROUP_MAP[asset.usageGroup];

  return (
    <>
      <DrawerSection title="Thông tin tài sản">
        <Rows>
          <InfoRow label="Trạng thái">
            <FixedAssetStatusTags status={asset.status} state={asset.depreciationState} />
          </InfoRow>
          <InfoRow label="Nhóm tài sản">
            {group?.label ?? asset.assetGroup}
            <span className="ml-1.5 text-xs text-slate-500">
              TK {orDash(asset.assetAccountCode)} / hao mòn {orDash(asset.accumulatedAccountCode)}
            </span>
          </InfoRow>
          <InfoRow label="Bộ phận SD">{usage?.label ?? asset.usageGroup}</InfoRow>
          <InfoRow label="Hình thức">
            {FIXED_ASSET_ACQUISITION_MAP[asset.acquisitionType]?.label ?? asset.acquisitionType}
          </InfoRow>
          <InfoRow label="Ngày mua">{formatAssetDate(asset.acquisitionDate)}</InfoRow>
          <InfoRow label="Ngày đưa vào SD">{formatAssetDate(asset.inServiceDate)}</InfoRow>
          <InfoRow label="Phiếu mua">{orDash(asset.acquisitionVoucherNo)}</InfoRow>
          <InfoRow label="Nhà cung cấp">{orDash(asset.supplierName)}</InfoRow>
          <InfoRow label="Số máy / seri">{orDash(asset.serialNo)}</InfoRow>
          <InfoRow label="Nhà sản xuất">{orDash(asset.manufacturer)}</InfoRow>
          <InfoRow label="Năm sản xuất">{orDash(asset.manufactureYear)}</InfoRow>
          <InfoRow label="Vị trí">{orDash(asset.location)}</InfoRow>
          {asset.description && <InfoRow label="Ghi chú">{asset.description}</InfoRow>}
        </Rows>
      </DrawerSection>

      <DrawerSection title="Giá trị và khấu hao">
        <Rows>
          <InfoRow label="Nguyên giá">
            <span className={MONEY}>{formatAssetAmount(asset.originalCost)}</span>
          </InfoRow>
          <InfoRow label="Giá trị thanh lý">
            <span className={MONEY}>{formatAssetAmount(asset.residualValue)}</span>
          </InfoRow>
          <InfoRow label="Hao mòn lũy kế">
            <span className={MONEY}>{formatAssetAmount(asset.accumulatedDepreciation)}</span>
          </InfoRow>
          <InfoRow label="Giá trị còn lại">
            <span className={`${MONEY} font-semibold text-primary`}>{formatAssetAmount(asset.bookValue)}</span>
          </InfoRow>
          <InfoRow label="Phương pháp">
            {method?.label ?? asset.depreciationMethod}
            {asset.decliningCoefficient !== null && (
              <span className="ml-1.5 text-xs text-slate-500">hệ số {asset.decliningCoefficient}</span>
            )}
          </InfoRow>
          <InfoRow label="Thời gian SD">
            {asset.isDepreciable ? `${orDash(asset.usefulLifeMonths)} tháng` : 'Không khấu hao'}
          </InfoRow>
          <InfoRow label="Bắt đầu trích">{formatAssetDate(asset.depreciationStartDate)}</InfoRow>
          <InfoRow label="Còn lại">{asset.isDepreciable ? `${asset.remainingMonths} tháng` : '—'}</InfoRow>
          <InfoRow label="Mức kỳ tới">
            <span className={MONEY}>
              {asset.nextMonthlyAmount === null ? '—' : formatAssetAmount(asset.nextMonthlyAmount)}
            </span>
          </InfoRow>
          <InfoRow label="Kỳ gần nhất">{formatPeriodKey(asset.lastDepreciatedPeriod)}</InfoRow>
          {asset.acquisitionType === 'opening' && (
            <InfoRow label="Hao mòn đầu kỳ">
              <span className={MONEY}>{formatAssetAmount(asset.openingAccumulated)}</span>
              <span className="ml-1.5 text-xs text-slate-500">chốt {formatAssetDate(asset.openingAsOf)}</span>
            </InfoRow>
          )}
        </Rows>
      </DrawerSection>

      <DrawerSection title="Đơn vị chịu chi phí">
        <Rows>
          <InfoRow label="Bộ phận">{orDash(asset.departmentName)}</InfoRow>
          <InfoRow label="Công trình">{orDash(asset.projectCode)}</InfoRow>
          <InfoRow label="Khoản mục">{orDash(asset.costItemName)}</InfoRow>
          <InfoRow label="TK chi phí">{orDash(asset.expenseAccountCode)}</InfoRow>
          <InfoRow label="Trần nguyên giá thuế">
            <span className={MONEY}>
              {asset.taxCostLimit === null ? '—' : formatAssetAmount(asset.taxCostLimit)}
            </span>
          </InfoRow>
        </Rows>
      </DrawerSection>

      {asset.status === 'disposed' && (
        <DrawerSection title="Thanh lý">
          <Rows>
            <InfoRow label="Ngày thanh lý">{formatAssetDate(asset.disposedAt)}</InfoRow>
            <InfoRow label="Phiếu thanh lý">{orDash(asset.disposalVoucherNo)}</InfoRow>
            <InfoRow label="Thu thanh lý">
              <span className={MONEY}>{formatAssetAmount(asset.disposalProceeds)}</span>
            </InfoRow>
            <InfoRow label="Lãi / lỗ">
              <span
                className={`${MONEY} font-semibold ${(asset.disposalGainLoss ?? 0) < 0 ? 'text-red-700' : 'text-emerald-700'}`}
              >
                {formatAssetAmount(asset.disposalGainLoss)}
              </span>
            </InfoRow>
          </Rows>
        </DrawerSection>
      )}
    </>
  );
}
