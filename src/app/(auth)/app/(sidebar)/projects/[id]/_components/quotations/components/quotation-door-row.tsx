'use client';

import React from 'react';
import { DOOR_FULFILLMENT_TYPE_MAP, FIXED_DOOR_TYPES, POSITION_COST_STATUS_MAP } from '@/config';
import type { QuotationDoorItemSnapshot } from '@/types';
import { formatCurrency, formatMoneyInput, onlyDigits } from '@/utils';
import {
  getBaseSellingPrice,
  getBaseSuggestedPrice,
  isSeparatedManual,
} from '../utils/quotation-form-utils';
import {
  getSavedUnitPriceM2,
  getSuggestedUnitPriceM2,
  getSavedDoorUnitPriceM2,
  getSuggestedDoorUnitPriceM2,
} from '../utils/quotation-price-drafts';
import type { useQuotationPriceDrafts } from '../hooks/use-quotation-price-drafts';

type PriceDrafts = ReturnType<typeof useQuotationPriceDrafts>;

interface QuotationDoorRowProps {
  item: QuotationDoorItemSnapshot;
  isSeparated: boolean;
  isLocked: boolean;
  drafts: PriceDrafts;
  /** Ẩn giá vốn: cột Chi phí vốn, cảnh báo thấp hơn chi phí, tô đỏ (thiếu quyền xem đủ giá vốn) */
  hideCost?: boolean;
  /** Cột chọn cửa để áp dụng đơn giá nhanh; `onToggleSelect` undefined thì không hiện cột */
  isSelected?: boolean;
  onToggleSelect?: () => void;
}

const INPUT_CLASS =
  'text-right text-xs font-semibold tabular-nums placeholder:font-normal placeholder:text-slate-400 border rounded px-2 py-1 outline-none focus:border-primary disabled:bg-slate-50';

