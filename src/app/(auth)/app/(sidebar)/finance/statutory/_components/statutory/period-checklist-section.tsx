'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Download,
  FileCheck2,
  FilePlus2,
  GitCompare,
} from 'lucide-react';
import { Alert } from '@/components';
import { Button, DataTable, Tag, type Column } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP, STATUTORY_FILING_STATUS_MAP } from '@/config/finance';
import { useCan } from '@/hooks';
import type {
  StatutoryFormCode,
  StatutoryFilingMarkFiledRequest,
  StatutoryPeriodChecklistItem,
  StatutoryPeriodType,
} from '@/types';
import { MarkFiledDrawer } from './mark-filed-drawer';

export interface PeriodChecklistSectionProps {
  checklist: StatutoryPeriodChecklistItem[];
  busyKey: string | null;
  onOpenDeclaration: (formCode: StatutoryFormCode) => void;
  onCompute: (formCode: StatutoryFormCode) => Promise<void> | void;
  onReconcile: (filingId: number) => Promise<void> | void;
  onApprove: (filingId: number) => Promise<void> | void;
  onExport: (item: StatutoryPeriodChecklistItem) => Promise<void> | void;
  onMarkFiled: (filingId: number, payload: StatutoryFilingMarkFiledRequest) => Promise<boolean>;
  taxYear: number;
  periodType: StatutoryPeriodType;
  periodIndex: number;
  onCreateSupplemental: (formCode: StatutoryFormCode) => Promise<void> | void;
}

const SUPPLEMENTAL_FORMS: StatutoryFormCode[] = ['01_GTGT', '05_KK_TNCN', '03_TNDN'];

function StatusTag({ item }: { item: StatutoryPeriodChecklistItem }) {
  const meta =
    STATUTORY_FILING_STATUS_MAP[item.status] || STATUTORY_FILING_STATUS_MAP.not_started;
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>;
}

function ReconcileTag({ item }: { item: StatutoryPeriodChecklistItem }) {
  if (item.status === 'not_started') return <span className="text-slate-400">---</span>;
  return item.reconciledOk ? <Tag tone="green">Khớp</Tag> : <Tag tone="red">Cần KT</Tag>;
}

