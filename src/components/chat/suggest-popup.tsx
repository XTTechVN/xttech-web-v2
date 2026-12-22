import { AtSign } from 'lucide-react';
import { Avatar } from '@/components';
import { ApexMark } from '@/components/assistant/apex-mark';
import { cn } from '@/utils/cn';
import type { Suggest, SuggestItem } from './use-suggest';

interface Props {
  suggest: Suggest;
  active: number;
  onPick: (item: SuggestItem) => void;
  onHover: (index: number) => void;
  /** id của ô nhập để gắn aria-controls */
  listId: string;
}

/** Danh sách gợi ý hiện lên từ phía trên ô nhập (cạnh đáy khung), chọn bằng ↑ ↓ Enter hoặc bấm */
export function SuggestPopup({ suggest, active, onPick, onHover, listId }: Props) {
  const empty = !suggest.loading && suggest.items.length === 0;
  return (
    <div className="absolute inset-x-3 bottom-full z-20 mb-1 animate-rise overflow-hidden rounded-block border border-slate-200 bg-white shadow-lg max-md:inset-x-0 max-md:mb-0 max-md:rounded-none max-md:border-x-0 max-md:border-b-0 max-md:shadow-none">
      <p className="border-b border-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">{suggest.title}</p>
      <ul id={listId} role="listbox" aria-label={suggest.title} className="max-h-60 overflow-y-auto overscroll-contain py-1 max-md:max-h-[12.25rem]">
        {suggest.loading && (
          <li role="status" className="px-3 py-2.5 text-sm text-slate-500">
            Đang tìm…
          </li>
        )}
        {empty && (
          <li role="status" className="px-3 py-2.5 text-sm text-slate-500">
            {suggest.kind === 'project' ? 'Không có dự án khớp' : suggest.kind === 'item' ? 'Không có bản ghi khớp' : 'Không có thành viên khớp'}
          </li>
        )}
        {suggest.items.map((item, index) => (
          <li key={item.id} id={`${listId}-${index}`} role="option" aria-selected={index === active}>
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => onHover(index)}
              onClick={() => onPick(item)}
              className={cn('flex min-h-11 w-full items-center gap-2 px-3 text-left', index === active ? 'bg-primary/10' : 'active:bg-slate-50')}
            >
              {item.avatar && <Avatar src={item.avatar.src} name={item.avatar.name} size="sm" />}
              {item.everyone && (
                <span aria-hidden className="flex size-8 flex-none items-center justify-center rounded-full bg-primary/10 text-primary">
                  <AtSign size={18} />
                </span>
              )}
              {item.apex && (
                <span className="flex size-8 flex-none items-center justify-center">
                  <ApexMark size="sm" />
                </span>
              )}
              <span className={cn('min-w-0 flex-1 truncate text-sm', item.apex ? 'apex-text font-heading font-semibold' : 'text-slate-900')}>{item.label}</span>
              {item.hint && <span className="min-w-0 max-w-[45%] flex-none truncate text-xs tabular-nums text-slate-500">{item.hint}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
