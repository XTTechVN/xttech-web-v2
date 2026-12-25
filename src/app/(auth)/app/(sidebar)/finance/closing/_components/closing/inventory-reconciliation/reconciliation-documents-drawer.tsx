'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { getReconciliationDocuments } from '@/actions';
import { Drawer, DrawerBody, DrawerHeader, TabState, Tag } from '@/components-remake';
import { TablePagination } from '@/components/table';
import { RECONCILIATION_CAUSE_MAP, RECONCILIATION_GROUP_MAP, reconciliationHint } from '@/config/finance-reconciliation';
import type { ReconciliationDocument, ReconciliationRow } from '@/types';
import { formatCurrency } from '@/utils';
import { rowTitle } from './reconciliation-table';

interface Props {
  year: number;
  month: number;
  row: ReconciliationRow | null;
  onClose: () => void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

const day = (value: string) => dayjs(value).format('DD/MM/YYYY');

function DocumentItem({ doc, onOpenVoucherDetail }: { doc: ReconciliationDocument; onOpenVoucherDetail: (id: number) => void }) {
  const figures = [
    ['Tiền phiếu', doc.receiptAmount === null ? '—' : formatCurrency(doc.receiptAmount)],
    ['Giá trị kho', formatCurrency(doc.cardValue)],
    ['Sổ cái', formatCurrency(doc.ledgerValue)],
    ['Lệch', formatCurrency(doc.difference)],
  ];
  return (
    <li className="space-y-1.5 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Tag tone={RECONCILIATION_GROUP_MAP[doc.group].tone}>{RECONCILIATION_CAUSE_MAP[doc.cause].label}</Tag>
        {doc.receiptCode && <span className="font-mono font-bold text-slate-900">{doc.receiptCode}</span>}
        {doc.approvedDate && <span className="text-xs text-slate-500">{`duyệt ${day(doc.approvedDate)}`}</span>}
      </div>
      {doc.voucherId !== null && (
        <p className="text-xs text-slate-500">
          <button
            type="button"
            onClick={() => onOpenVoucherDetail(doc.voucherId as number)}
            className="min-h-11 cursor-pointer font-mono font-bold text-primary underline underline-offset-2 md:min-h-0"
          >
            {doc.voucherNo}
          </button>
          {doc.voucherStatus === 'draft' ? ' · còn nháp' : doc.postingDate ? ` · ghi sổ ${day(doc.postingDate)}` : ''}
        </p>
      )}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
        {figures.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-2 text-xs">
            <dt className="text-slate-500">{label}</dt>
            <dd className="font-mono tabular-nums text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-slate-700">{reconciliationHint(doc)}</p>
    </li>
  );
}

const PAGE_SIZE = 20;

// Dựng lại theo từng dòng: trang luôn bắt đầu từ 1
function DocumentList({ year, month, row, onOpenVoucherDetail }: Omit<Props, 'onClose' | 'row'> & { row: ReconciliationRow }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const params = {
    year,
    month,
    kind: row.kind,
    warehouseItemId: row.warehouseItemId ?? undefined,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  };
  const query = useQuery({
    queryKey: ['finance', 'inventory-reconciliation', 'documents', params],
    queryFn: () => getReconciliationDocuments(params),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
  const docs = query.data?.items ?? [];
  const totalPages = Math.ceil((query.data?.meta.total ?? 0) / pageSize);

  return (
    <div className="space-y-3 pt-4">
      <TabState
        loading={query.isLoading}
        error={query.isError && !query.data}
        onRetry={() => query.refetch()}
        empty={docs.length === 0}
        emptyText="Không có chứng từ, phiếu nào làm lệch dòng này."
      >
        <ul className="divide-y divide-slate-100">
          {docs.map((doc, i) => (
            <DocumentItem key={`${doc.cause}-${doc.receiptId}-${doc.voucherId}-${i}`} doc={doc} onOpenVoucherDetail={onOpenVoucherDetail} />
          ))}
        </ul>
      </TabState>
      {totalPages > 1 && (
        <TablePagination
          currentPage={page}
          totalPages={totalPages}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}

export function ReconciliationDocumentsDrawer({ row, onClose, ...props }: Props) {
  const title = row ? rowTitle(row) : 'Chi tiết đối soát';
  return (
    <Drawer isOpen={row !== null} onClose={onClose} label={title} width={520}>
      <DrawerHeader compact title={title} onClose={onClose} />
      <DrawerBody>
        {row && <DocumentList key={`${row.kind}-${row.warehouseItemId}`} row={row} {...props} />}
      </DrawerBody>
    </Drawer>
  );
}
