'use client';

import { RotateCcw } from 'lucide-react';
import { Input } from '@/components';
import { Select, Tag } from '@/components-remake';
import { PriceBreakdown, PriceFlags, SupplierPriceChecklist, WallThicknessInput } from '@/components/supplier-price';
import { SUPPLIER_PRODUCT_TYPE_MAP } from '@/config';
import type { SupplierDoor } from '@/types';
import { getPriceListErrorMessage } from '@/utils/supplier-price';
import type { SupplierPricingState } from './use-supplier-pricing';

interface Props {
  supplierId: number | null;
  door: SupplierDoor | null;
  pricing: SupplierPricingState;
}

// Khối "Giá vốn NCC": chọn sản phẩm cơ bản + hạng mục phát sinh, hiện giá Backend tính, cho nhập tay (đánh dấu nhập tay)
export function SupplierPricePanel({ supplierId, door, pricing: p }: Props) {
  const hasList = !!p.catalog;
  const manualTouched = p.manualCost !== null;

  return (
    <div className="flex flex-col gap-3 rounded-block border border-slate-200 bg-white p-3">
      <p className="text-xs font-semibold text-slate-700">Giá vốn NCC (VNĐ/bộ)</p>

      {!supplierId && <p className="text-sm text-slate-500">Chọn nhà cung cấp để lấy bảng giá đại lý.</p>}
      {supplierId && p.isLoadingCatalog && <p className="text-sm text-slate-500">Đang tải bảng giá đại lý...</p>}

      {supplierId && !p.isLoadingCatalog && !hasList && (
        <p className="rounded-control border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Chưa có bảng giá đại lý đang hiệu lực (hoặc bạn không có quyền xem chi tiết). Nhập giá vốn tổng bên dưới; để trống thì hệ thống dùng đơn giá dự phòng theo m² của mẫu cửa.
        </p>
      )}

      {hasList && p.catalog && (
        <>
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">
              {p.catalog.priceList.name} <span className="font-normal text-slate-500">· v{p.catalog.priceList.version}</span>
              {door?.productType && <Tag tone="violet">{SUPPLIER_PRODUCT_TYPE_MAP[door.productType]}</Tag>}
            </p>
            <PriceFlags includesShipping={p.catalog.priceList.includesShipping} includesInstallation={p.catalog.priceList.includesInstallation} />
          </div>

          <Select
            side
            label="Sản phẩm cơ bản"
            value={p.baseItemCode}
            options={p.bases.map((b) => ({ value: b.code, label: `${b.code} · ${b.name}` }))}
            clearLabel="Tự chọn theo kích thước"
            onChange={p.setBaseItemCode}
          />

          {p.requiresWall && <WallThicknessInput value={p.wallThicknessMm} onChange={p.setWallThicknessMm} />}

          <SupplierPriceChecklist
            items={p.items}
            allowedCodes={p.allowedCodes}
            baseItem={p.baseItem}
            selections={p.selections}
            onChange={p.setSelections}
          />

          {p.quoteError ? (
            <p className="rounded-control border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {getPriceListErrorMessage(p.quoteError, 'Không tính được giá theo bảng giá')}
            </p>
          ) : p.quote ? (
            <div className={p.isQuoting ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <PriceBreakdown breakdown={p.quote} compact />
            </div>
          ) : (
            <p className="text-sm text-slate-500">Nhập chiều rộng và chiều cao để tính giá.</p>
          )}
        </>
      )}

      {supplierId && !p.isLoadingCatalog && (
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="supplier-manual-cost" className="text-xs font-semibold text-slate-700">
              {hasList ? 'Nhập tay giá vốn (ghi đè bảng giá)' : 'Giá vốn tổng'}
            </label>
            {manualTouched && hasList && (
              <button
                type="button"
                onClick={() => p.setManualCost(null)}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
              >
                <RotateCcw className="size-3" />
                <span>Tính lại theo bảng giá</span>
              </button>
            )}
          </div>
          <Input
            id="supplier-manual-cost"
            type="number"
            min={0}
            placeholder={hasList ? 'Để trống = dùng giá theo bảng giá' : 'Để trống = dùng đơn giá dự phòng'}
            value={p.manualCost ?? ''}
            onChange={(e) => p.setManualCost(e.target.value === '' ? null : e.target.value)}
            className="text-right tabular-nums"
          />
          {manualTouched && hasList && <p className="mt-1 text-xs text-amber-800">Giá nhập tay sẽ được đánh dấu &ldquo;nhập tay&rdquo; trên vị trí cửa.</p>}
        </div>
      )}
    </div>
  );
}
