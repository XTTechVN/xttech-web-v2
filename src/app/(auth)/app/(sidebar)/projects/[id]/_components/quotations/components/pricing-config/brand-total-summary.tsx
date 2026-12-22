'use client';

import React from 'react';
import type { BrandPricingSummary, ProjectQuotationPreviewResponse } from '@/types';
import { formatCurrency } from '@/utils';
import { PriceBlock } from '../quotation-primitives';

interface BrandTotalSummaryProps {
  summaries: BrandPricingSummary[];
  total?: ProjectQuotationPreviewResponse;
}

const TH = 'px-3 py-2 text-xs font-semibold text-slate-500 text-right whitespace-nowrap';
const TD = 'px-3 py-2 text-xs text-slate-700 text-right tabular-nums whitespace-nowrap';

/** Bảng tổng hợp các hãng và tổng cuối của báo giá */
export function BrandTotalSummary({ summaries, total }: BrandTotalSummaryProps) {
  const hasProfit = summaries.some((s) => s.totalProfit !== undefined);
  return (
    <PriceBlock
      title="Tổng hợp theo hãng"
      description="Mỗi hãng tính riêng giá bán, giảm giá và thuế; tổng cuối là tổng các hãng"
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem]">
          <caption className="sr-only">Tổng hợp báo giá theo hãng nhôm</caption>
          <thead>
            <tr className="border-b border-slate-100">
              <th scope="col" className={`${TH} text-left`}>Hãng</th>
              <th scope="col" className={TH}>Số bộ</th>
              <th scope="col" className={TH}>Giá bán</th>
              <th scope="col" className={TH}>Giảm giá</th>
              <th scope="col" className={TH}>VAT</th>
              <th scope="col" className={TH}>Khách trả</th>
              {hasProfit && <th scope="col" className={TH}>Lãi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summaries.map((s) => (
              <tr key={s.brandKey}>
                <td className="px-3 py-2 text-xs text-slate-700 text-left">
                  <span className="font-semibold">{s.brandName}</span>
                  {s.isLoss && <span className="ml-2 text-red-600">Lỗ</span>}
                </td>
                <td className={TD}>{s.positionCount.toLocaleString('vi-VN')}</td>
                <td className={TD}>{formatCurrency(s.subtotalSellingPrice)}</td>
                <td className={`${TD} text-red-600`}>-{formatCurrency(s.discountAmount)}</td>
                <td className={TD}>{formatCurrency(s.vatAmount)}</td>
                <td className={`${TD} font-semibold`}>{formatCurrency(s.totalAmount)}</td>
                {hasProfit && (
                  <td className={TD}>
                    {s.totalProfit !== undefined ? formatCurrency(s.totalProfit) : '–'}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          {total && (
            <tfoot>
              <tr className="bg-primary/5 border-t border-primary/20">
                <td className="px-3 py-2 text-xs font-semibold text-primary text-left">Tổng cuối</td>
                <td className={`${TD} font-semibold text-primary`}>
                  {total.totalPositions.toLocaleString('vi-VN')}
                </td>
                <td className={`${TD} font-semibold text-primary`}>{formatCurrency(total.subtotalSellingPrice)}</td>
                <td className={`${TD} font-semibold text-primary`}>-{formatCurrency(total.discountAmount)}</td>
                <td className={`${TD} font-semibold text-primary`}>{formatCurrency(total.vatAmount)}</td>
                <td className={`${TD} font-semibold text-primary`}>{formatCurrency(total.totalAmount)}</td>
                {hasProfit && (
                  <td className={`${TD} font-semibold text-primary`}>
                    {total.totalProfit !== undefined ? formatCurrency(total.totalProfit) : '–'}
                  </td>
                )}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </PriceBlock>
  );
}
