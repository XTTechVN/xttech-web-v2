'use client';

import React, { useState } from 'react';
import dayjs from 'dayjs';
import { Download } from 'lucide-react';
import { Alert, Switch } from '@/components';
import { FixedAssetDetailDrawer, FixedAssetReconcilePanel } from '@/components/finance/fixed-asset';
import { Button, Select, TabState, Tabs } from '@/components-remake';
import {
  FIXED_ASSET_GROUP_OPTIONS,
  FIXED_ASSET_REPORT_MAX_MONTHS,
} from '@/config/finance-fixed-asset';
import { useFixedAssetDepreciationReport, useFixedAssetRegister } from '@/hooks/finance';
import type { FixedAssetGroup } from '@/types';
import { showErrorToast } from '@/utils';
import { exportDepreciationScheduleExcel, exportFixedAssetRegisterExcel } from '@/utils/finance/excel';
import { FixedAssetDepreciationTable } from './fixed-asset-depreciation-table';
import { FIXED_ASSET_REPORT_TABS, type FixedAssetReportTabKey } from './fixed-asset-report.constants';
import { FixedAssetRegisterTable } from './fixed-asset-register-table';

interface Props {
  /** Khoảng ngày của bộ chọn kỳ báo cáo: `toDate` là ngày chốt sổ TSCĐ và đối soát, cả khoảng là kỳ của bảng khấu hao */
  fromDate: string;
  toDate: string;
}

/** Tab "Tài sản cố định" của Báo cáo: Sổ TSCĐ, Bảng tính khấu hao, Đối soát; xuất Excel phía trình duyệt */
export function FixedAssetReportSection({ fromDate, toDate }: Props) {
  const [tab, setTab] = useState<FixedAssetReportTabKey>('register');
  const [group, setGroup] = useState('');
  const [includeDisposed, setIncludeDisposed] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);

  const to = dayjs(toDate);
  const earliest = to.subtract(FIXED_ASSET_REPORT_MAX_MONTHS - 1, 'month').startOf('month');
  const rawFrom = dayjs(fromDate);
  const from = rawFrom.isBefore(earliest, 'month') ? earliest : rawFrom;
  const isClamped = rawFrom.isBefore(earliest, 'month');

  const register = useFixedAssetRegister(
    {
      asOfDate: toDate,
      assetGroup: (group || undefined) as FixedAssetGroup | undefined,
      includeDisposed,
    },
    tab === 'register',
  );
  const depreciation = useFixedAssetDepreciationReport(
    { fromYear: from.year(), fromMonth: from.month() + 1, toYear: to.year(), toMonth: to.month() + 1 },
    tab === 'depreciation',
  );

  const handleExport = async (task: () => Promise<void>) => {
    try {
      await task();
    } catch (err) {
      showErrorToast(err, 'Không thể xuất file Excel');
    }
  };

  return (
    <div className="space-y-3">
      <Tabs label="Báo cáo tài sản cố định" tabs={FIXED_ASSET_REPORT_TABS} value={tab} onChange={setTab} className="px-0" />

      {tab === 'register' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
            <div className="w-full sm:w-64">
              <Select
                side
                label="Nhóm tài sản"
                value={group}
                clearLabel="Tất cả nhóm"
                placeholder="Tất cả nhóm"
                options={FIXED_ASSET_GROUP_OPTIONS.map(({ value, label }) => ({ value, label }))}
                onChange={setGroup}
              />
            </div>
            <Switch label="Gồm tài sản đã thanh lý" checked={includeDisposed} onChange={(e) => setIncludeDisposed(e.target.checked)} />
            {register.data && (
              <Button
                variant="outline"
                iconOnly="mobile"
                icon={<Download size={16} />}
                className="sm:ml-auto"
                onClick={() => register.data && handleExport(() => exportFixedAssetRegisterExcel(register.data))}
              >
                Xuất Excel Sổ TSCĐ
              </Button>
            )}
          </div>
          <TabState
            loading={register.isLoading}
            error={register.isError}
            onRetry={() => register.refetch()}
            empty={!register.data}
            emptyText="Chưa có dữ liệu sổ tài sản cố định."
          >
            {register.data && <FixedAssetRegisterTable report={register.data} onOpenAsset={setDetailId} />}
          </TabState>
        </div>
      )}

      {tab === 'depreciation' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Kỳ: {from.format('MM/YYYY')} đến {to.format('MM/YYYY')} (tối đa {FIXED_ASSET_REPORT_MAX_MONTHS} tháng)
            </p>
            {depreciation.data && (
              <Button
                variant="outline"
                iconOnly="mobile"
                icon={<Download size={16} />}
                onClick={() => depreciation.data && handleExport(() => exportDepreciationScheduleExcel(depreciation.data))}
              >
                Xuất Excel Bảng khấu hao
              </Button>
            )}
          </div>
          {isClamped && (
            <Alert variant="info">
              Khoảng ngày vượt {FIXED_ASSET_REPORT_MAX_MONTHS} tháng nên bảng chỉ hiện {FIXED_ASSET_REPORT_MAX_MONTHS} tháng gần nhất đến ngày cuối.
            </Alert>
          )}
          <TabState
            loading={depreciation.isLoading}
            error={depreciation.isError}
            onRetry={() => depreciation.refetch()}
            empty={!depreciation.data}
            emptyText="Chưa có dữ liệu bảng tính khấu hao."
          >
            {depreciation.data && <FixedAssetDepreciationTable report={depreciation.data} onOpenAsset={setDetailId} />}
          </TabState>
        </div>
      )}

      {tab === 'reconcile' && <FixedAssetReconcilePanel asOfDate={toDate} />}

      <FixedAssetDetailDrawer assetId={detailId} onClose={() => setDetailId(null)} />
    </div>
  );
}
