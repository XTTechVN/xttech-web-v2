'use client';

import React, { useMemo } from 'react';
import { CheckCircle2, Eye, Loader2, SlidersHorizontal, Zap } from 'lucide-react';
import { Button, DataTable, IconAction, Tag, type Column } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import { FINANCE_BADGE_TONE_MAP, VOUCHER_TYPE_MAP } from '@/config/finance';
import { useCan } from '@/hooks';
import type { Account, SourceQueueItem } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';
import { SUGGESTED_INVOICE_BADGE_MAP } from './debts.constants';
import { AcceptanceCardActions, AcceptanceRowActions } from './source-queue-acceptance-actions';
import { AcceptanceNote, SourceTag, SupplierPendingNote } from './source-queue-row-parts';

interface SourceQueueTableProps {
  items: SourceQueueItem[];
  accounts: Account[];
  importingKey: string | null;
  onOpenVoucherDetail: (voucherId: number) => void;
  onConfigureItem: (item: SourceQueueItem) => void;
  onQuickImport: (item: SourceQueueItem) => void;
  onSkipItem: (item: SourceQueueItem) => void;
  onUnskipItem: (item: SourceQueueItem) => void;
}

const keyOf = (item: SourceQueueItem) => `${item.sourceType}-${item.sourceId}`;
const isAcceptance = (item: SourceQueueItem) => item.sourceType === 'project_acceptance';
// Biên bản bị chặn chưa có số gợi ý: không hiện 0 đồng
const amountText = (item: SourceQueueItem) =>
  isAcceptance(item) && item.blockedCode ? 'Chưa tính' : formatCurrency(item.amount);

