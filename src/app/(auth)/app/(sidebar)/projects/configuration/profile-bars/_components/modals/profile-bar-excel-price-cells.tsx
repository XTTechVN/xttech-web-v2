import { DeferredInput } from '@/components/excel-grid';
import { PROFILE_PRICING_MODE_OPTIONS, PROFILE_PRICING_UNIT_SUFFIX_MAP } from '@/config';
import type { ProfileBarExcelItemData, ProfileBarExcelPreviewRow, ProfilePricingMode } from '@/types';

interface Props {
  row: ProfileBarExcelPreviewRow;
  onUpdateCell: (rowIndex: number, patch: Partial<ProfileBarExcelItemData>) => void;
}

// Hai cột "Cách tính giá" và "Đơn giá cố định" của một dòng nhập Excel
export function ProfileBarExcelPriceCells({ row, onUpdateCell }: Props) {
  const mode = row.data.pricingMode ?? 'by_weight';
  const isKnown = PROFILE_PRICING_MODE_OPTIONS.some((o) => o.value === mode);
  const oldMode = row.action === 'UPDATE' ? row.oldData?.pricingMode : undefined;
  const oldPrice = row.action === 'UPDATE' ? row.oldData?.overrideUnitPrice : undefined;

  return (
    <>
      <td className="p-1.5">
        <select
          aria-label="Cách tính giá"
          value={mode}
          // Đổi cách tính thì đơn vị của đơn giá đổi theo, bắt nhập lại
          onChange={(e) => onUpdateCell(row.rowIndex, { pricingMode: e.target.value as ProfilePricingMode, overrideUnitPrice: null })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs"
        >
          {!isKnown && <option value={mode}>Không hợp lệ: {mode}</option>}
          {PROFILE_PRICING_MODE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {oldMode && oldMode !== mode && (
          <div className="text-[10px] text-amber-600 mt-0.5">Cũ: {PROFILE_PRICING_UNIT_SUFFIX_MAP[oldMode]}</div>
        )}
      </td>
      <td className="p-1.5">
        {mode === 'by_weight' ? (
          <span className="block text-right text-slate-400">–</span>
        ) : (
          <DeferredInput
            type="number"
            aria-label="Đơn giá cố định"
            value={row.data.overrideUnitPrice ?? ''}
            onCommit={(raw) => onUpdateCell(row.rowIndex, { overrideUnitPrice: raw === '' ? null : Math.round(Number(raw)) })}
            placeholder={PROFILE_PRICING_UNIT_SUFFIX_MAP[mode]}
            className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs text-right tabular-nums"
          />
        )}
        {oldPrice != null && oldPrice !== row.data.overrideUnitPrice && (
          <div className="text-[10px] text-amber-600 text-right mt-0.5">Cũ: {oldPrice.toLocaleString('vi-VN')}</div>
        )}
      </td>
    </>
  );
}
