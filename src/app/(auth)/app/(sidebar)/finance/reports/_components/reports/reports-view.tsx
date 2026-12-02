'use client';

import React, { useState } from 'react';
import dayjs from 'dayjs';
import { Landmark } from 'lucide-react';
import { Button, Chip, Tabs, Tag } from '@/components-remake';
import { DateRangeFields } from '@/components/finance/shared';
import { FINANCE_PAGE_META } from '@/config/finance';
import { usePageTransition } from '@/contexts';
import { useFinanceSubTab } from '@/hooks/finance';
import type { Account, ReportViewMode } from '@/types';
import { CashflowSection } from './cashflow-section';
import { FixedAssetReportSection } from './fixed-asset-report-section';
import { GeneralLedgerSection } from './general-ledger-section';
import { ProjectPnlSection } from './project-pnl-section';
import {
  REPORT_PRESETS,
  REPORT_SUBTABS,
  REPORT_VIEW_MODE_SEGMENT_ITEMS,
  getReportPresetRange,
} from './reports.constants';
import { TrialBalanceSection } from './trial-balance-section';

export interface ReportsViewProps {
  accounts: Account[];
  canViewStatutoryTax?: boolean;
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function ReportsView({
  accounts,
  canViewStatutoryTax = false,
  refreshSignal = 0,
  onOpenVoucherDetail,
}: ReportsViewProps) {
  const { navigateTo } = usePageTransition();
  const [subTab, setSubTab] = useFinanceSubTab(
    REPORT_SUBTABS.map((t) => t.value),
    'project_pnl',
  );
  const [reportViewMode, setReportViewMode] = useState<ReportViewMode>('all');
  const [{ fromDate, toDate }, setDateRange] = useState(() => ({
    fromDate: dayjs().startOf('month').format('YYYY-MM-DD'),
    toDate: dayjs().endOf('month').format('YYYY-MM-DD'),
  }));
  const [selectedAccountId, setSelectedAccountId] = useState<number | undefined>();

  const handleDrillAccount = (accountId: number) => {
    setSelectedAccountId(accountId);
    setSubTab('general_ledger');
  };

  const supportsViewModeFilter =
    subTab === 'project_pnl' || subTab === 'general_ledger';

  return (
    <div className="space-y-4">
      <Tabs
        label="Báo cáo tài chính"
        tabs={REPORT_SUBTABS}
        value={subTab}
        onChange={setSubTab}
        className="px-0"
      />

      <div className="flex flex-col gap-3 rounded-block border border-slate-200/80 bg-white p-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <DateRangeFields
            fromDate={fromDate}
            toDate={toDate}
            onChange={setDateRange}
            className="md:w-80"
          />
          <div className="grid grid-cols-3 gap-2 md:flex">
            {REPORT_PRESETS.map((preset) => (
              <Button
                key={preset.value}
                variant="outline"
                className="px-2 md:px-4"
                onClick={() => setDateRange(getReportPresetRange(preset.value))}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {supportsViewModeFilter ? (
            REPORT_VIEW_MODE_SEGMENT_ITEMS.map((seg) => (
              <Chip
                key={seg.value}
                selected={reportViewMode === seg.value}
                title={seg.hint}
                onClick={() => setReportViewMode(seg.value)}
              >
                {seg.label}
              </Chip>
            ))
          ) : (
            <Tag tone="teal">100% Sổ Tài chính hợp nhất (Cân đối chuẩn)</Tag>
          )}
          {canViewStatutoryTax && (
            <Button
              variant="outline"
              icon={<Landmark size={16} />}
              className="md:ml-auto"
              onClick={() => navigateTo(`${FINANCE_PAGE_META.statutory.path}?view=bctc`)}
            >
              Xem bản BCTC pháp định (TT99)
            </Button>
          )}
        </div>
      </div>

      {subTab === 'project_pnl' && (
        <ProjectPnlSection
          fromDate={fromDate}
          toDate={toDate}
          reportViewMode={reportViewMode}
          refreshSignal={refreshSignal}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}

      {subTab === 'trial_balance' && (
        <TrialBalanceSection
          fromDate={fromDate}
          toDate={toDate}
          refreshSignal={refreshSignal}
          onDrillAccount={handleDrillAccount}
        />
      )}

      {subTab === 'general_ledger' && (
        <GeneralLedgerSection
          accounts={accounts}
          selectedAccountId={selectedAccountId}
          fromDate={fromDate}
          toDate={toDate}
          reportViewMode={reportViewMode}
          refreshSignal={refreshSignal}
          onSelectAccountId={setSelectedAccountId}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}

      {subTab === 'cashflow' && (
        <CashflowSection
          fromDate={fromDate}
          toDate={toDate}
          refreshSignal={refreshSignal}
        />
      )}

      {subTab === 'fixed_assets' && <FixedAssetReportSection fromDate={fromDate} toDate={toDate} />}
    </div>
  );
}