export function PeriodChecklistSection({
  checklist,
  busyKey,
  onOpenDeclaration,
  onCompute,
  onReconcile,
  onApprove,
  onExport,
  onMarkFiled,
  taxYear,
  periodType,
  periodIndex,
  onCreateSupplemental,
}: PeriodChecklistSectionProps) {
  const { can } = useCan();
  const canPrepare = can('finance_statutory:prepare');
  const [markingFilingId, setMarkingFilingId] = useState<number | null>(null);

  const staleItems = checklist.filter((i) => i.isStale);
  const markingItem = checklist.find((i) => i.filingId === markingFilingId);

  const renderActions = (item: StatutoryPeriodChecklistItem) => {
    const filingId = item.filingId as number;
    const canApprove =
      can('finance_tax:approve_filing') &&
      Boolean(item.filingId) &&
      item.status === 'reconciled' &&
      item.reconciledOk &&
      !item.isStale;
    const canExport =
      can('finance_statutory:export') &&
      Boolean(item.filingId) &&
      item.excelExportEnabled &&
      (item.status === 'approved' || item.status === 'exported') &&
      !item.isStale;
    const canMark =
      can('finance_tax:mark_filed') &&
      Boolean(item.filingId) &&
      (item.status === 'exported' || item.status === 'approved') &&
      !item.isStale;

    return (
      <>
        <Button
          variant="outline"
          disabled={!canPrepare}
          loading={busyKey === `compute-${item.formCode}`}
          onClick={() => onCompute(item.formCode)}
          icon={<Calculator size={16} />}
        >
          {item.filingId ? 'Tính lại' : 'Lập hồ sơ'}
        </Button>
        <Button variant="outline" onClick={() => onOpenDeclaration(item.formCode)}>
          Chi tiết
        </Button>
        {canPrepare && item.filingId && item.status !== 'filed' && (
          <Button
            variant="outline"
            loading={busyKey === `reconcile-${item.filingId}`}
            onClick={() => onReconcile(filingId)}
            icon={<GitCompare size={16} />}
          >
            Đối chiếu
          </Button>
        )}
        {canApprove && (
          <Button
            loading={busyKey === `approve-${item.filingId}`}
            onClick={() => onApprove(filingId)}
            icon={<CheckCircle2 size={16} />}
          >
            Duyệt
          </Button>
        )}
        {canExport && (
          <Button
            loading={busyKey === `export-${item.filingId}`}
            onClick={() => onExport(item)}
            icon={<Download size={16} />}
          >
            Xuất Excel
          </Button>
        )}
        {canMark && (
          <Button
            variant="outline"
            onClick={() => setMarkingFilingId(filingId)}
            icon={<FileCheck2 size={16} />}
          >
            Đã nộp
          </Button>
        )}
        {canPrepare && item.status === 'filed' && SUPPLEMENTAL_FORMS.includes(item.formCode) && (
          <Button
            variant="outline"
            loading={busyKey === `supp-${item.formCode}`}
            onClick={() => onCreateSupplemental(item.formCode)}
            icon={<FilePlus2 size={16} />}
          >
            Lập BS (01/KHBS)
          </Button>
        )}
      </>
    );
  };

  const columns: Column<StatutoryPeriodChecklistItem>[] = [
    {
      key: 'form',
      header: 'Mẫu biểu',
      colClassName: 'w-[17%]',
      render: (item) => (
        <div>
          <div className="font-bold text-slate-900">{item.formCode}</div>
          <div className="text-xs text-slate-500">{item.formName}</div>
        </div>
      ),
    },
    {
      key: 'circular',
      header: 'Thông tư / HTKK',
      colClassName: 'w-[14%]',
      render: (item) => (
        <div>
          <div className="font-mono font-semibold text-primary">{item.circularCode}</div>
          <div className="text-xs text-slate-500">HTKK {item.targetHtkkVersion}</div>
        </div>
      ),
    },
    {
      key: 'deadline',
      header: 'Hạn nộp',
      colClassName: 'w-[11%]',
      className: 'whitespace-nowrap font-mono',
      render: (item) => item.deadlineDate,
    },
    { key: 'status', header: 'Trạng thái', colClassName: 'w-[10%]', render: (item) => <StatusTag item={item} /> },
    { key: 'reconcile', header: 'Đối chiếu', colClassName: 'w-[9%]', render: (item) => <ReconcileTag item={item} /> },
    {
      key: 'actions',
      header: 'Thao tác quy trình',
      render: (item) => <div className="flex flex-wrap items-center gap-2">{renderActions(item)}</div>,
    },
  ];

  return (
    <div className="space-y-4">
      {staleItems.length > 0 && (
        <Alert
          variant="warning"
          title={`Có ${staleItems.length} hồ sơ bị lỗi thời do Sổ cái / Hóa đơn thay đổi`}
          icon={<AlertTriangle size={15} />}
        >
          {staleItems
            .map((i) => `${i.formCode}: ${i.staleReason || 'Dữ liệu nguồn thay đổi'}`)
            .join(' • ')}
        </Alert>
      )}

      <DataTable
        caption="Danh mục hồ sơ thuế và báo cáo tài chính trong kỳ"
        rows={checklist}
        rowKey={(item) => item.formCode}
        columns={columns}
        tableClassName="min-w-[64rem]"
        card={(item) => (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-slate-900">{item.formCode}</div>
                <div className="text-xs text-slate-500">{item.formName}</div>
              </div>
              <div className="flex flex-none items-center gap-1.5">
                <StatusTag item={item} />
                <ReconcileTag item={item} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
              <span className="font-mono font-semibold text-primary">{item.circularCode}</span>
              <span>HTKK {item.targetHtkkVersion}</span>
              <span>
                Hạn nộp: <span className="font-mono text-slate-700">{item.deadlineDate}</span>
              </span>
            </div>
          </div>
        )}
        cardActions={renderActions}
      />

      <MarkFiledDrawer
        filingId={markingFilingId}
        formCode={markingItem?.formCode}
        taxYear={taxYear}
        periodType={periodType}
        periodIndex={periodIndex}
        loading={markingFilingId !== null && busyKey === `mark-${markingFilingId}`}
        onClose={() => setMarkingFilingId(null)}
        onConfirm={onMarkFiled}
      />
    </div>
  );
}
