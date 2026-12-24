'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { Button, Skeleton } from '@/components';
import { MissingColorPriceBanner } from '@/components/quotation';
import type { ProjectQuotationPreviewResponse, ProjectQuotationSaveLock } from '@/types';
import { cn, formatCurrency } from '@/utils';
import { CompositionPanel, ResultRow } from './quotation-primitives';

interface QuotationPreviewPanelProps {
  /** Tiêu đề khung kết quả (mặc định: tính thử toàn báo giá) */
  title?: string;
  result?: ProjectQuotationPreviewResponse;
  isCalculating: boolean;
  isMissingFloors: boolean;
  saveLabel: string;
  isSaving: boolean;
  isSaveDisabled: boolean;
  canSave: boolean;
  saveLock?: ProjectQuotationSaveLock;
  onSave: () => void;
}

export function QuotationPreviewPanel({
  title = 'Kết quả tính thử (theo dữ liệu cửa hiện tại)',
  result,
  isCalculating,
  isMissingFloors,
  saveLabel,
  isSaving,
  isSaveDisabled,
  canSave,
  saveLock,
  onSave,
}: QuotationPreviewPanelProps) {
  // Chỉ báo số lần khi gói có giới hạn và chưa bị khóa
  const usage = saveLock && !saveLock.isDetailLocked && saveLock.saveLimit !== null ? saveLock : null;

  return (
    <div className="bg-white rounded-control border border-slate-200/60 p-5 space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">{title}</span>
        {isCalculating && <Loader2 size={14} className="animate-spin text-slate-400" />}
      </div>

      {result ? (
        <PreviewResult result={result} isCalculating={isCalculating} />
      ) : isMissingFloors ? (
        <p className="text-xs text-slate-400 py-4 text-center">Chọn tầng để xem giá.</p>
      ) : (
        <PreviewSkeleton />
      )}

      {canSave && (
        <Button
          variant="primary"
          size="sm"
          fullWidth
          leftIcon={<CheckCircle2 size={16} />}
          loading={isSaving}
          disabled={isSaveDisabled || isSaving}
          onClick={onSave}
        >
          {saveLabel}
        </Button>
      )}

      {canSave && usage && (
        <p
          className={cn(
            '!mt-2 text-center text-xs tabular-nums',
            usage.saveCount >= (usage.saveLimit ?? 0) ? 'font-medium text-amber-700' : 'text-slate-500',
          )}
        >
          Đã dùng {usage.saveCount}/{usage.saveLimit} lần lưu báo giá
        </p>
      )}
    </div>
  );
}

function PreviewResult({
  result,
  isCalculating,
}: {
  result: ProjectQuotationPreviewResponse;
  isCalculating: boolean;
}) {
  const belowCostCount = result.items.filter((item) => item.isBelowCost).length;
  const estimatedOutsourcedCount = result.items.filter(
    (item) => item.fulfillmentType === 'outsourced' && item.costStatus === 'estimated',
  ).length;

  return (
    <div className={`space-y-4 transition-opacity ${isCalculating ? 'opacity-50' : ''}`}>
      <MissingColorPriceBanner {...result} />
      {result.isLoss && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded-control text-xs text-red-700 flex items-center gap-2">
          <AlertTriangle size={15} className="shrink-0" />
          <span>Giá bán đang thấp hơn chi phí, bạn sẽ bị lỗ!</span>
        </div>
      )}
      {belowCostCount > 0 && (
        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-control text-xs text-amber-700">
          Có {belowCostCount} bộ cửa đang bán thấp hơn chi phí làm ra.
        </div>
      )}
      {estimatedOutsourcedCount > 0 && (
        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-control text-xs text-amber-800 flex items-start gap-2">
          <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-600" />
          <span>
            Có <span className="font-semibold">{estimatedOutsourcedCount}</span> cửa nhập nguyên bộ NCC
            đang dùng giá tạm tính.
          </span>
        </div>
      )}
      {result.warningFlags.map((flag) => (
        <div
          key={flag}
          className="p-2.5 bg-amber-50 border border-amber-200 rounded-control text-xs text-amber-700"
        >
          {flag}
        </div>
      ))}

      <div>
        <span className="text-xs font-semibold text-slate-500 block mb-1">Khối lượng công trình</span>
        <div className="divide-y divide-slate-100">
          <ResultRow label="Số bộ cửa" value={result.totalPositions.toLocaleString('vi-VN')} />
          <ResultRow label="Tổng diện tích cửa" value={`${result.totalAreaM2.toLocaleString('vi-VN')} m²`} />
          <ResultRow label="Tổng trọng lượng nhôm" value={`${result.totalAluminumKg.toLocaleString('vi-VN')} kg`} />
        </div>
      </div>

      {result.totalProfit !== undefined && (
        <div>
          <span className="text-xs font-semibold text-slate-500 block mb-1">Cơ cấu tổng báo giá</span>
          <CompositionPanel data={result} />
        </div>
      )}

      <div>
        <span className="text-xs font-semibold text-slate-500 block mb-1">Từ giá bán đến số tiền khách trả</span>
        <div className="divide-y divide-slate-100">
          <ResultRow label="Tổng giá bán (đã gồm thuế)" value={formatCurrency(result.subtotalSellingPrice)} />
          <ResultRow label="Giảm giá cho khách" value={`-${formatCurrency(result.discountAmount)}`} tone="red" />
          <ResultRow label="Khách phải trả" value={formatCurrency(result.totalAmount)} strong tone="primary" />
          <ResultRow label="Trong đó tiền thuế VAT" value={formatCurrency(result.vatAmount)} />
          <ResultRow label="Doanh thu thuần (chưa thuế)" value={formatCurrency(result.totalAmountBeforeVat)} />
          {result.totalProfit !== undefined && result.effectiveMarginPercent !== undefined && (
            <ResultRow
              label="Tiền lãi thực tế"
              value={`${formatCurrency(result.totalProfit)} (${result.effectiveMarginPercent.toFixed(1)}%)`}
              strong
              tone={result.isLoss ? 'red' : 'green'}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function PreviewSkeleton() {
  return (
    <div className="space-y-5">
      {[3, 6, 5].map((rows) => (
        <div key={rows} className="space-y-2.5">
          <Skeleton className="h-3 w-32" />
          {Array.from({ length: rows }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
