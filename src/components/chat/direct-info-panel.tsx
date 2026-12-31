import { Eraser } from 'lucide-react';
import { Avatar } from '@/components';
import { AvatarPreview } from './avatar-preview';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView } from '@/types';
import { avatarOf, titleOf } from '@/utils/chat-conversation';
import { InfoActions } from './info-actions';
import { DangerRow, DangerSection, SecuritySection } from './info-parts';
import { SharedMedia } from './shared-media';
import { INFO_META, INFO_TITLE } from './info-type';

interface Props {
  /** Xóa lịch sử phía mình; không truyền thì ẩn */
  onClear?: () => void;
  conversation: ChatConversationView;
  online: boolean;
  pinned: boolean;
  onTogglePin: () => void;
  onCall?: (video: boolean) => void;
  /** Có thì hiện nút Tìm tin */
  onSearch?: () => void;
}

// Cột chi tiết cuộc 1-1, cùng kiểu với nhóm: ảnh, tên, hàng ô thao tác, rồi các mục gấp được
export function DirectInfoPanel({ conversation, online, pinned, onTogglePin, onCall, onSearch, onClear }: Props) {
  const name = titleOf(conversation);
  const avatar = avatarOf(conversation);
  return (
    <div className="flex flex-col">
      <div className="flex flex-col items-center gap-1 px-4 py-4 text-center">
        <AvatarPreview src={avatar ? getFileUrl(avatar) : undefined} name={name}>
          <Avatar
            src={avatar ? getFileUrl(avatar) : undefined}
            name={name}
            size="xl"
            className="size-14 text-lg"
            status={online ? 'online' : undefined}
          />
        </AvatarPreview>
        <h3 className={`max-w-full pt-1 text-slate-900 [overflow-wrap:anywhere] ${INFO_TITLE}`}>{name}</h3>
        {online && <p className={`text-emerald-700 ${INFO_META}`}>Đang hoạt động</p>}
      </div>
      <div className="px-1 pb-4">
        <InfoActions conversation={conversation} pinned={pinned} onTogglePin={onTogglePin} onCall={onCall} onSearch={onSearch} />
      </div>
      <SharedMedia key={conversation.id} conversation={conversation} />
      <SecuritySection />
      {onClear && (
        <DangerSection>
          <DangerRow icon={Eraser} label="Xóa lịch sử trò chuyện" onClick={onClear} />
        </DangerSection>
      )}
    </div>
  );
}
