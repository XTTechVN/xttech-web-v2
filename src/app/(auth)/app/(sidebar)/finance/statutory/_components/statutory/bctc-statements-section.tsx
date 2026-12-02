'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Download,
  GitCompare,
  Wand2,
} from 'lucide-react';
import { Alert, Switch } from '@/components';
import { Button, Select, TabState, Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP, STATUTORY_FILING_STATUS_MAP } from '@/config/finance';
import { useCan } from '@/hooks';
import type {
  StatutoryFiling,
  StatutoryFormCode,
  StatutoryFormConfig,
  StatutoryIndicatorItem,
} from '@/types';
import { BctcStatementTable } from './bctc-statement-table';
import { BCTC_FORM_OPTIONS } from './statutory-tax.constants';

const IndicatorDrilldownDrawer = dynamic(
  () => import('./indicator-drilldown-drawer').then((m) => m.IndicatorDrilldownDrawer),
  { ssr: false },
);

export interface BctcStatementsSectionProps {
  formCode: StatutoryFormCode;
  filing: StatutoryFiling | null;
  formConfig: StatutoryFormConfig | null;
  busyKey: string | null;
  onChangeFormCode: (code: StatutoryFormCode) => void;
  onCompute: () => Promise<void> | void;
  onReconcile: (filingId: number) => Promise<void> | void;
  onApprove: (filingId: number) => Promise<void> | void;
  onExport: (filing: StatutoryFiling) => Promise<void> | void;
  onOpenVoucherDetail: (voucherId: number) => void;
  onBackfillCashflow?: () => Promise<void> | void;
}

export function BctcStatementsSection({
  formCode,
  filing,
  formConfig,
  busyKey,
  onChangeFormCode,
  onCompute,
  onReconcile,
  onApprove,
  onExport,
  onOpenVoucherDetail,
  onBackfillCashflow,
}: BctcStatementsSectionProps) {
  const { can } = useCan();
  const canPrepare = can('finance_statutory:prepare');
  const [hideZeroRows, setHideZeroRows] = useState(true);
  const [drilldown, setDrilldown] = useState<StatutoryIndicatorItem | null>(null);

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

  const supportsHideZero =
    formCode === 'B01_DN' || formCode === 'B02_DN' || formCode === 'B03_DN';

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 rounded-block border border-slate-200/80 bg-white p-3 lg:flex-row lg:items-end">
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
          <div className="md:w-96">
            <Select
              label="Chọn mẫu Báo cáo tài chính"
              value={formCode}
              options={BCTC_FORM_OPTIONS}
              onChange={(v) => onChangeFormCode(v as StatutoryFormCode)}
            />
          </div>
          {supportsHideZero && (
            <div className="md:pb-2.5">
              <Switch
                label="Ẩn chỉ tiêu = 0 theo TT99"
                checked={hideZeroRows}
                onChange={(e) => setHideZeroRows(e.target.checked)}
              />
            </div>
          )}
          {filing && (
            <div className="flex flex-wrap items-center gap-1.5 md:pb-2">
              <Tag tone={FINANCE_BADGE_TONE_MAP[statusMeta.variant]}>{statusMeta.label}</Tag>
              <Tag tone="teal">{filing.circularCode}</Tag>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canPrepare && formCode === 'B03_DN' && !isLockedFiled && onBackfillCashflow && (
            <Button
              variant="outline"
              loading={busyKey === 'backfill-cashflow'}
              onClick={onBackfillCashflow}
              icon={<Wand2 size={16} />}
            >
              Tự gắn mã dòng tiền
            </Button>
          )}
          <Button
            disabled={isLockedFiled || !canPrepare}
            loading={busyKey === `compute-${formCode}`}
            onClick={onCompute}
            icon={<Calculator size={16} />}
          >
            Tính toán BCTC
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
              Duyệt BCTC
            </Button>
          )}
          {canExport && filing && (
            <Button
              variant="outline"
              loading={busyKey === `export-${filing.id}`}
              onClick={() => onExport(filing)}
              icon={<Download size={16} />}
            >
              Xuất Excel TT99
            </Button>
          )}
        </div>
      </div>

      {filing?.status === 'stale' && (
        <Alert
          variant="warning"
          title="Báo cáo tài chính đã cũ do Sổ cái thay đổi"
          icon={<AlertTriangle size={15} />}
        >
          {filing.staleReason || 'Vui lòng bấm "Tính toán BCTC" để tổng hợp lại số liệu mới nhất.'}
        </Alert>
      )}

      {!formConfig?.excelExportEnabled && filing?.status === 'approved' && (
        <Alert variant="info" title="Chưa mở khóa xuất Excel cho mẫu này">
          Kế toán trưởng cần xác nhận bật công tắc xuất Excel ở mục &quot;Lịch sử bản xuất&quot; trước khi kết xuất hồ sơ BCTC chính thức.
        </Alert>
      )}

      <TabState
        loading={false}
        empty={!filing}
        emptyText={`Chưa có dữ liệu ${formCode} cho kỳ này. Bấm "Tính toán BCTC" để tổng hợp từ Sổ cái hợp nhất.`}
      >
        {filing && (
          <BctcStatementTable
            formCode={formCode}
            indicators={filing.indicators}
            hideZeroRows={hideZeroRows}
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
    </div>
  );
}
