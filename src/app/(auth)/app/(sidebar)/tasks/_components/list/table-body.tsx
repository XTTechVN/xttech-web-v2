'use client';

import { Skeleton } from '@/components';
import { Button } from '@/components-remake';
import { TaskList } from './list';

interface Props extends React.ComponentProps<typeof TaskList> {
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  emptyText: string;
  emptyAction?: React.ReactNode;
  /** Số việc chưa tải; 0 = hết */
  moreCount: number;
  loadingMore: boolean;
  onMore: () => void;
}

// Đang tải / lỗi / trống / danh sách kèm nút xem thêm
export function TaskTableBody({ loading, error, onRetry, emptyText, emptyAction, moreCount, loadingMore, onMore, ...list }: Props) {
  if (loading) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-block" />
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-block border border-slate-200/80 bg-white py-12 text-center">
        <p className="text-sm text-slate-600">Không tải được danh sách công việc.</p>
        <Button variant="outline" onClick={onRetry}>
          Thử lại
        </Button>
      </div>
    );
  }
  if (list.rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-block border border-slate-200/80 bg-white py-12 text-center">
        <p className="text-sm text-slate-600">{emptyText}</p>
        {emptyAction}
      </div>
    );
  }
  return (
    <>
      <TaskList {...list} />
      {moreCount > 0 && (
        <div className="flex flex-col items-center gap-1 pt-1">
          <Button variant="outline" loading={loadingMore} onClick={onMore}>
            {`Xem thêm (${moreCount})`}
          </Button>
        </div>
      )}
    </>
  );
}
