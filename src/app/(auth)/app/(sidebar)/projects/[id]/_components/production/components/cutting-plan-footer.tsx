'use client';

import React from 'react';
import { FileOutput, FileSpreadsheet, Printer, Scissors, ShoppingCart } from 'lucide-react';
import { Button } from '@/components';
import { ZeroCostNotice } from '@/components/warehouse/zero-cost-notice';
import { useCan } from '@/hooks/use-can';
import type { CuttingPlan, ProductionOrder } from '@/types';
import { useCuttingIssueExport } from '../hooks';
import { printCuttingPlan } from '../utils';

interface CuttingPlanFooterProps {
  projectId: number;
  order: ProductionOrder;
  plan: CuttingPlan | null;
  hasShortage: boolean;
  isCreating: boolean;
  isIssuing: boolean;
  onClose: () => void;
  onCreatePlan: () => void;
  onIssue: () => void;
}

export function CuttingPlanFooter({
  projectId,
  order,
  plan,
  hasShortage,
  isCreating,
  isIssuing,
  onClose,
  onCreatePlan,
  onIssue,
}: CuttingPlanFooterProps) {
  const { can } = useCan();
  const { exportIssue, isExporting, zeroCostWarnings } = useCuttingIssueExport(projectId, order.id);
  const canIssue = !!plan && order.status === 'in_progress' && plan.status !== 'issued';

  return (
    <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
      <ZeroCostNotice warnings={zeroCostWarnings} className="w-full" />
      <Button variant="outline" size="sm" onClick={onClose}>
        Đóng
      </Button>
      {plan && (
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Printer size={14} />}
          onClick={() => printCuttingPlan(order, plan)}
        >
          In sơ đồ cắt
        </Button>
      )}
      {plan && can('warehouse_receipt:read') && (
        <Button
          variant="outline"
          size="sm"
          leftIcon={<FileSpreadsheet size={14} />}
          loading={isExporting}
          onClick={exportIssue}
        >
          Xuất Excel
        </Button>
      )}
      {canIssue && (
        <>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Scissors size={14} />}
            loading={isCreating}
            onClick={onCreatePlan}
          >
            Tối ưu lại
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={hasShortage ? <ShoppingCart size={14} /> : <FileOutput size={14} />}
            className={hasShortage ? 'bg-amber-600 text-white hover:bg-amber-700' : undefined}
            loading={isIssuing}
            onClick={onIssue}
          >
            {hasShortage ? 'Tạo phiếu xuất kho (Mở nhập mua bù)' : 'Tạo phiếu xuất kho'}
          </Button>
        </>
      )}
    </div>
  );
}
