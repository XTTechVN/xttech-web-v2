import { Tag } from '@/components-remake';
import { getPriceUnitLabel } from '@/config';
import type { PriceBreakdown as PriceBreakdownData, SupplierPriceSnapshot } from '@/types';
import { formatPrice, formatQuantity, formatRange } from './format';
import { PriceFlags } from './price-flags';
import { PriceWarningList } from './price-warning-list';

interface Props {
  /** Kết quả tính (`PriceBreakdown`) hoặc ảnh chụp giá của vị trí (`lines` có thể null khi bị che theo quyền) */
  breakdown: PriceBreakdownData | SupplierPriceSnapshot;
  /** Ẩn khung nhãn khi nơi dùng đã tự hiện */
  compact?: boolean;
}

const CELL = 'px-3 py-2 align-top';

// Bảng dòng giá + dòng Tổng (token primary). Không tự cộng giá: chỉ hiển thị số Backend đã tính
export function PriceBreakdown({ breakdown: b, compact }: Props) {
  const lines = b.lines;
  const total = b.complete ? b.calculatedTotal : b.partialSubtotal;
  const isManual = 'manualOverride' in b && b.manualOverride;
  const totalLabel = !b.complete ? 'Tạm tính (chưa đủ giá)' : isManual ? 'Tổng tính theo bảng giá (giá vốn đang nhập tay)' : 'Tổng giá vốn';

  return (
    <div className="flex flex-col gap-3">
      {!compact && (
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">
            {b.priceListName} <span className="font-normal text-slate-500">· v{b.priceListVersion}</span>
          </p>
          <p className="text-xs text-slate-500">
            Hiệu lực: {formatRange(b.effectiveFrom, b.effectiveTo)} · Kích thước {b.widthMm} × {b.heightMm} mm
            {b.wallThicknessMm != null && ` · Tường ${b.wallThicknessMm} mm`}
          </p>
          {b.billableAreaM2 != null && (
            <p className="text-xs text-slate-500">
              Diện tích tính tiền <span className="font-mono tabular-nums">{formatQuantity(b.billableAreaM2)}</span> m²
              {b.areaM2 != null && b.areaM2 !== b.billableAreaM2 && (
                <>
                  {' '}
                  (thực <span className="font-mono tabular-nums">{formatQuantity(b.areaM2)}</span> m²)
                </>
              )}
            </p>
          )}
          <PriceFlags includesShipping={b.includesShipping} includesInstallation={b.includesInstallation} />
        </div>
      )}

      {lines === null ? (
        <>
          <p className="rounded-control border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
            Chi tiết từng dòng giá bị ẩn theo quyền của bạn. Chỉ hiển thị tổng giá vốn.
          </p>
          <p className="flex items-center justify-between rounded-control bg-primary/5 px-3 py-2 text-sm font-semibold text-primary">
            <span>{totalLabel}</span>
            <span className="font-mono tabular-nums">{formatPrice(total)}</span>
          </p>
        </>
      ) : (
        <div className="overflow-x-auto rounded-control border border-slate-200">
          <table className="w-full min-w-[32rem] text-sm">
            <caption className="sr-only">Chi tiết các dòng giá vốn theo bảng giá nhà cung cấp</caption>
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
              <tr>
                <th scope="col" className={CELL}>Hạng mục</th>
                <th scope="col" className={`${CELL} text-right`}>SL</th>
                <th scope="col" className={`${CELL} text-right`}>Đơn giá</th>
                <th scope="col" className={`${CELL} text-right`}>Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lines.length === 0 && (
                <tr>
                  <td colSpan={4} className={`${CELL} text-center text-slate-500`}>Chưa có dòng giá.</td>
                </tr>
              )}
              {lines.map((l, i) => (
                <tr key={`${l.itemCode}-${l.variantKey ?? ''}-${i}`}>
                  <td className={CELL}>
                    <p className="font-medium text-slate-900 [overflow-wrap:anywhere]">{l.name}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span className="font-mono">{l.itemCode}</span>
                      {l.variantLabel && <span>{l.variantLabel}</span>}
                      {l.tierLabel && <span>{l.tierLabel}</span>}
                      <span>{getPriceUnitLabel(l.unit)}</span>
                      {l.auto && <Tag tone="blue">Tự cộng</Tag>}
                      {l.quoteRequired && <Tag tone="amber">Báo giá riêng</Tag>}
                    </p>
                    {l.note && <p className="mt-0.5 text-xs text-slate-500 [overflow-wrap:anywhere]">{l.note}</p>}
                  </td>
                  <td className={`${CELL} text-right font-mono tabular-nums`}>{formatQuantity(l.quantity)}</td>
                  <td className={`${CELL} whitespace-nowrap text-right font-mono tabular-nums`}>{l.quoteRequired ? '–' : formatPrice(l.unitPrice)}</td>
                  <td className={`${CELL} whitespace-nowrap text-right font-mono tabular-nums`}>{l.quoteRequired ? '–' : formatPrice(l.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-primary/20 bg-primary/5 text-primary">
                <th scope="row" colSpan={3} className={`${CELL} text-left text-sm font-semibold`}>{totalLabel}</th>
                <td className={`${CELL} whitespace-nowrap text-right font-mono text-base font-semibold tabular-nums`}>{formatPrice(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <PriceWarningList warnings={b.warnings} />
    </div>
  );
}
