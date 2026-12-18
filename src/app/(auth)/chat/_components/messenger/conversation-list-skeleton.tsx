import { Skeleton } from '@/components';

// [độ rộng tên, độ rộng dòng xem trước]
const ROWS = [
  ['w-32', 'w-44'],
  ['w-24', 'w-36'],
  ['w-36', 'w-48'],
  ['w-28', 'w-40'],
  ['w-20', 'w-32'],
  ['w-32', 'w-44'],
  ['w-24', 'w-28'],
];

// Khung chờ giống dòng cuộc trò chuyện: avatar tròn + tên + xem trước + giờ
export function ConversationListSkeleton() {
  return (
    <ul className="flex flex-col gap-0.5" aria-busy="true" role="status" aria-label="Đang tải cuộc trò chuyện">
      {ROWS.map(([name, preview], i) => (
        <li key={i} className="flex items-center gap-3 px-2 py-2">
          <Skeleton className="size-12 flex-none rounded-full" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className={`h-3.5 max-w-[60%] ${name} rounded-control`} />
              <Skeleton className="h-3 w-8 flex-none rounded-control" />
            </div>
            <Skeleton className={`mt-2 h-3 max-w-[85%] ${preview} rounded-control`} />
          </div>
        </li>
      ))}
    </ul>
  );
}