export function SourceQueueTable({
  items,
  accounts,
  importingKey,
  onOpenVoucherDetail,
  onConfigureItem,
  onQuickImport,
  onSkipItem,
  onUnskipItem,
}: SourceQueueTableProps) {
  const { can } = useCan();
  const canCreate = can('finance_voucher:create');
  const canSkip = can('finance_voucher:update');
  const accountCodeById = useMemo(
    () => new Map(accounts.map((acc) => [acc.id, acc.accountCode])),
    [accounts],
  );

  const allTotalAmount = useMemo(
    () => items.reduce((sum, item) => sum + item.amount, 0),
    [items],
  );
  const totalLabel = `Trang này: tổng giá trị (${items.length} dòng)`;

  const suggestionOf = (item: SourceQueueItem) => {
    const typeMeta = VOUCHER_TYPE_MAP[item.suggestedVoucherType];
    const invoiceMeta = SUGGESTED_INVOICE_BADGE_MAP[item.suggestedHasValidInvoice ? 'true' : 'false'];
    const debitCode = item.suggestedDebitAccountId != null ? accountCodeById.get(item.suggestedDebitAccountId) : undefined;
    const creditCode = item.suggestedCreditAccountId != null ? accountCodeById.get(item.suggestedCreditAccountId) : undefined;
    return (
      <div className="flex flex-col items-start gap-1">
        <Tag tone={FINANCE_BADGE_TONE_MAP[typeMeta?.variant || 'default']}>
          {typeMeta?.shortLabel || item.suggestedVoucherType}
        </Tag>
        {debitCode && creditCode && (
          <span className="font-mono text-xs font-semibold text-primary">{`Nợ ${debitCode} / Có ${creditCode}`}</span>
        )}
        {item.suggestedCreditAccountId == null && <Tag tone="amber">Cần chọn TK Có</Tag>}
        {!isAcceptance(item) && (
          <Tag tone={FINANCE_BADGE_TONE_MAP[invoiceMeta.variant]}>{invoiceMeta.label}</Tag>
        )}
      </div>
    );
  };

  const statusOf = (item: SourceQueueItem) =>
    item.alreadyImported && item.existingVoucherId ? (
      <button
        type="button"
        onClick={() => onOpenVoucherDetail(item.existingVoucherId!)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1 whitespace-nowrap font-mono text-sm font-bold text-emerald-700 underline lg:min-h-0"
      >
        <CheckCircle2 size={14} />
        {item.existingVoucherNo || `CT #${item.existingVoucherId}`}
      </button>
    ) : item.skippedAt ? (
      <Tag>Đã bỏ qua</Tag>
    ) : (
      <Tag tone="amber">Chờ kiểm duyệt</Tag>
    );

  const acceptanceActions = (item: SourceQueueItem) => ({
    item,
    busy: importingKey === keyOf(item),
    canCreate,
    canSkip,
    onConfigure: onConfigureItem,
    onSkip: onSkipItem,
    onUnskip: onUnskipItem,
  });

  const contentOf = (item: SourceQueueItem) => (
    <>
      <div className="font-semibold text-slate-900">{item.title}</div>
      <div className="line-clamp-2 text-xs text-slate-500">{item.description}</div>
      {item.projectName && (
        <div className="text-xs font-medium text-primary">
          CT: {item.projectCode ? `${item.projectCode} - ` : ''}
          {item.projectName}
        </div>
      )}
      <SupplierPendingNote item={item} />
      <AcceptanceNote item={item} />
    </>
  );

  const columns: Column<SourceQueueItem>[] = [
    {
      key: 'source',
      header: 'Nguồn / Mã gốc',
      colClassName: 'w-[12%]',
      className: 'align-top',
      render: (item) => (
        <div className="flex flex-col items-start gap-1">
          <SourceTag item={item} />
          <span className="whitespace-nowrap font-mono font-bold text-slate-900">{item.sourceCode}</span>
          <span className="font-mono text-xs text-slate-500 xl:hidden">{item.sourceDate.slice(0, 10)}</span>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Ngày PS',
      wide: true,
      colClassName: 'w-[8%]',
      className: 'whitespace-nowrap px-2 align-top font-mono',
      render: (item) => item.sourceDate.slice(0, 10),
    },
    {
      key: 'content',
      header: 'Nội dung & Công trình',
      className: 'px-2 align-top',
      render: (item) => (
        <div className="flex flex-col gap-0.5">
          {contentOf(item)}
          <div className="flex flex-col items-start gap-1 xl:hidden">
            <span className="text-xs text-slate-700">{item.partnerName || '---'}</span>
            {suggestionOf(item)}
          </div>
        </div>
      ),
    },
    {
      key: 'partner',
      header: 'Đối tác',
      wide: true,
      colClassName: 'w-[11%]',
      className: 'px-2 align-top',
      render: (item) => item.partnerName || '---',
    },
    {
      key: 'suggestion',
      header: 'Gợi ý định khoản',
      wide: true,
      colClassName: 'w-[14%]',
      className: 'px-2 align-top',
      render: suggestionOf,
    },
    {
      key: 'amount',
      header: 'Giá trị (VNĐ)',
      colClassName: 'w-[12%]',
      className: cn(MONEY_COL, 'align-top'),
      render: (item) => <span className="font-bold text-slate-900">{amountText(item)}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      colClassName: 'w-[11%]',
      className: 'whitespace-nowrap px-2 align-top',
      render: statusOf,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      colClassName: 'w-[8%]',
      className: 'px-2 text-right align-top',
      render: (item) => {
        if (item.alreadyImported && item.existingVoucherId) {
          return (
            <div className="flex justify-end">
              <IconAction label="Xem chứng từ" onClick={() => onOpenVoucherDetail(item.existingVoucherId!)}>
                <Eye size={16} />
              </IconAction>
            </div>
          );
        }
        if (isAcceptance(item)) {
          return <AcceptanceRowActions {...acceptanceActions(item)} />;
        }
        if (!canCreate) return null;
        const busy = importingKey === keyOf(item);
        return (
          <div className="flex justify-end">
            <IconAction label="Chỉnh & Nhập" onClick={() => onConfigureItem(item)}>
              <SlidersHorizontal size={16} />
            </IconAction>
            <IconAction
              label="Import Nháp"
              disabled={busy}
              className="text-primary disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => onQuickImport(item)}
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
            </IconAction>
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      caption="Hàng chờ hạch toán bán tự động"
      rows={items}
      rowKey={keyOf}
      columns={columns}
      tableClassName="min-w-[64rem] xl:min-w-[70rem]"
      card={(item) => (
        <div className="flex flex-col gap-1.5 text-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col items-start gap-1">
              <SourceTag item={item} />
              <span className="font-mono font-bold text-slate-900">{item.sourceCode}</span>
            </div>
            <span className="font-mono font-bold tabular-nums text-primary">{amountText(item)}</span>
          </div>
          <span className="font-mono text-xs text-slate-500">{item.sourceDate.slice(0, 10)}</span>
          <div>{contentOf(item)}</div>
          <span className="text-xs text-slate-700">{item.partnerName || '---'}</span>
          {suggestionOf(item)}
          <div>{statusOf(item)}</div>
        </div>
      )}
      cardActions={(item) => {
        if (item.alreadyImported && item.existingVoucherId) {
          return (
            <Button variant="outline" icon={<Eye size={16} />} onClick={() => onOpenVoucherDetail(item.existingVoucherId!)}>
              Xem chứng từ
            </Button>
          );
        }
        if (isAcceptance(item)) {
          return <AcceptanceCardActions {...acceptanceActions(item)} />;
        }
        if (!canCreate) return null;
        return (
          <>
            <Button variant="outline" icon={<SlidersHorizontal size={16} />} onClick={() => onConfigureItem(item)}>
              Chỉnh & Nhập
            </Button>
            <Button icon={<Zap size={16} />} loading={importingKey === keyOf(item)} onClick={() => onQuickImport(item)}>
              Import Nháp
            </Button>
          </>
        );
      }}
      footer={{
        cells: { content: totalLabel, amount: formatCurrency(allTotalAmount) },
        card: (
          <div className="flex justify-between gap-2">
            <span>{totalLabel}</span>
            <span className="font-mono tabular-nums">{formatCurrency(allTotalAmount)}</span>
          </div>
        ),
      }}
    />
  );
}
