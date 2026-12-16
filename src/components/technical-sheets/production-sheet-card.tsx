'use client';

import React, { useId, useMemo } from 'react';
import { DoorCadRenderer } from '@/components';
import type { ProductionSheet } from '@/types';
import { buildProductionLetterhead, cn, getFileUrl, resolvePositionVisual } from '@/utils';
import { OutsourcedSheetSpecPanel } from './outsourced-sheet-spec-panel';
import { ProductionSheetHeader } from './production-sheet-header';
import {
  ProductionSheetLeftTables,
  ProductionSheetProfilesTable,
} from './production-sheet-tables';
import {
  buildCombinedSheetAccessories,
  buildNormalizedSheetGaskets,
  extractSheetCadProps,
} from './technical-sheets.utils';

interface ProductionSheetCardProps {
  sheet: ProductionSheet;
  index: number;
  printDate?: string;
  className?: string;
  compactHeader?: boolean;
  customerName?: string | null;
  /** Trang chia sẻ công khai: ẩn thông tin nội bộ (NCC, ghi chú đo, QR, nguồn phôi). */
  publicMode?: boolean;
}

export function ProductionSheetCard({
  sheet,
  index,
  printDate = new Date().toLocaleDateString('vi-VN'),
  className = '',
  compactHeader = false,
  customerName,
  publicMode = false,
}: ProductionSheetCardProps) {
  const svgId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const isOutsourced = sheet.fulfillmentType === 'outsourced';
  const qty = Math.max(1, Number(sheet.quantity) || 1);
  const letterhead = buildProductionLetterhead(sheet.seller);

  const visual = resolvePositionVisual({
    visualMode: sheet.visualMode ?? 'cad',
    customImagePath: sheet.customImagePath,
    catalogImagePath: sheet.catalogImagePath ?? sheet.imagePath,
    imagePath: sheet.imagePath,
    systemConfig: sheet.systemConfig ?? null,
  });

  const cadProps = useMemo(
    () => extractSheetCadProps(sheet, visual.systemConfig),
    [sheet, visual.systemConfig],
  );
  const combinedAccessories = useMemo(() => buildCombinedSheetAccessories(sheet), [sheet]);
  const normalizedSheet = useMemo(
    () => ({ ...sheet, gaskets: buildNormalizedSheetGaskets(sheet) }),
    [sheet],
  );

  return (
    <div
      className={cn(
        'production-sheet-page relative mx-auto w-full max-w-[960px] rounded-control border border-slate-200 bg-white p-6 shadow-sm print:min-h-0 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none',
        !compactHeader && 'min-h-[1050px]',
        className,
      )}
    >
      <div
        className={cn(
          'production-sheet-letterhead items-center gap-4 border-b border-slate-300 pb-3',
          compactHeader ? 'hidden print:flex' : 'flex',
        )}
      >
        {sheet.seller.logoPath && (
          <img
            src={getFileUrl(sheet.seller.logoPath)}
            alt="Logo"
            loading="eager"
            className="h-14 w-28 shrink-0 border-r border-slate-300 object-contain pr-4"
          />
        )}
        <div className="min-w-0 flex-1 text-[11px] leading-tight text-slate-700">
          <h2 className="text-sm font-extrabold tracking-wide text-slate-900">{letterhead.name}</h2>
          {letterhead.addressLines.map((line, lineIndex) => (
            <p key={lineIndex} className={lineIndex === 0 ? 'mt-0.5' : undefined}>
              {line}
            </p>
          ))}
          <p className="font-medium text-slate-800">{letterhead.contactLine}</p>
        </div>
      </div>

      <ProductionSheetHeader
        sheet={sheet}
        index={index}
        compactHeader={compactHeader}
        customerName={customerName}
        publicMode={publicMode}
      />

      <div className="mt-4 grid grid-cols-12 gap-5">
        <div className="production-sheet-left-col col-span-12 space-y-4 md:col-span-5 print:col-span-5">
          <div className="flex min-h-[300px] items-center justify-center overflow-hidden rounded-control border border-slate-200 bg-white p-2">
            {visual.systemConfig && cadProps.rootCell ? (
              <div className="h-[290px] w-full">
                <DoorCadRenderer
                  id={svgId}
                  hideDimensions={false}
                  w={cadProps.w}
                  h={cadProps.h}
                  aluminumColor={cadProps.aluminumColor}
                  hardwareColor={cadProps.hardwareColor}
                  frameShape={cadProps.frameShape}
                  rootCell={cadProps.rootCell}
                  frameConfig={cadProps.frameConfig}
                  sashConfig={cadProps.sashConfig}
                  selectedCellId={null}
                  onSelectCell={() => {}}
                />
              </div>
            ) : visual.imageUrl ? (
              <img
                src={visual.imageUrl}
                alt={sheet.positionCode}
                loading="eager"
                className="h-[280px] w-full object-contain"
              />
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Chưa có bản vẽ CAD hoặc ảnh mẫu
              </div>
            )}
          </div>

          <div className="grid grid-cols-4 rounded-control border border-slate-200 bg-slate-50 p-2 text-center text-[11px]">
            {isOutsourced ? (
              <>
                {!publicMode && (
                  <div>
                    <span className="block text-[10px] text-slate-400">Nhà cung cấp:</span>
                    <span className="font-bold text-slate-700">{sheet.supplierName || '—'}</span>
                  </div>
                )}
                <div>
                  <span className="block text-[10px] text-slate-400">Nguồn cửa:</span>
                  <span className="font-bold text-primary">Nhập NCC</span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="block text-[10px] text-slate-400">Hãng nhôm:</span>
                  <span className="font-bold text-slate-700">{sheet.brandName || '—'}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">Màu nhôm:</span>
                  <span className="font-bold text-slate-700">{sheet.colorName || '—'}</span>
                </div>
              </>
            )}
            <div>
              <span className="block text-[10px] text-slate-400">Ký hiệu:</span>
              <span className="font-bold text-slate-700">{sheet.positionCode}</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">Số lượng:</span>
              <span className="tabular-nums font-bold text-slate-700">{qty}</span>
            </div>
          </div>

          {!isOutsourced && (
            <ProductionSheetLeftTables
              sheet={normalizedSheet}
              combinedAccessories={combinedAccessories}
            />
          )}
        </div>

        <div className="production-sheet-right-col col-span-12 md:col-span-7 print:col-span-7">
          {isOutsourced ? (
            <OutsourcedSheetSpecPanel sheet={sheet} publicMode={publicMode} />
          ) : (
            <ProductionSheetProfilesTable sheet={sheet} publicMode={publicMode} />
          )}
        </div>
      </div>

      <div
        className={cn(
          'production-sheet-footer mt-8 items-center justify-end border-t border-slate-200 pt-3 text-[11px] text-slate-400',
          compactHeader ? 'hidden print:flex' : 'flex',
        )}
      >
        <span>Ngày xuất: {printDate}</span>
      </div>
    </div>
  );
}
