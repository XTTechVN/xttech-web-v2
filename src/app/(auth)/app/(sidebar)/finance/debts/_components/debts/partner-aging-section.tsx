'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Download } from 'lucide-react';
import { Alert } from '@/components';
import { Button, DateTimeField, SearchField, TabState, Tag } from '@/components-remake';
import { getArApAgingReport } from '@/actions';
import { useCan } from '@/hooks';
import type { ArApAgingItem } from '@/types';
import { formatCurrency, getErrorMessage } from '@/utils';
import { exportArApAgingExcel } from './ar-ap-export';
import { DebtConfirmationDrawer } from './debt-confirmation-drawer';
import { PAYABLE_AGING_NOTES } from './debts.constants';
import { PartnerAgingTable } from './partner-aging-table';
import { PartnerLedgerPanel } from './partner-ledger-panel';
import { PayablesDueSection } from './payables-due-section';

interface PartnerAgingSectionProps {
  kind: 'receivable' | 'payable';
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function PartnerAgingSection({
  kind,
  refreshSignal = 0,
  onOpenVoucherDetail,
}: PartnerAgingSectionProps) {
  const { can } = useCan();
  const [confirmPartner, setConfirmPartner] = useState<ArApAgingItem | null>(null);
  const [search, setSearch] = useState('');
  const [asOfDate, setAsOfDate] = useState<string>(() => dayjs().format('YYYY-MM-DD'));
  const [selectedPartner, setSelectedPartner] = useState<ArApAgingItem | null>(null);

  const { data: report, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance-ar-ap-aging', kind, asOfDate, search, refreshSignal],
    queryFn: () =>
      getArApAgingReport({
        kind,
        asOfDate,
        search: search || undefined,
      }),
  });

  const items = report?.items || [];
  const confirmPartnerType = kind === 'payable' ? 'supplier' : 'customer';
  const getConfirmAction = (partner: ArApAgingItem) =>
    can('finance:read') && partner.partnerType === confirmPartnerType
      ? () => setConfirmPartner(partner)
      : undefined;
  const title =
    kind === 'receivable' ? 'Phải thu Khách hàng (TK 131)' : 'Phải trả Nhà cung cấp (TK 331)';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <SearchField
          label={`Tìm đối tượng ${title}`}
          placeholder={`Tìm theo tên, mã, SĐT (${title})...`}
          value={search}
          onChange={setSearch}
        />
        <DateTimeField
          label="Tại ngày"
          hideLabel
          value={asOfDate}
          // Đang gõ dở thì giữ ngày hợp lệ gần nhất
          onChange={(value) => value && setAsOfDate(value)}
          className="w-40"
        />
        {report && items.length > 0 && (
          <Button variant="outline" iconOnly="mobile" icon={<Download size={16} />} onClick={() => exportArApAgingExcel(report)}>
            Xuất Excel
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Tag tone="teal">{`Tổng dư: ${formatCurrency(report?.totalBalance ?? 0)}`}</Tag>
        <Tag>100% Sổ Tài chính</Tag>
      </div>

      {kind === 'payable' && (
        <ul className="space-y-0.5 text-xs text-slate-500">
          {PAYABLE_AGING_NOTES.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      {isError && (
        <Alert variant="danger" title="Không thể tải báo cáo tuổi nợ">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && items.length === 0}
        onRetry={() => refetch()}
        empty={items.length === 0}
        emptyText={`Chưa có số dư công nợ ${kind === 'receivable' ? 'phải thu 131' : 'phải trả 331'} tại ngày ${asOfDate}.`}
      >
        <PartnerAgingTable kind={kind} items={items} onSelectPartner={setSelectedPartner} getConfirmAction={getConfirmAction} />
      </TabState>

      {kind === 'payable' && (
        <PayablesDueSection
          asOfDate={asOfDate}
          refreshSignal={refreshSignal}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}

      {confirmPartner && (
        <DebtConfirmationDrawer
          key={confirmPartner.partnerId}
          kind={kind}
          partnerId={confirmPartner.partnerId}
          partnerName={confirmPartner.partnerName}
          onClose={() => setConfirmPartner(null)}
        />
      )}

      {selectedPartner && (
        <PartnerLedgerPanel
          key={`${selectedPartner.partnerType}-${selectedPartner.partnerId}-${asOfDate}`}
          partner={selectedPartner}
          kind={kind}
          asOfDate={asOfDate}
          onClose={() => setSelectedPartner(null)}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}
    </div>
  );
}
