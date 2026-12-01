'use client';

import React from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { getDoorPositionHistory } from '@/actions';
import { Button, TabState } from '@/components-remake';
import { DOOR_HISTORY_PAGE_SIZE } from '@/config';
import { PositionHistoryEntry } from './position-history-entry';

interface PositionHistoryTimelineProps {
  projectId: number;
  positionId: number;
}

/** Lịch sử tương tác của một bộ cửa, mới nhất trước */
export function PositionHistoryTimeline({ projectId, positionId }: PositionHistoryTimelineProps) {
  const query = useInfiniteQuery({
    queryKey: ['door_position_history', projectId, positionId],
    queryFn: ({ pageParam }) =>
      getDoorPositionHistory(projectId, positionId, { offset: pageParam, limit: DOOR_HISTORY_PAGE_SIZE }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.meta.next ? last.meta.offset + last.meta.limit : undefined),
    // Mỗi lần mở tab là tải lại: lưu bản vẽ, đo đạc... ở nơi khác đều sinh mục mới
    refetchOnMount: 'always',
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="mx-auto w-full max-w-3xl p-3 md:p-4">
      <TabState
        loading={query.isPending}
        error={query.isError && items.length === 0}
        onRetry={() => query.refetch()}
        empty={items.length === 0}
        emptyText="Chưa có ghi nhận nào cho bộ cửa này."
      >
        <ol className="relative flex flex-col gap-3 pl-5 before:absolute before:top-2 before:bottom-2 before:left-2 before:w-[1.5px] before:bg-slate-200">
          {items.map((item) => (
            <PositionHistoryEntry key={item.id} item={item} />
          ))}
        </ol>
        {query.hasNextPage && (
          <div className="mt-3 flex justify-center">
            <Button variant="outline" loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
              {query.isFetchNextPageError ? 'Tải lỗi, thử lại' : 'Xem thêm'}
            </Button>
          </div>
        )}
      </TabState>
    </div>
  );
}
