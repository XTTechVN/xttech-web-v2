'use client';

import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getAccessoryReplacements } from '@/actions';
import { Button, Drawer, DrawerBody, DrawerHeader, IconAction, TabState, Tabs, Tag } from '@/components-remake';
import { REPLACEMENT_STATUS_MAP, REPLACEMENT_STATUS_OPTIONS, REPLACEMENT_STATUS_TONE } from '@/config';
import type { ReplacementListItem, ReplacementStatus } from '@/types';
import { formatDateTime } from './format';
import { ReplaceDetail } from './replace-detail';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Cần `catalog:update` để hoàn tác */
  canRevert: boolean;
  /** Sau khi hoàn tác: làm mới danh sách phụ kiện và combo */
  onChanged: () => void;
}

type Filter = 'all' | ReplacementStatus;
const PAGE = 20;
const TABS: { value: Filter; label: string }[] = [{ value: 'all', label: 'Tất cả' }, ...REPLACEMENT_STATUS_OPTIONS];

function HistoryRow({ item: r, onOpen }: { item: ReplacementListItem; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex min-h-11 w-full cursor-pointer flex-col gap-1.5 px-4 py-3 text-left active:bg-slate-100 md:hover:bg-slate-50">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-slate-900">
          <span className="min-w-0 [overflow-wrap:anywhere]">{r.oldCode || r.oldName}</span>
          <ArrowRight size={14} className="flex-none text-slate-400" aria-label="thành" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{r.newCode || r.newName}</span>
          <span className="ml-auto flex-none">
            <Tag tone={REPLACEMENT_STATUS_TONE[r.status]}>{REPLACEMENT_STATUS_MAP[r.status]}</Tag>
          </span>
        </span>
        <span className="text-xs text-slate-600 [overflow-wrap:anywhere]">
          {r.oldName} → {r.newName}
        </span>
        <span className="text-xs text-slate-500">
          {r.comboCount} combo · {r.createdByName || '–'} · {formatDateTime(r.createdAt)}
        </span>
        {r.reason && <span className="text-xs text-slate-500 [overflow-wrap:anywhere]">Lý do: {r.reason}</span>}
      </button>
    </li>
  );
}

function HistoryList({ onOpen }: { onOpen: (id: number) => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  const q = useInfiniteQuery({
    queryKey: ['accessory-replacements', 'list', filter],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getAccessoryReplacements({ status: filter === 'all' ? undefined : filter, limit: PAGE, offset: pageParam }),
    getNextPageParam: (last) => (last.meta.next ? last.meta.offset + last.meta.limit : undefined),
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <>
      <Tabs tabs={TABS} value={filter} onChange={setFilter} label="Lọc theo trạng thái" />
      <DrawerBody>
        <div className="pt-4">
          <TabState
            loading={q.isLoading}
            error={q.isError}
            onRetry={() => q.refetch()}
            empty={items.length === 0}
            emptyText={filter === 'all' ? 'Chưa có lần thay thế phụ kiện nào.' : 'Không có lần thay thế nào ở trạng thái này.'}
          >
            <ul className="-mx-4 divide-y divide-slate-100 border-y border-slate-100">
              {items.map((r) => (
                <HistoryRow key={r.id} item={r} onOpen={() => onOpen(r.id)} />
              ))}
            </ul>
            {q.hasNextPage && (
              <div className="mt-3 flex justify-center">
                <Button variant="outline" loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
                  Xem thêm
                </Button>
              </div>
            )}
          </TabState>
        </div>
      </DrawerBody>
    </>
  );
}

function HistoryContent({ onClose, canRevert, onChanged }: Omit<Props, 'isOpen'>) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  return (
    <>
      <DrawerHeader
        compact
        title={selectedId === null ? 'Lịch sử thay thế phụ kiện' : 'Chi tiết thay thế'}
        media={
          selectedId !== null ? (
            <IconAction label="Quay lại danh sách" onClick={() => setSelectedId(null)}>
              <ArrowLeft size={18} />
            </IconAction>
          ) : undefined
        }
        onClose={onClose}
      />
      {selectedId === null ? (
        <HistoryList onOpen={setSelectedId} />
      ) : (
        <ReplaceDetail key={selectedId} id={selectedId} canRevert={canRevert} onChanged={onChanged} />
      )}
    </>
  );
}

// Lịch sử các lần thay thế phụ kiện trong combo; mở một lần để xem từng combo và hoàn tác
export function ReplaceHistoryDrawer({ isOpen, onClose, canRevert, onChanged }: Props) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Lịch sử thay thế phụ kiện" width={640}>
      {isOpen && <HistoryContent onClose={onClose} canRevert={canRevert} onChanged={onChanged} />}
    </Drawer>
  );
}
