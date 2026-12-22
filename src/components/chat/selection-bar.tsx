import { Copy, Forward, Undo2, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { IconAction } from '@/components-remake';

interface Props {
  count: number;
  /** Không truyền thì không hiện nút đó (không bao giờ có quyền, ví dụ phòng khách) */
  onCopy: () => void;
  onForward?: () => void;
  onRecall?: () => void;
  canCopy: boolean;
  canForwardAny: boolean;
  /** Chỉ thu hồi được khi mọi tin đã chọn đều của mình */
  allMine: boolean;
  onClose: () => void;
}

const ACTION_CLS =
  'inline-flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-control px-2 text-xs font-medium disabled:text-slate-400 md:min-h-10 md:flex-none md:flex-row md:gap-1.5 md:px-3 md:text-sm';

/** Thanh thao tác khi đang chọn nhiều tin, nằm ở chỗ ô soạn tin */
export function SelectionBar({ count, onCopy, onForward, onRecall, canCopy, canForwardAny, allMine, onClose }: Props) {
  const tone = 'text-primary enabled:active:bg-primary/10 md:enabled:hover:bg-primary/10';
  return (
    <div role="toolbar" aria-label="Thao tác với tin đã chọn" className="flex flex-none flex-col border-t border-slate-200 bg-white px-2 py-1.5 md:flex-row md:flex-wrap md:items-center md:gap-1 md:px-4">
      <div className="flex items-center gap-1 md:mr-auto">
        <IconAction label="Bỏ chọn" onClick={onClose} className="size-9 text-slate-600">
          <X size={18} />
        </IconAction>
        <p aria-live="polite" className="text-sm font-semibold tabular-nums text-slate-900">
          Đã chọn {count}
        </p>
      </div>
      <div className="flex gap-1">
        <button type="button" onClick={onCopy} disabled={!canCopy} className={cn(ACTION_CLS, tone)}>
          <Copy size={18} aria-hidden /> Sao chép
        </button>
        {onForward && (
          <button type="button" onClick={onForward} disabled={!canForwardAny} className={cn(ACTION_CLS, tone)}>
            <Forward size={18} aria-hidden /> Chuyển tiếp
          </button>
        )}
        {onRecall && (
          <button
            type="button"
            onClick={onRecall}
            disabled={!count || !allMine}
            title={!allMine ? 'Chỉ thu hồi được tin của bạn' : undefined}
            className={cn(ACTION_CLS, 'text-red-600 enabled:active:bg-red-50 md:enabled:hover:bg-red-50')}
          >
            <Undo2 size={18} aria-hidden /> Thu hồi
          </button>
        )}
      </div>
      {onRecall && !allMine && <p className="text-center text-xs text-slate-500 md:w-full md:text-right">Chỉ thu hồi được khi mọi tin đã chọn là của bạn</p>}
    </div>
  );
}
