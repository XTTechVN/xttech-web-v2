import React from 'react';
import { ShieldAlert, StickyNote } from 'lucide-react';
import type { ProductionSheet } from '@/types';
import { cn } from '@/utils';

interface ProductionSheetHeaderProps {
  sheet: ProductionSheet;
  index: number;
  compactHeader: boolean;
  customerName?: string | null;
  publicMode?: boolean;
}

export function ProductionSheetHeader({
  sheet,
  index,
  compactHeader,
  customerName,
  publicMode = false,
}: ProductionSheetHeaderProps) {
  const isOutsourced = sheet.fulfillmentType === 'outsourced';
  const qtyText = String(Math.max(1, Number(sheet.quantity) || 1)).padStart(2, '0');
  const doorIndexText = String(index + 1).padStart(2, '0');
  const accentText = compactHeader ? 'text-primary' : 'text-amber-800';
  const accentBorder = compactHeader ? 'border-primary/25' : 'border-amber-300';

  const metaItems = [
    sheet.floorName,
    `S=${(sheet.areaM2 || 0).toFixed(2)} m²`,
    isOutsourced ? null : `${(sheet.totalWeightKg || 0).toFixed(1)} kg`,
  ].filter(Boolean);

  return (
    <div
      className={cn(
        'flex items-stretch gap-4 rounded-control border px-4 py-3',
        accentBorder,
        compactHeader ? 'bg-primary/5 print:mt-4' : 'mt-4 bg-amber-50/70',
      )}
    >
      <div className="min-w-0 flex-1 space-y-2.5">
        {customerName && (
          <div className={cn('border-b pb-2', accentBorder)}>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Khách hàng
            </span>
            <span className="block text-lg font-bold leading-tight text-slate-900">
              {customerName}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <div className="flex items-baseline gap-2">
            <span className={cn('tabular-nums text-sm font-bold', accentText)}>
              {doorIndexText}.
            </span>
            <span className="text-2xl font-extrabold leading-none tracking-tight text-slate-900">
              {sheet.positionCode}
            </span>
          </div>
          <span className="text-xs font-semibold tabular-nums text-slate-600">
            {metaItems.join('  ·  ')}
          </span>
          {isOutsourced && (
            <span className="rounded border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
              Nhập NCC
            </span>
          )}
          {sheet.isEstimated && (
            <span className="flex items-center gap-1 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
              <ShieldAlert size={11} /> Ước tính
            </span>
          )}
        </div>

        {!publicMode && sheet.measureNote && (
          <div className="flex items-start gap-2 rounded-control border border-amber-300 bg-white px-3 py-2 text-xs text-slate-800">
            <StickyNote size={14} className="mt-px shrink-0 text-amber-600" />
            <p className="min-w-0 whitespace-pre-line break-words leading-relaxed">
              <span className="font-bold text-amber-800">Ghi chú: </span>
              {sheet.measureNote}
            </p>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="flex flex-col items-end gap-1.5">
          <span
            className={cn(
              'rounded-full border bg-white px-2 py-0.5 text-[10px] font-semibold',
              accentBorder,
              accentText,
            )}
          >
            Định mức / 1 bộ
          </span>
          <span className={cn('text-[11px] font-semibold', accentText)}>Số lượng</span>
          <span className={cn('text-3xl font-extrabold leading-none tabular-nums', accentText)}>
            {qtyText}
          </span>
        </div>
        {!publicMode && sheet.qrImage && (
          <div className="production-sheet-qr flex flex-col items-center gap-0.5 border border-dashed border-slate-400 bg-white p-1">
            <img
              src={sheet.qrImage}
              alt={`QR ${sheet.positionCode}`}
              loading="eager"
              className="h-[26mm] w-[26mm] object-contain"
            />
            <span className="text-[9px] font-bold leading-none tabular-nums text-slate-800">
              {sheet.positionCode}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
