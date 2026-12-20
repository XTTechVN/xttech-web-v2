'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { getProjectCostReconciliation } from '@/actions';
import { TabState, Tag } from '@/components-remake';
import { BUDGET_RECONCILIATION_STATUS_MAP, QUOTATION_STATUS_MAP } from '@/config';
import { useCan } from '@/hooks/use-can';
import type { ProjectCostReconciliation } from '@/types';
import { cn, formatCurrency } from '@/utils';
import { ProjectCostAccrualTable } from './project-cost-accrual-table';

interface CostColumnProps {
  title: string;
  total: number | null;
  emptyText?: string;
  lines: { label: string; value: number }[];
}

function CostColumn({ title, total, emptyText, lines }: CostColumnProps) {
  return (
    <div className="rounded-block border border-slate-200/80 bg-white p-3.5">
      <div className="text-xs font-semibold text-slate-500">{title}</div>
      <div className="mt-1 text-base font-semibold tabular-nums text-slate-900">
        {total === null ? emptyText : formatCurrency(total)}
      </div>
      {lines.length > 0 && (
        <dl className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-xs">
          {lines.map((line) => (
            <div key={line.label} className="flex justify-between gap-2">
              <dt className="text-slate-500">{line.label}</dt>
              <dd className={cn('tabular-nums', line.value < 0 ? 'text-green-700' : 'text-slate-700')}>
                {formatCurrency(line.value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function ReconciliationBody({ data }: { data: ProjectCostReconciliation }) {
  const { quotation, estimated, actualPostedGl: posted, unpostedAccruals: accruals, comparison } = data;
  const variance = comparison.budgetVariance;
  const quotationStatus = quotation ? QUOTATION_STATUS_MAP[quotation.status]?.label || quotation.status : '';

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">
        {quotation
          ? `Theo báo giá ${quotation.quotationCode} · phiên bản ${quotation.version} · ${quotationStatus}${quotation.isLocked ? ' · đã khóa' : ''}`
          : 'Dự án chưa có báo giá để làm dự toán.'}
      </p>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <CostColumn
          title="Dự toán"
          total={comparison.estimatedCost}
          emptyText={!quotation ? 'Chưa lập' : comparison.budgetStatus === 'no_quotation' ? 'Chưa có giá' : 'Không được xem'}
          lines={
            estimated
              ? [
                  { label: 'Vật tư', value: estimated.materialCost },
                  { label: 'Hao hụt nhôm', value: estimated.aluminumWasteCost },
                  { label: 'Nhân công', value: estimated.laborCost },
                  { label: 'Chi phí khác', value: estimated.otherCost },
                  { label: 'Quản lý xưởng', value: estimated.managementCost },
                ]
              : []
          }
        />
        <CostColumn
          title="Đã ghi sổ"
          total={posted.totalCost}
          lines={[
            { label: 'NVL trực tiếp', value: posted.directMaterialCost },
            { label: 'Nhân công trực tiếp', value: posted.directLaborCost },
            { label: 'Sản xuất chung', value: posted.factoryOverheadCost },
            { label: 'Thuê ngoài', value: posted.subcontractCost },
            { label: 'Chi phí khác', value: posted.otherExpenseCost },
          ]}
        />
        <CostColumn
          title="Chưa hạch toán"
          total={accruals.totalCost}
          lines={[
            { label: 'Xuất kho', value: accruals.warehouseExportCost },
            { label: 'Trừ: nhập lại kho', value: -accruals.warehouseReturnAmount },
            { label: 'Đơn kính', value: accruals.glassOrderCost },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-block border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs">
        <span className="text-slate-500">
          Tổng thực tế:{' '}
          <strong className="tabular-nums text-slate-900">{formatCurrency(comparison.actualTotalCost)}</strong>
          {comparison.usagePct !== null && ` (${comparison.usagePct.toLocaleString('vi-VN')}% dự toán)`}
        </span>
        {variance !== null && (
          <span className="text-slate-500">
            {variance >= 0 ? 'Còn lại trong dự toán: ' : 'Vượt dự toán: '}
            <strong className={cn('tabular-nums', variance >= 0 ? 'text-green-700' : 'text-red-700')}>
              {formatCurrency(Math.abs(variance))}
            </strong>
          </span>
        )}
      </div>

      {accruals.items.length > 0 && <ProjectCostAccrualTable items={accruals.items} />}
    </div>
  );
}

const isForbidden = (error: unknown) => isAxiosError(error) && error.response?.status === 403;

export function ProjectCostReconciliationCard({ projectId }: { projectId: number }) {
  const { can } = useCan();
  const canView = can('project:view_stats');
  const { data, error, isLoading, isError, refetch } = useQuery({
    queryKey: ['project_cost_reconciliation', projectId],
    queryFn: () => getProjectCostReconciliation(projectId),
    enabled: canView,
    retry: (count, err) => !isForbidden(err) && count < 1,
  });

  // Quyền theo phạm vi (của tôi / phòng ban) chỉ máy chủ biết: bị từ chối thì ẩn thẻ
  if (!canView || isForbidden(error)) return null;

  const status = data?.comparison.budgetStatus ? BUDGET_RECONCILIATION_STATUS_MAP[data.comparison.budgetStatus] : null;

  return (
    <section className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading text-xs font-semibold text-slate-700">Đối chiếu chi phí</h3>
        {status && <Tag tone={status.tone}>{status.label}</Tag>}
      </div>
      <TabState
        loading={isLoading}
        error={isError && !data}
        onRetry={() => refetch()}
        empty={!data}
        emptyText="Chưa có số liệu đối chiếu chi phí."
      >
        {data && <ReconciliationBody data={data} />}
      </TabState>
    </section>
  );
}