export function QuotationDoorRow({
  item,
  isSeparated,
  isLocked,
  drafts,
  hideCost = false,
  isSelected = false,
  onToggleSelect,
}: QuotationDoorRowProps) {
  const isOutsourced = item.fulfillmentType === 'outsourced';
  const isEstimated = isOutsourced && item.costStatus === 'estimated';
  const isBelowCost = !hideCost && drafts.isBelowCostLive(item);
  const id = item.positionId;
  const isManual = isSeparatedManual(item);
  const isLiveManual = drafts.isManualLive(item);
  const costPrice = item.costPrice ?? 0;
  const costPerM2 = item.areaM2 > 0 ? Math.round(costPrice / item.areaM2) : costPrice;
  const extraGlasses = item.extraGlassesDetail ?? [];
  // Cảnh báo thiếu phụ kiện dựa vào giá vốn nên chỉ đánh giá khi có dữ liệu giá vốn
  const isMissingAccessories =
    !hideCost &&
    !isOutsourced &&
    item.accessoryCost === 0 &&
    (item.accessoriesDetail?.length ?? 0) === 0 &&
    !FIXED_DOOR_TYPES.has(item.doorType ?? '');
  // Kính bổ sung đọc từ tầng ngoài của item (đã camelize), không đọc extraGlassesDetail
  const extraGlassLive = drafts.getExtraGlassLive(item);
  const hasExtraGlass =
    !isOutsourced &&
    (extraGlassLive > 0 ||
      (item.extraGlassSuggestedPrice ?? 0) > 0 ||
      (item.extraGlassSellingPrice ?? 0) > 0);
  const hasSeparatedDraft = drafts.doorTotalDrafts[id] !== undefined || drafts.accDrafts[id] !== undefined;
  const useSuggestedExtra = isSeparated
    ? (hasSeparatedDraft || !isManual)
    : (drafts.totalDrafts[id] === '' || !item.isManuallyEdited);

  return (
    <tr className={`border-b border-slate-100 ${isBelowCost ? 'bg-red-50/60' : 'hover:bg-slate-50/60'}`}>
      {onToggleSelect && (
        <td className="py-2 pl-3 pr-1 w-8">
          <input
            type="checkbox"
            checked={isSelected}
            disabled={isOutsourced}
            onChange={onToggleSelect}
            title={isOutsourced ? 'Cửa nhập NCC tính theo bộ, không áp dụng đơn giá m²' : 'Chọn cửa này'}
            aria-label={`Chọn ${item.positionCode}`}
            className="h-3.5 w-3.5 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-40"
          />
        </td>
      )}
      <td className="py-2 px-2">
        <div className="whitespace-nowrap">
          <span className="font-semibold text-slate-800">{item.positionCode}</span>
          <span className="text-slate-500"> · {item.doorName}</span>
        </div>
        {isOutsourced && (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${DOOR_FULFILLMENT_TYPE_MAP.outsourced.badgeClass}`}>
              {DOOR_FULFILLMENT_TYPE_MAP.outsourced.shortLabel}
            </span>
            {item.supplierName && (
              <span className="text-xs text-slate-600 font-medium truncate max-w-[140px]">
                {item.supplierName}
              </span>
            )}
            {isEstimated && !hideCost && (
              <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${POSITION_COST_STATUS_MAP.estimated.badgeClass}`}>
                {POSITION_COST_STATUS_MAP.estimated.shortLabel}
              </span>
            )}
          </div>
        )}
        {isMissingAccessories && (
          <div className="mt-1 text-xs text-amber-600">Chưa cấu hình phụ kiện</div>
        )}
        {extraGlasses.length > 0 && (
          <div className="mt-1 space-y-0.5 text-xs text-slate-600">
            {extraGlasses.map((eg, idx) => (
              <div key={`${eg.glassId ?? eg.glassName}-${idx}`} className="flex flex-wrap items-center gap-1">
                <span className="px-1.5 py-0.2 rounded bg-sky-50 text-sky-700 border border-sky-200 text-xs font-semibold">
                  Bổ sung
                </span>
                <span className="font-medium text-slate-700">
                  {eg.glassCode ? `${eg.glassCode} · ` : ''}
                  {eg.glassName}
                </span>
                <span className="tabular-nums text-slate-500">
                  ({(eg.areaM2 ?? 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} m² ·{' '}
                  {formatCurrency((useSuggestedExtra ? eg.suggestedPrice : eg.sellingPrice) ?? 0)})
                </span>
              </div>
            ))}
            {!isSeparated && (
              <p className="text-xs italic text-slate-500">
                Giá nhập là giá bộ cửa. Kính bổ sung được cộng riêng theo giá gợi ý và hiện thành dòng riêng ở Xem trước / Excel.
              </p>
            )}
          </div>
        )}
      </td>

      <td className="py-2 px-2 whitespace-nowrap text-slate-600 tabular-nums">
        {item.width} x {item.height}
      </td>

      <td className="py-2 px-2 whitespace-nowrap text-right text-slate-600">
        <span className="tabular-nums">{(item.areaM2 ?? 0).toLocaleString('vi-VN')}</span>
        {isOutsourced && (
          <span className="block text-xs font-medium text-primary">ĐVT: Bộ</span>
        )}
      </td>

      {!hideCost && (
        <td className="py-2 px-2 whitespace-nowrap text-right text-slate-700">
          <span className="font-semibold tabular-nums">{formatCurrency(costPrice)}</span>
          <span className="block text-xs text-slate-400 font-normal">
            {isOutsourced
              ? isEstimated
                ? 'Tạm tính NCC / bộ'
                : 'Giá nhập / bộ'
              : `~${formatCurrency(costPerM2)}/m²`}
          </span>
        </td>
      )}

      {isSeparated ? (
        <>
          <td className="py-2 px-2 whitespace-nowrap text-right">
            {isOutsourced ? (
              <div>
                <DraftPriceInput
                  disabled={isLocked}
                  suggested={item.doorOnlySuggestedPrice}
                  draft={drafts.doorTotalDrafts[id]}
                  savedValue={isManual ? item.doorOnlySellingPrice : undefined}
                  onChange={(digits) => drafts.setDoorTotalPriceDraft(item, digits)}
                  widthClass="w-32"
                />
                <span className="block text-xs text-slate-400 mt-0.5">đ/bộ (trọn bộ)</span>
              </div>
            ) : (
              <DraftPriceInput
                disabled={isLocked}
                suggested={getSuggestedDoorUnitPriceM2(item)}
                draft={drafts.doorUnitM2Drafts[id]}
                savedValue={isManual ? getSavedDoorUnitPriceM2(item) : undefined}
                onChange={(digits) => drafts.setDoorUnitPriceM2Draft(item, digits)}
                widthClass="w-28"
              />
            )}
          </td>
          <td className="py-2 px-2 whitespace-nowrap text-right">
            {isOutsourced ? (
              <div className="text-slate-400">
                <span className="tabular-nums font-medium">0 đ</span>
                <span className="block text-xs">Gồm theo bộ</span>
              </div>
            ) : (
              <DraftPriceInput
                disabled={isLocked}
                suggested={item.accessorySuggestedPrice}
                draft={drafts.accDrafts[id]}
                savedValue={isManual ? item.accessorySellingPrice : undefined}
                onChange={(digits) => drafts.setAccessoryDraft(id, digits)}
                widthClass="w-28"
              />
            )}
          </td>
          <td className="py-2 px-2 whitespace-nowrap text-right">
            <span className={`font-semibold tabular-nums ${isBelowCost ? 'text-red-600' : 'text-slate-800'}`}>
              {formatCurrency(drafts.getTotalLive(item))}
            </span>
            {isLiveManual && <span className="block text-xs text-amber-600">Đã sửa giá tay</span>}
            {isBelowCost && <span className="block text-xs text-red-600">Thấp hơn chi phí</span>}
          </td>
        </>
      ) : (
        <>
          <td className="py-2 px-2 whitespace-nowrap text-right">
            {isOutsourced ? (
              <span className="text-xs font-medium text-slate-400">Theo bộ</span>
            ) : (
              <DraftPriceInput
                disabled={isLocked}
                suggested={getSuggestedUnitPriceM2(item)}
                draft={drafts.unitPriceM2Drafts[id]}
                savedValue={item.isManuallyEdited ? getSavedUnitPriceM2(item) : undefined}
                onChange={(digits) => drafts.setUnitPriceM2Draft(item, digits)}
                widthClass="w-32"
              />
            )}
          </td>
          <td className="py-2 px-2 whitespace-nowrap text-right">
            <DraftPriceInput
              disabled={isLocked}
              suggested={getBaseSuggestedPrice(item)}
              draft={drafts.totalDrafts[id]}
              savedValue={item.isManuallyEdited ? getBaseSellingPrice(item) : undefined}
              onChange={(digits) => drafts.setTotalPriceDraft(item, digits)}
              widthClass="w-32"
              isDanger={isBelowCost}
            />
            {isOutsourced && (
              <span className="block text-xs text-slate-400 mt-0.5">đ/bộ</span>
            )}
            {hasExtraGlass && (
              <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                <span className="block">+ Kính bổ sung: {formatCurrency(extraGlassLive)}</span>
                <span className={`block font-semibold ${isBelowCost ? 'text-red-600' : 'text-slate-700'}`}>
                  Tổng bộ: {formatCurrency(drafts.getTotalLive(item))}
                </span>
              </div>
            )}
            {isLiveManual && <span className="block text-xs text-amber-600">Đã sửa giá tay</span>}
            {isBelowCost && <span className="block text-xs text-red-600">Thấp hơn chi phí</span>}
          </td>
        </>
      )}
    </tr>
  );
}

interface DraftPriceInputProps {
  disabled: boolean;
  suggested: number;
  draft: string | undefined;
  savedValue: number | undefined;
  widthClass: string;
  isDanger?: boolean;
  onChange: (digits: string) => void;
}

function DraftPriceInput({
  disabled,
  suggested,
  draft,
  savedValue,
  widthClass,
  isDanger = false,
  onChange,
}: DraftPriceInputProps) {
  const displayDigits = draft ?? (savedValue !== undefined ? String(savedValue) : '');
  return (
    <input
      type="text"
      inputMode="numeric"
      disabled={disabled}
      placeholder={formatMoneyInput(String(suggested ?? 0))}
      value={formatMoneyInput(displayDigits)}
      onChange={(e) => onChange(onlyDigits(e.target.value))}
      className={`${widthClass} ${INPUT_CLASS} ${
        isDanger ? 'text-red-600 border-red-300' : 'text-slate-800 border-slate-200'
      }`}
    />
  );
}
