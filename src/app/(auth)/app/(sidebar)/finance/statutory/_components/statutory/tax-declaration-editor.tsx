'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Download,
  FilePlus2,
  GitCompare,
} from 'lucide-react';
import { Alert } from '@/components';
import { Button, Select, TabState, Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP, STATUTORY_FILING_STATUS_MAP } from '@/config/finance';
import { useCan } from '@/hooks';
import type {
  StatutoryFiling,
  StatutoryFormCode,
  StatutoryFormConfig,
  StatutoryIndicatorItem,
} from '@/types';
import { DECLARATION_FORM_OPTIONS } from './statutory-tax.constants';
import { TaxDeclarationTable } from './tax-declaration-table';

const IndicatorDrilldownDrawer = dynamic(
  () => import('./indicator-drilldown-drawer').then((m) => m.IndicatorDrilldownDrawer),
  { ssr: false },
);

const SupplementalDiffDrawer = dynamic(
  () => import('./supplemental-diff-drawer').then((m) => m.SupplementalDiffDrawer),
  { ssr: false },
);

export interface TaxDeclarationEditorProps {
  formCode: StatutoryFormCode;
  filing: StatutoryFiling | null;
  formConfig: StatutoryFormConfig | null;
  busyKey: string | null;
  onChangeFormCode: (code: StatutoryFormCode) => void;
  onCompute: (manualOverrides: Record<string, number>) => Promise<void> | void;
  onReconcile: (filingId: number) => Promise<void> | void;
  onApprove: (filingId: number) => Promise<void> | void;
  onExport: (filing: StatutoryFiling) => Promise<void> | void;
  onCreateSupplemental: (formCode: StatutoryFormCode) => Promise<void> | void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function TaxDeclarationEditor({
  formCode,
  filing,
  formConfig,
  busyKey,
  onChangeFormCode,
  onCompute,
  onReconcile,
  onApprove,
  onExport,
  onCreateSupplemental,
  onOpenVoucherDetail,
}: TaxDeclarationEditorProps) {
  const { can } = useCan();
  const canPrepare = can('finance_statutory:prepare');
  const [manualOverrides, setManualOverrides] = useState<Record<string, number>>(
    filing?.manualOverrides || {},
  );
  const [drilldown, setDrilldown] = useState<StatutoryIndicatorItem | null>(null);
  const [diffOpen, setDiffOpen] = useState(false);

  const statusMeta = filing
    ? STATUTORY_FILING_STATUS_MAP[filing.status] || STATUTORY_FILING_STATUS_MAP.draft
    : STATUTORY_FILING_STATUS_MAP.not_started;

  const isLockedFiled = filing?.status === 'filed';
  const allRcPassed =
    Boolean(filing?.reconciliations?.length) &&
    Boolean(filing?.reconciliations.every((r) => r.status === 'passed'));
  const canApprove =
    can('finance_tax:approve_filing') &&
    Boolean(filing?.id) &&
    filing?.status === 'reconciled' &&
    allRcPassed;
  const canExport =
    can('finance_statutory:export') &&
    Boolean(filing?.id) &&
    Boolean(formConfig?.excelExportEnabled) &&
    (filing?.status === 'approved' || filing?.status === 'exported');

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 rounded-block border border-slate-200/80 bg-white p-3 lg:flex-row lg:items-end">
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
          <div className="md:w-96">
            <Select
              label="Chọn mẫu tờ khai thuế"
              value={formCode}
              options={DECLARATION_FORM_OPTIONS}
              onChange={(v) => onChangeFormCode(v as StatutoryFormCode)}
            />
          </div>
          {filing && (
            <div className="flex flex-wrap items-center gap-1.5 md:pb-2">
              <Tag tone={FINANCE_BADGE_TONE_MAP[statusMeta.variant]}>{statusMeta.label}</Tag>
              {filing.declarationKind === 'supplemental' && (
                <Tag tone="amber">{`Bổ sung lần ${filing.supplementalSeq}`}</Tag>
              )}
              <Tag tone="teal">{filing.circularCode}</Tag>
              <Tag>{`HTKK ${filing.targetHtkkVersion}`}</Tag>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            disabled={isLockedFiled || !canPrepare}
            loading={busyKey === `compute-${formCode}`}
            onClick={() => onCompute(manualOverrides)}
            icon={<Calculator size={16} />}
          >
            Tính toán &amp; Lưu nháp
          </Button>
          {canPrepare && filing && !isLockedFiled && (
            <Button
              variant="outline"
              loading={busyKey === `reconcile-${filing.id}`}
              onClick={() => onReconcile(filing.id)}
              icon={<GitCompare size={16} />}
            >
              Đối chiếu chéo
            </Button>
          )}
          {canApprove && filing && (
            <Button
              loading={busyKey === `approve-${filing.id}`}
              onClick={() => onApprove(filing.id)}
              icon={<CheckCircle2 size={16} />}
            >
              Duyệt tờ khai
            </Button>
          )}
          {canExport && filing && (
            <Button
              variant="outline"
              loading={busyKey === `export-${filing.id}`}
              onClick={() => onExport(filing)}
              icon={<Download size={16} />}
            >
              Xuất Excel
            </Button>
          )}
          {filing?.declarationKind === 'supplemental' && (
            <Button
              variant="outline"
              onClick={() => setDiffOpen(true)}
              icon={<GitCompare size={16} />}
            >
              Xem bảng chênh lệch 01/KHBS
            </Button>
          )}
          {canPrepare && isLockedFiled && (
            <Button
              loading={busyKey === `supp-${formCode}`}
              onClick={() => onCreateSupplemental(formCode)}
              icon={<FilePlus2 size={16} />}
            >
              Lập tờ khai bổ sung (01/KHBS)
            </Button>
          )}
        </div>
      </div>

      {filing?.status === 'stale' && (
        <Alert variant="warning" title="Tờ khai đã cũ do dữ liệu nguồn thay đổi" icon={<AlertTriangle size={15} />}>
          {filing.staleReason || 'Vui lòng bấm "Tính toán & Lưu nháp" để cập nhật lại số liệu mới nhất.'}
        </Alert>
      )}

      {filing?.hasDraftPitWarning && (
        <Alert variant="warning" title="Nháp — Cần đối chiếu bảng lương" icon={<AlertTriangle size={15} />}>
          Bảng kê khấu trừ thuế TNCN vẫn còn dòng trạng thái nháp. Hãy xác nhận ở mục Bảng kê TNCN trước khi duyệt 05/KK-TNCN.
        </Alert>
      )}

      <TabState
        loading={false}
        empty={!filing}
        emptyText={`Chưa có tờ khai ${formCode} cho kỳ này. Bấm "Tính toán & Lưu nháp" để tổng hợp tự động.`}
      >
        {filing && (
          <TaxDeclarationTable
            indicators={filing.indicators}
            manualOverrides={manualOverrides}
            isLockedFiled={isLockedFiled}
            onChangeOverride={(code, val) =>
              setManualOverrides((prev) => ({ ...prev, [code]: val }))
            }
            onDrilldown={setDrilldown}
          />
        )}
      </TabState>

      <IndicatorDrilldownDrawer
        isOpen={Boolean(drilldown)}
        filingId={filing?.id ?? null}
        indicatorCode={drilldown?.code ?? null}
        indicatorLabel={drilldown?.label}
        onClose={() => setDrilldown(null)}
        onOpenVoucherDetail={onOpenVoucherDetail}
      />

      <SupplementalDiffDrawer
        isOpen={diffOpen}
        filingId={filing?.id ?? null}
        onClose={() => setDiffOpen(false)}
      />
    </div>
  );
}
