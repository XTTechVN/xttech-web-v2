'use client';

import React from 'react';
import { Alert } from '@/components';
import { OVERHEAD_WARNING_LEVEL_LABEL, OVERHEAD_WARNING_MAP, type OverheadWarningMeta } from '@/config/finance-overhead';
import type { OverheadWarning } from '@/types';
import { formatCurrency } from '@/utils';

export interface OverheadWarningListProps {
  warnings: OverheadWarning[];
  /** Nhãn "Mã - Tên" của công trình theo `projectId`, lấy từ dữ liệu xem trước */
  projectLabels: ReadonlyMap<number, string>;
}

/** Cảnh báo của lần xem trước: nhãn dịch theo `code`, `message` của backend chỉ là dự phòng khi gặp mã lạ */
export function OverheadWarningList({ warnings, projectLabels }: OverheadWarningListProps) {
  return (
    <section className="space-y-2" aria-label="Cảnh báo phân bổ chi phí chung">
      {warnings.map((w, index) => {
        const meta: OverheadWarningMeta | undefined = OVERHEAD_WARNING_MAP[w.code];
        const hasProject = typeof w.projectId === 'number';
        const hasAmount = typeof w.amount === 'number';
        return (
          <Alert
            key={`${w.code}-${w.projectId ?? 'all'}-${index}`}
            variant={w.level === 'warning' ? 'warning' : 'info'}
            title={`${OVERHEAD_WARNING_LEVEL_LABEL[w.level] ?? ''}: ${meta?.label ?? w.message}`}
          >
            <div className="space-y-1">
              {meta ? <p>{meta.description}</p> : null}
              {hasProject && (
                <p>
                  Công trình: <strong>{projectLabels.get(w.projectId as number) ?? `#${w.projectId}`}</strong>
                </p>
              )}
              {hasAmount && (
                <p>
                  Số tiền: <strong className="font-mono tabular-nums">{formatCurrency(w.amount)}</strong>
                </p>
              )}
            </div>
          </Alert>
        );
      })}
    </section>
  );
}
