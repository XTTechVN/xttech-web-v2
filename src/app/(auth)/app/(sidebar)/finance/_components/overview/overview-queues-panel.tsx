'use client';

import React from 'react';
import { BookCheck, Clock, Inbox, ShieldAlert } from 'lucide-react';
import { Alert } from '@/components';
import { DataTable, TabState, Tag, type Column } from '@/components-remake';
import {
  FINANCE_BADGE_TONE_MAP,
  FINANCE_PAGE_META,
  getTaxDeductibleBadge,
  VOUCHER_STATUS_MAP,
  VOUCHER_TYPE_MAP,
} from '@/config/finance';
import { usePageTransition } from '@/contexts';
import { formatCurrency } from '@/utils/currency';
import type { FinanceDashboard } from '@/types';

type RecentVoucher = FinanceDashboard['recentVouchers'][number];

export interface OverviewQueuesPanelProps {
  dashboard: FinanceDashboard;
  onOpenVoucherDetail: (voucherId: number) => void;
}

function StatusTag({ voucher }: { voucher: RecentVoucher }) {
  const meta = VOUCHER_STATUS_MAP[voucher.status];
  if (!meta) return null;
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>;
}

function InvoiceTaxTags({ voucher }: { voucher: RecentVoucher }) {
  const tax = getTaxDeductibleBadge(voucher.isTaxDeductible);
  return (
    <>
      <Tag tone={voucher.hasValidInvoice ? 'blue' : 'slate'}>{voucher.hasValidInvoice ? 'Có HĐ' : 'Không HĐ'}</Tag>
      <Tag tone={FINANCE_BADGE_TONE_MAP[tax.variant]}>{tax.shortLabel || tax.label}</Tag>
    </>
  );
}

const typeText = (v: RecentVoucher) => {
  const typeLabel = VOUCHER_TYPE_MAP[v.voucherType]?.shortLabel || v.voucherType;
  const partner = v.partnerName || v.contactName;
  return partner ? `${typeLabel} • ${partner}` : typeLabel;
};

const COLUMNS: Column<RecentVoucher>[] = [
  {
    key: 'voucher',
    header: 'Số CT / Ngày',
    colClassName: 'w-[22%]',
    className: 'whitespace-nowrap',
    render: (v) => (
      <div className="flex flex-col">
        <span className="font-mono font-bold text-slate-900">{v.voucherNo}</span>
        <span className="text-xs text-slate-500">{v.voucherDate}</span>
      </div>
    ),
  },
  {
    key: 'content',
    header: 'Loại / Diễn giải',
    render: (v) => (
      <div className="flex flex-col">
        <span className="truncate font-semibold text-slate-800" title={v.description}>
          {v.description}
        </span>
        <span className="truncate text-xs text-slate-400">{typeText(v)}</span>
      </div>
    ),
  },
  {
    key: 'tax',
    header: 'HĐ & Thuế',
    wide: true,
    colClassName: 'w-[17%]',
    className: 'px-2',
    render: (v) => (
      <div className="flex flex-wrap gap-1">
        <InvoiceTaxTags voucher={v} />
      </div>
    ),
  },
  {
    key: 'amount',
    header: 'Số tiền',
    colClassName: 'w-[24%]',
    className: 'whitespace-nowrap px-2 text-right font-bold tabular-nums text-primary [&:is(td)]:font-mono',
    render: (v) => formatCurrency(v.totalAmount),
  },
  {
    key: 'status',
    header: 'Trạng thái',
    wide: true,
    colClassName: 'w-[12%]',
    className: 'px-2 text-center',
    render: (v) => <StatusTag voucher={v} />,
  },
];

const QUEUE_BASE =
  'flex cursor-pointer items-center justify-between gap-2 rounded-block border p-3 text-left transition';

