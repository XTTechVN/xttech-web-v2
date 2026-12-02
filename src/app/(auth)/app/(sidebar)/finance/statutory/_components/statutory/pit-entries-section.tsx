'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileSpreadsheet, Plus, RefreshCw, Save } from 'lucide-react';
import { Alert } from '@/components';
import { Button, TabState, Tag } from '@/components-remake';
import { LedgerSummary } from '@/components/finance/shared';
import {
  bulkUpsertPitEntries,
  getPitEntries,
  syncPitEntriesFromGl,
} from '@/actions';
import type {
  FilingFrequency,
  PitEntryInput,
  PitLedgerSummary,
} from '@/types';
import { formatCurrency, getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';
import { PitEntriesTable } from './pit-entries-table';

const PitExcelImportDrawer = dynamic(
  () => import('./pit-excel-import-drawer').then((m) => m.PitExcelImportDrawer),
  { ssr: false },
);

export interface PitEntriesSectionProps {
  taxYear: number;
  periodType: FilingFrequency;
  periodIndex: number;
}

function PitTableEditor({
  summary,
  taxYear,
  periodType,
  periodIndex,
}: {
  summary: PitLedgerSummary;
  taxYear: number;
  periodType: FilingFrequency;
  periodIndex: number;
}) {
  const queryClient = useQueryClient();
  const [rows, setRows] = useState<PitEntryInput[]>(() =>
    summary.items.map((item) => ({
      employeeId: item.employeeId ?? null,
      fullName: item.fullName,
      taxCode: item.taxCode ?? null,
      idNumber: item.idNumber ?? null,
      contractCategory: item.contractCategory,
      isTaxDeducted: item.isTaxDeducted,
      grossTaxableIncome: item.grossTaxableIncome,
      personalDeduction: item.personalDeduction,
      dependentCount: item.dependentCount,
      dependentDeduction: item.dependentDeduction,
      insuranceDeduction: item.insuranceDeduction,
      otherDeduction: item.otherDeduction,
      assessableIncome: item.assessableIncome,
      withheldPitAmount: item.withheldPitAmount,
      sourceVoucherIds: item.sourceVoucherIds || [],
      status: item.status,
      note: item.note ?? null,
    })),
  );
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const totalGross = rows.reduce((s, r) => s + (r.grossTaxableIncome || 0), 0);
  const totalPit = rows.reduce((s, r) => s + (r.withheldPitAmount || 0), 0);

  const updateRow = (idx: number, patch: Partial<PitEntryInput>) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const merged = { ...row, ...patch };
        const assessable = Math.max(
          0,
          (merged.grossTaxableIncome || 0) -
            (merged.personalDeduction || 0) -
            (merged.dependentDeduction || 0) -
            (merged.insuranceDeduction || 0) -
            (merged.otherDeduction || 0),
        );
        return { ...merged, assessableIncome: assessable };
      }),
    );
  };

  const handleSyncGl = async () => {
    setSyncing(true);
    try {
      await syncPitEntriesFromGl({ taxYear, periodType, periodIndex });
      await queryClient.invalidateQueries({ queryKey: ['finance', 'statutory'] });
      showSuccessToast('Đã đồng bộ bảng kê TNCN từ Sổ cái TK 334 / 3335');
    } catch (err) {
      showErrorToast(err, 'Không thể đồng bộ từ Sổ cái');
    } finally {
      setSyncing(false);
    }
  };

  const handleSave = async () => {
    if (rows.some((r) => !r.fullName.trim())) {
      showErrorToast('Vui lòng nhập đầy đủ Họ tên cho tất cả dòng nhân sự.');
      return;
    }
    setSaving(true);
    try {
      await bulkUpsertPitEntries({ taxYear, periodType, periodIndex, entries: rows });
      await queryClient.invalidateQueries({ queryKey: ['finance', 'statutory'] });
      showSuccessToast('Đã lưu bảng kê khấu trừ thuế TNCN');
    } catch (err) {
      showErrorToast(err, 'Không thể lưu bảng kê TNCN');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <LedgerSummary
        className="md:grid-cols-4"
        items={[
          {
            label: 'Tổng TN chịu thuế (Bảng kê)',
            value: formatCurrency(totalGross),
            valueClassName: 'text-primary',
          },
          { label: 'Tổng Sổ cái TK 334* (GL)', value: formatCurrency(summary.gl334Total) },
          {
            label: 'Thuế TNCN khấu trừ (Bảng kê)',
            value: formatCurrency(totalPit),
            valueClassName: 'text-primary',
          },
          { label: 'TK 3335* (GL) & RC-06', value: formatCurrency(summary.gl3335Total) },
        ]}
      />
      <div className="flex items-center gap-2 text-xs text-slate-500">
        Đối chiếu RC-06:
        <Tag tone={summary.isMatchedWithGl ? 'green' : 'red'}>
          {summary.isMatchedWithGl ? 'Khớp RC-06' : 'Lệch GL'}
        </Tag>
      </div>

      <div className="flex flex-col gap-2 rounded-block border border-slate-200/80 bg-white p-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            loading={syncing}
            onClick={handleSyncGl}
            icon={<RefreshCw size={16} />}
          >
            Đồng bộ từ Sổ cái TK 334 / 3335
          </Button>
          <Button
            variant="outline"
            onClick={() => setImportOpen(true)}
            icon={<FileSpreadsheet size={16} />}
          >
            Nhập Excel Bảng lương
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              setRows((prev) => [
                ...prev,
                {
                  fullName: '',
                  contractCategory: 'resident_gte_3m',
                  isTaxDeducted: true,
                  grossTaxableIncome: 0,
                  personalDeduction: 11_000_000,
                  dependentCount: 0,
                  dependentDeduction: 0,
                  insuranceDeduction: 0,
                  otherDeduction: 0,
                  assessableIncome: 0,
                  withheldPitAmount: 0,
                  status: 'verified',
                },
              ])
            }
            icon={<Plus size={16} />}
          >
            Thêm dòng
          </Button>
        </div>
        <Button loading={saving} onClick={handleSave} icon={<Save size={16} />}>
          Lưu Bảng kê TNCN
        </Button>
      </div>

      <PitEntriesTable
        rows={rows}
        onUpdateRow={updateRow}
        onRemoveRow={(idx) => setRows((prev) => prev.filter((_, i) => i !== idx))}
      />

      <PitExcelImportDrawer
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onConfirmImport={(imported) => setRows(imported)}
      />
    </div>
  );
}

export function PitEntriesSection({
  taxYear,
  periodType,
  periodIndex,
}: PitEntriesSectionProps) {
  const { data, isLoading, isError, error, dataUpdatedAt, refetch } = useQuery({
    queryKey: ['finance', 'statutory', 'pit-entries', taxYear, periodType, periodIndex],
    queryFn: () => getPitEntries({ taxYear, periodType, periodIndex }),
  });

  return (
    <div className="space-y-4">
      {isError && (
        <Alert variant="danger" title="Không thể tải bảng kê khấu trừ thuế TNCN">
          {getErrorMessage(error)}
        </Alert>
      )}
      <TabState
        loading={isLoading || (!data && !isError)}
        error={isError && !data}
        onRetry={() => refetch()}
        empty={false}
        emptyText=""
      >
        {data && (
          <PitTableEditor
            key={`${taxYear}-${periodType}-${periodIndex}-${dataUpdatedAt}`}
            summary={data}
            taxYear={taxYear}
            periodType={periodType}
            periodIndex={periodIndex}
          />
        )}
      </TabState>
    </div>
  );
}
