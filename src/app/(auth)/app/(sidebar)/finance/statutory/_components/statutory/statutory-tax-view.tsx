'use client';

import React, { useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { Alert } from '@/components';
import { TabState } from '@/components-remake';
import type {
  FinanceSetting,
  StatutoryFormCode,
  StatutoryPeriodChecklistItem,
  StatutoryPeriodType,
} from '@/types';
import { FINANCE_PAGE_META, getLegacyFinanceTabPath } from '@/config/finance';
import { usePageTransition } from '@/contexts';
import { useFinanceSubTab } from '@/hooks/finance';
import { getErrorMessage } from '@/utils';
import { BctcStatementsSection } from './bctc-statements-section';
import { ExportHistorySection } from './export-history-section';
import { PeriodChecklistSection } from './period-checklist-section';
import { PitEntriesSection } from './pit-entries-section';
import { ReconciliationPanel } from './reconciliation-panel';
import { StatutoryTaxHeader } from './statutory-tax-header';
import {
  STATUTORY_SUBTABS,
  toFilingFrequency,
} from './statutory-tax.constants';
import { TaxDeclarationEditor } from './tax-declaration-editor';
import { useStatutoryFilingActions } from './use-statutory-filing-actions';
import { useStatutoryPeriodFilings } from './use-statutory-period-filings';

export interface StatutoryTaxViewProps {
  setting: FinanceSetting | null;
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function StatutoryTaxView({
  setting,
  refreshSignal = 0,
  onOpenVoucherDetail,
}: StatutoryTaxViewProps) {
  const now = dayjs();
  const { navigateTo } = usePageTransition();
  const [subTab, setSubTab] = useFinanceSubTab(
    STATUTORY_SUBTABS.map((t) => t.value),
    'overview',
  );
  const [taxYear, setTaxYear] = useState<number>(now.year());
  const [periodType, setPeriodType] = useState<StatutoryPeriodType>('quarter');
  const [periodIndex, setPeriodIndex] = useState<number>(Math.ceil((now.month() + 1) / 3));
  const [activeTaxForm, setActiveTaxForm] = useState<StatutoryFormCode>('01_GTGT');
  const [activeBctcForm, setActiveBctcForm] = useState<StatutoryFormCode>('B01_DN');
  // setSubTab ghi ?view= lên URL; sau await mà đã rời trang thì không được ghi đè địa chỉ trang mới
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const {
    busyKey,
    handleCompute,
    handleReconcile,
    handleApprove,
    handleExportFiling,
    handleExportXml,
    handleMarkFiled,
    handleCreateSupplemental,
    handleBackfillCashflow,
  } = useStatutoryFilingActions({ taxYear, periodType, periodIndex, setting });

  const { overviewQuery, filingByCode, allFilings } = useStatutoryPeriodFilings({
    taxYear,
    periodType,
    periodIndex,
    refreshSignal,
  });

  const { data: overview, isLoading, isError, error, refetch } = overviewQuery;
  const activeTaxFiling = filingByCode[activeTaxForm] ?? null;
  const activeBctcFiling = filingByCode[activeBctcForm] ?? null;

  const findConfig = (code: StatutoryFormCode) =>
    (overview?.configs || []).find((c) => c.formCode === code) || null;

  const handleOpenChecklistForm = (code: StatutoryFormCode) => {
    if (code === '01_GTGT' || code === '05_KK_TNCN' || code === '03_TNDN') {
      setActiveTaxForm(code);
      setSubTab('declarations');
    } else {
      setActiveBctcForm(code);
      setSubTab('bctc');
    }
  };

  const handleExportChecklistItem = async (item: StatutoryPeriodChecklistItem) => {
    const found = filingByCode[item.formCode];
    if (found) await handleExportFiling(found);
  };

  // Backend trả `jumpTab` theo khóa tab cũ; đích là chính trang này thì giữ nguyên để không mất tab con
  const handleJumpToSource = (jumpTab?: string | null) => {
    const path = getLegacyFinanceTabPath(jumpTab || 'tax');
    if (path !== FINANCE_PAGE_META.statutory.path) navigateTo(path);
  };

  const activeRegime = overview?.accountingRegime || setting?.accountingRegime || 'tt99';

  return (
    <div className="space-y-4">
      <StatutoryTaxHeader
        activeRegime={activeRegime}
        taxYear={taxYear}
        currentYear={now.year()}
        periodType={periodType}
        periodIndex={periodIndex}
        subTab={subTab}
        onChangeYear={setTaxYear}
        onChangePeriodType={setPeriodType}
        onChangePeriodIndex={setPeriodIndex}
        onChangeSubTab={setSubTab}
      />

      {isError && (
        <Alert variant="danger" title="Không thể tải dữ liệu BCTC & kê khai thuế">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && !overview}
        onRetry={() => refetch()}
        empty={false}
        emptyText=""
      >
        <>
          {subTab === 'overview' && (
            <PeriodChecklistSection
              checklist={overview?.checklist || []}
              busyKey={busyKey}
              onOpenDeclaration={handleOpenChecklistForm}
              onCompute={(code) => handleCompute(code)}
              onReconcile={handleReconcile}
              onApprove={handleApprove}
              onExport={handleExportChecklistItem}
              onMarkFiled={handleMarkFiled}
              taxYear={taxYear}
              periodType={periodType}
              periodIndex={periodIndex}
              onCreateSupplemental={async (code) => {
                const created = await handleCreateSupplemental(code);
                if (created && mountedRef.current) handleOpenChecklistForm(code);
              }}
            />
          )}

          {subTab === 'declarations' && (
            <TaxDeclarationEditor
              key={`${activeTaxForm}-${activeTaxFiling?.updatedAt || 'none'}`}
              formCode={activeTaxForm}
              filing={activeTaxFiling}
              formConfig={findConfig(activeTaxForm)}
              busyKey={busyKey}
              onChangeFormCode={setActiveTaxForm}
              onCompute={(overrides) =>
                handleCompute(
                  activeTaxForm,
                  overrides,
                  activeTaxFiling?.declarationKind || 'initial',
                  activeTaxFiling?.supplementalSeq || 0,
                )
              }
              onReconcile={handleReconcile}
              onApprove={handleApprove}
              onExport={handleExportFiling}
              onCreateSupplemental={async (code) => {
                await handleCreateSupplemental(code);
              }}
              onOpenVoucherDetail={onOpenVoucherDetail}
            />
          )}

          {subTab === 'pit_ledger' && (
            <PitEntriesSection
              taxYear={taxYear}
              periodType={toFilingFrequency(periodType)}
              periodIndex={periodIndex}
            />
          )}

          {subTab === 'bctc' && (
            <BctcStatementsSection
              key={`${activeBctcForm}-${activeBctcFiling?.updatedAt || 'none'}`}
              formCode={activeBctcForm}
              filing={activeBctcFiling}
              formConfig={findConfig(activeBctcForm)}
              busyKey={busyKey}
              onChangeFormCode={setActiveBctcForm}
              onCompute={() => handleCompute(activeBctcForm)}
              onReconcile={handleReconcile}
              onApprove={handleApprove}
              onExport={handleExportFiling}
              onOpenVoucherDetail={onOpenVoucherDetail}
              onBackfillCashflow={handleBackfillCashflow}
            />
          )}

          {subTab === 'reconciliation' && (
            <ReconciliationPanel
              filings={allFilings}
              onJumpToSource={handleJumpToSource}
              onNavigateSubTab={setSubTab}
            />
          )}

          {subTab === 'exports' && (
            <ExportHistorySection
              filings={allFilings}
              busyKey={busyKey}
              onDownloadExcel={handleExportFiling}
              onExportXml={handleExportXml}
            />
          )}
        </>
      </TabState>
    </div>
  );
}
