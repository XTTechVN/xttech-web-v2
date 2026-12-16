'use client';

import { useEffect, useRef } from 'react';
import { Loader2, Play } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { MediaAsset } from '@/types';

const formatDuration = (ms: number): string => {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
};

interface Props {
  items: MediaAsset[];
  /** assetId -> số thứ tự đã chọn (bắt đầu từ 1) */
  selected: ReadonlyMap<string, number>;
  /** assetId đang được đọc từ máy */
  loadingIds: Readonly<Record<string, true>>;
  hasMore: boolean;
  loading: boolean;
  /** Chừa chỗ cuối danh sách cho nút Gửi nổi phía trên */
  padBottom: boolean;
  onToggle: (asset: MediaAsset) => void;
  onLoadMore: () => void;
}

/** Lưới ảnh/video 4 cột, cuộn vô hạn: ô cuối vào tầm nhìn thì tải trang kế */
export function MediaGrid({ items, selected, loadingIds, hasMore, loading, padBottom, onToggle, onLoadMore }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef(onLoadMore);

  useEffect(() => {
    loadMoreRef.current = onLoadMore;
  });

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;
    const observer = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && loadMoreRef.current(), { root: scrollRef.current, rootMargin: '600px' });
    observer.observe(sentinel);
    return () => observer.disconnect();
    // items.length: sau mỗi trang mới dựng lại để ô cuối được kiểm tra lại (màn hình còn trống thì tải tiếp)
  }, [hasMore, items.length]);

  if (!loading && items.length === 0) {
    return <p className="flex flex-1 items-center justify-center px-6 text-center text-sm text-slate-500">Không có ảnh hoặc video nào trong mục này.</p>;
  }

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <ul className="grid grid-cols-4 gap-0.5">
        {items.map((asset) => {
          const order = selected.get(asset.id) ?? 0;
          const reading = loadingIds[asset.id] === true;
          return (
            <li key={asset.id} className="relative aspect-square bg-slate-200">
              <button
                type="button"
                onClick={() => onToggle(asset)}
                aria-pressed={order > 0}
                aria-label={`${asset.kind === 'video' ? 'Video' : 'Ảnh'}${order > 0 ? `, đã chọn thứ ${order}` : ''}`}
                className="absolute inset-0 block size-full"
              >
                {asset.thumb && <img src={asset.thumb} alt="" draggable={false} className={cn('size-full object-cover transition', (order > 0 || reading) && 'scale-90')} />}
                {asset.kind === 'video' && (
                  <span className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded bg-black/60 px-1 py-0.5 text-[11px] font-medium leading-none text-white">
                    <Play size={10} className="fill-white" />
                    {formatDuration(asset.durationMs)}
                  </span>
                )}
                <span
                  className={cn(
                    'absolute right-1 top-1 flex size-6 items-center justify-center rounded-full border-2 text-xs font-semibold tabular-nums',
                    order > 0 || reading ? 'border-primary bg-primary text-white' : 'border-white/90 bg-black/20 text-transparent',
                  )}
                >
                  {reading ? <Loader2 size={12} className="animate-spin" /> : order > 0 ? order : ''}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div ref={sentinelRef} className={cn('flex items-center justify-center text-slate-400', padBottom ? 'h-20' : 'h-12')}>
        {loading && <Loader2 size={20} className="animate-spin" />}
      </div>
    </div>
  );
}
