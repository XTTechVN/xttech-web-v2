import type { ChatConversationView } from '@/types';
import { MuteSelect } from './mute-select';
import { TILE, TILE_CIRCLE, TILE_ICON } from './info-tile';
import { Link2, Phone, Pin, PinOff, Search, UserPlus, Video } from 'lucide-react';

interface Props {
  /** Cuộc trò chuyện đang xem: ô Tắt thông báo đứng đầu hàng */
  conversation: ChatConversationView;
  pinned?: boolean;
  /** Có thì hiện ô Ghim / Bỏ ghim */
  onTogglePin?: () => void;
  /** Có thì hiện ô Tìm tin (mở thanh tìm trong cuộc trò chuyện) */
  onSearch?: () => void;
  /** Có thì hiện ô Gọi thoại / Gọi video (cuộc 1-1, có quyền gọi) */
  onCall?: (video: boolean) => void;
  /** Có thì hiện ô Thêm thành viên (nhóm, có quyền thêm) */
  onAdd?: () => void;
  /** Có thì hiện ô Mời khách (phòng khách, có quyền mời) */
  onInvite?: () => void;
}

// Hàng ô thao tác nhanh dưới phần đầu của cột thông tin (kiểu Zalo); ô nào không đủ quyền thì không hiện
export function InfoActions({ conversation, pinned, onTogglePin, onSearch, onCall, onAdd, onInvite }: Props) {
  return (
    <div className="flex w-full items-start justify-center" role="group" aria-label="Thao tác nhanh">
      <MuteSelect key={conversation.id} conversation={conversation} tile />
      {onTogglePin && (
        <button type="button" onClick={onTogglePin} aria-pressed={pinned} className={TILE}>
          <span className={TILE_CIRCLE}>{pinned ? <PinOff {...TILE_ICON} /> : <Pin {...TILE_ICON} />}</span>
          {pinned ? 'Bỏ ghim' : 'Ghim'}
        </button>
      )}
      {onAdd && (
        <button type="button" onClick={onAdd} className={TILE}>
          <span className={TILE_CIRCLE}>
            <UserPlus {...TILE_ICON} />
          </span>
          Thêm người
        </button>
      )}
      {onInvite && (
        <button type="button" onClick={onInvite} className={TILE}>
          <span className={TILE_CIRCLE}>
            <Link2 {...TILE_ICON} />
          </span>
          Mời khách
        </button>
      )}
      {onSearch && (
        <button type="button" onClick={onSearch} className={TILE}>
          <span className={TILE_CIRCLE}>
            <Search {...TILE_ICON} />
          </span>
          Tìm tin
        </button>
      )}
      {onCall && (
        <>
          <button type="button" onClick={() => onCall(false)} className={TILE}>
            <span className={TILE_CIRCLE}>
              <Phone {...TILE_ICON} />
            </span>
            Gọi thoại
          </button>
          <button type="button" onClick={() => onCall(true)} className={TILE}>
            <span className={TILE_CIRCLE}>
              <Video {...TILE_ICON} />
            </span>
            Gọi video
          </button>
        </>
      )}
    </div>
  );
}
