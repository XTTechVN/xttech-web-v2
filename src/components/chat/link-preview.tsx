import { X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { hostOf, hrefOf } from '@/utils/chat-link';
import type { ChatLinkPreview } from '@/types';

/** Thẻ xem trước link dưới bong bóng tin, bấm mở tab mới. Ảnh nằm sẵn trong tin nên người xem không gọi ra trang ngoài */
export function LinkPreviewCard({ preview, className }: { preview: ChatLinkPreview; className?: string }) {
  const wide = !!preview.image && !!preview.wide;
  return (
    <a
      href={hrefOf(preview.url)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'flex w-full overflow-hidden rounded-b-control border border-t-0 border-slate-200 bg-white text-left text-slate-900 active:bg-slate-50 md:hover:bg-slate-50',
        wide ? 'flex-col' : 'items-center',
        className,
      )}
    >
      {preview.image && (
        <img src={preview.image} alt="" className={wide ? 'aspect-[1.91/1] w-full object-cover' : 'ml-2 size-16 flex-none rounded-control object-cover'} />
      )}
      <span className="block min-w-0 px-3 py-2">
        <span className="line-clamp-2 text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{preview.title}</span>
        {preview.description && <span className="mt-0.5 line-clamp-2 text-xs text-slate-600 [overflow-wrap:anywhere]">{preview.description}</span>}
        {/* Tên miền lấy từ link thật, không lấy từ nội dung thẻ */}
        <span className="mt-1 block truncate text-xs text-slate-500">{hostOf(preview.url)}</span>
      </span>
    </a>
  );
}

/** Dải xem trước phía trên ô nhập; X để gửi không kèm thẻ */
export function LinkPreviewBar({ url, preview, onRemove }: { url: string; preview: ChatLinkPreview | null; onRemove: () => void }) {
  return (
    <div className="mb-2 flex items-center gap-2 rounded-block bg-slate-100 py-1 pl-2 pr-1">
      {preview?.image && (
        <img src={preview.image} alt="" className="size-10 flex-none rounded-control object-cover" />
      )}
      <div className="min-w-0 flex-1" aria-live="polite">
        <p className="truncate text-sm font-semibold text-slate-900">{preview?.title ?? 'Đang tải xem trước…'}</p>
        <p className="truncate text-xs text-slate-500">{hostOf(url)}</p>
      </div>
      <button type="button" onClick={onRemove} aria-label="Bỏ thẻ xem trước" className="inline-flex size-11 flex-none items-center justify-center rounded-full text-slate-600 md:size-9 md:hover:bg-slate-200">
        <X size={18} />
      </button>
    </div>
  );
}
