'use client';

import React from 'react';
import { Alert } from '@/components';
import { formatCurrency } from '@/utils';

export interface OverheadAllocatedNoteProps {
  allocatedDeductible: number;
  allocatedNonDeductible: number;
  remaining: number;
}

/** Ghi chú "đã phân bổ ... còn lại X"; chỉ hiện khi tổng đã phân bổ lớn hơn 0 */
export function OverheadAllocatedNote({
  allocatedDeductible,
  allocatedNonDeductible,
  remaining,
}: OverheadAllocatedNoteProps) {
  const total = allocatedDeductible + allocatedNonDeductible;
  if (total <= 0) return null;
  return (
    <Alert variant="info" title={remaining > 0 ? 'Kỳ này đã phân bổ một phần' : 'Kỳ này đã phân bổ'}>
      Đã phân bổ <strong className="font-mono tabular-nums">{formatCurrency(total)}</strong> (Được trừ{' '}
      {formatCurrency(allocatedDeductible)}, Loại trừ B4 {formatCurrency(allocatedNonDeductible)}), còn lại{' '}
      <strong className="font-mono tabular-nums">{formatCurrency(remaining)}</strong>.
    </Alert>
  );
}