export function OverviewQueuesPanel({
  dashboard,
  onOpenVoucherDetail,
}: OverviewQueuesPanelProps) {
  const { navigateTo } = usePageTransition();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 space-y-3">
        <div className="space-y-3 rounded-block border border-slate-200/80 bg-white p-4">
          <h3 className="font-heading text-sm font-semibold text-slate-900">
            Hàng chờ xử lý &amp; Cảnh báo Thuế
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => navigateTo(FINANCE_PAGE_META.cash.path)}
              className={`${QUEUE_BASE} border-amber-200 bg-amber-50/60 md:hover:bg-amber-50`}
            >
              <div className="flex items-center gap-2.5">
                <Clock size={16} className="text-amber-600 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Phiếu Tiền mặt Nháp chờ ghi sổ
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    Tổng giá trị: {formatCurrency(dashboard.pendingCashDraftAmount)}
                  </div>
                </div>
              </div>
              <Tag tone="amber">{String(dashboard.pendingCashDraftCount)}</Tag>
            </button>

            <button
              type="button"
              onClick={() => navigateTo(FINANCE_PAGE_META.cash.path)}
              className={`${QUEUE_BASE} border-sky-200 bg-sky-50/60 md:hover:bg-sky-50`}
            >
              <div className="flex items-center gap-2.5">
                <BookCheck size={16} className="text-sky-600 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Chứng từ Nháp chờ Kế toán ghi sổ
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Kiểm tra hóa đơn GTGT &amp; ghi Sổ cái
                  </div>
                </div>
              </div>
              <Tag tone="blue">{String(dashboard.pendingPostCount)}</Tag>
            </button>

            <button
              type="button"
              onClick={() => navigateTo(FINANCE_PAGE_META.debts.path)}
              className={`${QUEUE_BASE} border-primary/20 bg-primary/5 md:hover:bg-primary/10`}
            >
              <div className="flex items-center gap-2.5">
                <Inbox size={16} className="text-primary shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Hàng chờ bán tự động (HĐ / Kho / Kính)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Nhấn để nạp nhanh thành phiếu nháp
                  </div>
                </div>
              </div>
              <Tag tone="teal">{String(dashboard.pendingSourceQueueCount)}</Tag>
            </button>
          </div>

          {dashboard.nonCashWarningCount > 0 ? (
            <Alert variant="danger" title={`Cảnh báo ${dashboard.nonCashWarningCount} phiếu chi tiền mặt lớn`}>
              Có chứng từ chi tiền mặt đạt hoặc vượt ngưỡng thanh toán không dùng tiền mặt (5 triệu đồng). Kiểm tra tại trang Thuế &amp; HĐĐT để xử lý chỉ tiêu B4 kịp thời.
            </Alert>
          ) : (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              <ShieldAlert size={15} className="text-emerald-600 shrink-0" />
              <span>Không có chứng từ chi tiền mặt vượt ngưỡng rủi ro thuế.</span>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3 lg:col-span-7">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-sm font-semibold text-slate-900">Chứng từ phát sinh gần đây</h3>
          <button
            type="button"
            onClick={() => navigateTo(FINANCE_PAGE_META.cash.path)}
            className="cursor-pointer text-xs font-semibold text-primary md:hover:underline"
          >
            Xem tất cả →
          </button>
        </div>

        <TabState
          loading={false}
          empty={dashboard.recentVouchers.length === 0}
          emptyText="Chưa có chứng từ nào trong kỳ."
        >
          <DataTable
            caption="Chứng từ phát sinh gần đây. Bấm vào một dòng để xem chi tiết."
            rows={dashboard.recentVouchers}
            rowKey={(v) => v.id}
            columns={COLUMNS}
            tableClassName="min-w-[40rem] xl:min-w-[58rem]"
            onOpen={(v) => onOpenVoucherDetail(v.id)}
            card={(v) => (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-2 text-sm">
                  <span className="font-mono font-bold text-slate-900">{v.voucherNo}</span>
                  <StatusTag voucher={v} />
                </div>
                <div className="text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">{v.description}</div>
                <div className="text-xs text-slate-500">{typeText(v)}</div>
                <div className="flex flex-wrap gap-1">
                  <InvoiceTaxTags voucher={v} />
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-1.5">
                  <span className="text-xs text-slate-500">{v.voucherDate}</span>
                  <span className="font-mono text-sm font-bold tabular-nums text-primary">
                    {formatCurrency(v.totalAmount)}
                  </span>
                </div>
              </div>
            )}
          />
        </TabState>
      </div>
    </div>
  );
}
