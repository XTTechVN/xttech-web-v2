'use client';

import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import dayjs from 'dayjs';
import {
  ConfirmDelete,
  Drawer,
  DrawerBody,
  DrawerHeader,
  IconAction,
  TabState,
} from '@/components-remake';
import { deleteBankStatementImport, getBankStatementImports } from '@/actions/finance/bank-statement';
import { useCan } from '@/hooks';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import type { BankStatementImport } from '@/types';
import { Pager } from './pager';
import { STATEMENT_QUERY_KEY } from './statement.utils';

const PAGE_SIZE = 20;

interface ImportsDrawerProps {
  bankAccountId: number;
  isOpen: boolean;
  onClose: () => void;
}

export function ImportsDrawer({ bankAccountId, isOpen, onClose }: ImportsDrawerProps) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [deleting, setDeleting] = useState<BankStatementImport | null>(null);
  const query = useQuery({
    queryKey: [...STATEMENT_QUERY_KEY, 'imports', bankAccountId, offset],
    queryFn: () => getBankStatementImports({ bankAccountId, offset, limit: PAGE_SIZE }),
    enabled: isOpen && can('finance:read'),
    placeholderData: keepPreviousData,
  });
  const items = query.data?.items ?? [];
  const canDelete = can('finance_voucher:delete');

  const remove = useMutation({
    mutationFn: deleteBankStatementImport,
    onSuccess: async () => {
      showSuccessToast('Đã xóa lần nhập.');
      setDeleting(null);
      setOffset(0);
      await queryClient.invalidateQueries({ queryKey: STATEMENT_QUERY_KEY });
    },
    onError: (err) => {
      showErrorToast(err, 'Không thể xóa lần nhập');
      setDeleting(null);
    },
  });

  return (
    <>
      <Drawer isOpen={isOpen} onClose={onClose} label="Các lần nhập sao kê" width={560}>
        <DrawerHeader compact title="Các lần nhập sao kê" onClose={onClose} />
        <DrawerBody>
          <div className="space-y-3 pt-3">
            <TabState
              loading={query.isLoading}
              error={query.isError}
              onRetry={() => void query.refetch()}
              empty={items.length === 0}
              emptyText="Chưa nhập sao kê lần nào cho tài khoản này."
            >
              <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 [overflow-wrap:anywhere]">{item.fileName}</p>
                      <p className="text-xs text-slate-500">
                        {dayjs(item.createdAt).format('DD/MM/YYYY HH:mm')}
                        {item.createdByName ? ` • ${item.createdByName}` : ''} • {item.rowCount} dòng,{' '}
                        {item.matchedCount} đã ghép
                      </p>
                    </div>
                    {canDelete && (
                      <IconAction label={`Xóa lần nhập ${item.fileName}`} danger onClick={() => setDeleting(item)}>
                        <Trash2 size={16} />
                      </IconAction>
                    )}
                  </li>
                ))}
              </ul>
            </TabState>
            <Pager offset={offset} limit={PAGE_SIZE} total={query.data?.meta.total ?? 0} onChange={setOffset} />
          </div>
        </DrawerBody>
      </Drawer>

      <ConfirmDelete
        containerClassName="z-[55]"
        isOpen={Boolean(deleting)}
        title="Xóa lần nhập sao kê"
        pending={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      >
        Xóa {deleting?.rowCount} dòng của tệp <strong>{deleting?.fileName}</strong>? Những ngày mà lần nhập khác đã bỏ
        qua vì trùng với tệp này cũng sẽ mất, muốn có lại thì phải nhập tệp đó lần nữa. Nếu còn dòng đã ghép thì phải bỏ
        ghép trước.
      </ConfirmDelete>
    </>
  );
}
