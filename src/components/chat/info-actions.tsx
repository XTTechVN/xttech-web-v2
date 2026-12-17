import { Pencil, Phone, Pin, PinOff, Search, UserPlus, Video } from 'lucide-react';

interface Props {
  pinned?: boolean;
  /** Có thì hiện ô Ghim / Bỏ ghim */
  onTogglePin?: () => void;
  /** Có thì hiện ô Tìm tin (mở thanh tìm trong cuộc trò chuyện) */
  onSearch?: () => void;
  /** Có thì hiện ô Gọi thoại / Gọi video (cuộc 1-1, có quyền gọi) */
  onCall?: (video: boolean) => void;
  /** Có thì hiện ô Thêm thành viên (nhóm, có quyền thêm) */
  onAdd?: () => void;
  /** Có thì hiện ô Đổi tên (người tạo nhóm) */
  onRename?: () => void;
}

// Nút tròn có nhãn nhỏ bên dưới (kiểu Messenger)
const TILE = 'group flex w-16 flex-none cursor-pointer flex-col items-center gap-1 text-center text-[11px] leading-tight text-slate-700';
const CIRCLE = 'flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-800 transition group-active:bg-slate-200 md:group-hover:bg-slate-200';
const ICON = 'text-slate-800';

// Một hàng ô thao tác nhanh dưới phần đầu của cột thông tin; ô nào không đủ quyền thì không hiện
export function InfoActions({ pinned, onTogglePin, onSearch, onCall, onAdd, onRename }: Props) {
  return (
    <div className="flex w-full flex-wrap justify-center gap-x-1 gap-y-2" role="group" aria-label="Thao tác nhanh">
      {onCall && (
        <>
          <button type="button" onClick={() => onCall(false)} className={TILE}>
            <span className={CIRCLE}>
              <Phone size={18} aria-hidden className={ICON} />
            </span>
            Gọi thoại
          </button>
          <button type="button" onClick={() => onCall(true)} className={TILE}>
            <span className={CIRCLE}>
              <Video size={18} aria-hidden className={ICON} />
            </span>
            Gọi video
          </button>
        </>
      )}
      {onSearch && (
        <button type="button" onClick={onSearch} className={TILE}>
            <span className={CIRCLE}>
              <Search size={18} aria-hidden className={ICON} />
            </span>
            Tìm tin
        </button>
      )}
      {onAdd && (
        <button type="button" onClick={onAdd} className={TILE}>
            <span className={CIRCLE}>
              <UserPlus size={18} aria-hidden className={ICON} />
            </span>
            Thêm người
        </button>
      )}
      {onRename && (
        <button type="button" onClick={onRename} className={TILE}>
            <span className={CIRCLE}>
              <Pencil size={18} aria-hidden className={ICON} />
            </span>
            Đổi tên
        </button>
      )}
      {onTogglePin && (
        <button type="button" onClick={onTogglePin} aria-pressed={pinned} className={TILE}>
          <span className={CIRCLE}>{pinned ? <PinOff size={18} aria-hidden className={ICON} /> : <Pin size={18} aria-hidden className={ICON} />}</span>
          {pinned ? 'Bỏ ghim' : 'Ghim'}
        </button>
      )}
    </div>
  );
}
