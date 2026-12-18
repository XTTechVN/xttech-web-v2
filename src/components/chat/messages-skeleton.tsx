import { Skeleton } from '@/components';
import { cn } from '@/utils/cn';

// Mỗi dòng: người gửi (mine = tôi), độ rộng bong bóng, số dòng chữ
const ROWS: { mine: boolean; w: string; lines: number }[] = [
  { mine: false, w: 'w-56', lines: 2 },
  { mine: false, w: 'w-40', lines: 1 },
  { mine: true, w: 'w-48', lines: 1 },
  { mine: false, w: 'w-64', lines: 3 },
  { mine: true, w: 'w-60', lines: 2 },
  { mine: true, w: 'w-32', lines: 1 },
];

// Khung chờ giống tin nhắn thật: avatar + bong bóng hai phía
export function MessagesSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" role="status" aria-label="Đang tải tin nhắn">
      {ROWS.map((r, i) => (
        <div key={i} className={cn('flex items-end gap-2', r.mine && 'justify-end')}>
          {!r.mine && <Skeleton className="size-8 flex-none rounded-full" />}
          <Skeleton className={cn('max-w-[75%] rounded-2xl', r.w, r.lines === 1 ? 'h-9' : r.lines === 2 ? 'h-14' : 'h-20')} />
        </div>
      ))}
    </div>
  );
}
