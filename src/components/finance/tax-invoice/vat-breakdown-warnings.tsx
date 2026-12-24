'use client';

import React from 'react';
import { Alert } from '@/components';
import { VAT_RATE_MAP } from '@/config/finance';
import type { VatRate } from '@/types';
import { formatCurrency } from '@/utils/currency';
import type { ResolvedVatBreakdown } from '@/utils/einvoice-xml';

interface VatBreakdownWarningsProps {
  breakdown: ResolvedVatBreakdown | null;
  vatRate: VatRate | '';
}

/** Báo trước khi lưu những gì sẽ xảy ra với bảng kê thuế suất */
export function VatBreakdownWarnings({ breakdown, vatRate }: VatBreakdownWarningsProps) {
  if (!breakdown) return null;
  const { unknownCount, unknownTaxableAmount, droppedCount } = breakdown;
  return (
    <>
      {unknownCount > 0 && (
        <Alert variant="warning" title="Có dòng không đọc được thuế suất">
          {unknownCount} dòng, tiền hàng {formatCurrency(unknownTaxableAmount)}, sẽ được gán{' '}
          {vatRate
            ? `thuế suất ${VAT_RATE_MAP[vatRate].label}`
            : 'thuế suất bạn chọn ở ô Thuế suất'}{' '}
          khi lưu.
        </Alert>
      )}
      {droppedCount > 0 && (
        <Alert variant="warning" title="Bảng kê nhiều thuế suất sẽ không được lưu">
          Số tiền đã được sửa nên bảng kê {droppedCount} dòng không còn khớp. Tờ khai sẽ lấy theo thuế
          suất và số tiền ở đầu hóa đơn.
        </Alert>
      )}
    </>
  );
}
