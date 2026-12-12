'use client';

import { useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { BellOff } from 'lucide-react';
import { getNotifications } from '@/actions/notification';
import { Button, TabState } from '@/components-remake';
import type { AppNotification } from '@/types';
import { dayKey, dayLabel } from '@/utils/chat-format';
import { cn } from '@/utils/cn';
import { NOTIFICATION_KEYS } from '@/utils/notification';
import { NotificationItem } from './notification-item';

const PAGE = 20;

interface Props {
  userId: string;
  onOpen: (notification: AppNotification) => void;
}

interface DayGroup {
  key: number;
  label: string;
  rows: AppNotification[];
}

// Danh sách đã sắp mới nhất trước nên cùng ngày luôn nằm liền nhau
const groupByDay = (rows: AppNotification[]) =>
  rows.reduce<DayGroup[]>((groups, row) => {
    const key = dayKey(row.createdAt);
    const last = groups.at(-1);
    if (last?.key === key) last.rows.push(row);
    else groups.push({ key, label: dayLabel(row.createdAt), rows: [row] });
    return groups;
  }, []);

// Nội dung danh sách, dùng chung cho hộp thả xuống (desktop) và drawer (điện thoại); chỉ mount khi đang mở
export function NotificationList({ userId, onOpen }: Props) {
  const list = useInfiniteQuery({
    queryKey: NOTIFICATION_KEYS.list(userId),
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam }) => getNotifications({ limit: PAGE, beforeId: pageParam }),
    getNextPageParam: (last) => (last.meta.hasMore ? last.data.at(-1)?.id : undefined),
    // Đóng là bỏ cache: lần mở sau tải lại từ trang đầu
    gcTime: 0,
  });
  const rows = useMemo(() => list.data?.pages.flatMap((p) => p.data) ?? [], [list.data]);
  const groups = useMemo(() => groupByDay(rows), [rows]);

  return (
    // Đang tải / lỗi cần lề rộng; danh sách chỉ chừa lề nhỏ cho nền khi rê chuột
    <div className={cn(list.isLoading || (list.isError && !list.data) ? 'p-3' : 'px-1.5 pb-1.5')}>
      <TabState loading={list.isLoading} error={list.isError && !list.data} onRetry={() => void list.refetch()} empty={false} emptyText="">
        {rows.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <BellOff size={22} />
            </span>
            <p className="text-sm text-slate-500">Chưa có thông báo nào.</p>
          </div>
        )}
        {groups.map((group) => (
          <section key={group.key}>
            <h3 className="sticky top-0 z-10 bg-white px-2.5 pb-1 pt-3 text-xs font-semibold text-slate-400">{group.label}</h3>
            <ul>
              {group.rows.map((n) => (
                <li key={n.id}>
                  <NotificationItem notification={n} onOpen={onOpen} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {list.hasNextPage && (
          <div className="flex justify-center pt-1">
            <Button variant="ghost" loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
              Xem thêm
            </Button>
          </div>
        )}
      </TabState>
    </div>
  );
}
