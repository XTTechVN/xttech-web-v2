import { Pencil, Phone, Pin, PinOff, UserPlus, Video } from 'lucide-react';

interface Props {
  pinned: boolean;
  onTogglePin: () => void;
  /** Có thì hiện ô Gọi thoại / Gọi video (cuộc 1-1, có quyền gọi) */
  onCall?: (video: boolean) => void;
  /** Có thì hiện ô Thêm thành viên (nhóm, có quyền thêm) */
  onAdd?: () => void;
  /** Có thì hiện ô Đổi tên (người tạo nhóm) */
  onRename?: () => void;
}

const TILE = 'flex min-h-16 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-block bg-slate-100 px-1.5 py-2 text-center text-xs font-medium leading-tight text-slate-700 transition active:bg-slate-200 md:hover:bg-slate-200';
const ICON = 'text-primary';

// Một hàng ô thao tác nhanh dưới phần đầu của cột thông tin; ô nào không đủ quyền thì không hiện
export function InfoActions({ pinned, onTogglePin, onCall, onAdd, onRename }: Props) {
  return (
    <div className="flex w-full gap-2" role="group" aria-label="Thao tác nhanh">
      {onCall && (
        <>
          <button type="button" onClick={() => onCall(false)} className={TILE}>
            <Phone size={20} aria-hidden className={ICON} /> Gọi thoại
          </button>
          <button type="button" onClick={() => onCall(true)} className={TILE}>
            <Video size={20} aria-hidden className={ICON} /> Gọi video
          </button>
        </>
      )}
      {onAdd && (
        <button type="button" onClick={onAdd} className={TILE}>
          <UserPlus size={20} aria-hidden className={ICON} /> Thêm người
        </button>
      )}
      {onRename && (
        <button type="button" onClick={onRename} className={TILE}>
          <Pencil size={20} aria-hidden className={ICON} /> Đổi tên
        </button>
      )}
      <button type="button" onClick={onTogglePin} aria-pressed={pinned} className={TILE}>
        {pinned ? <PinOff size={20} aria-hidden className={ICON} /> : <Pin size={20} aria-hidden className={ICON} />}
        {pinned ? 'Bỏ ghim' : 'Ghim'}
      </button>
    </div>
  );
}
