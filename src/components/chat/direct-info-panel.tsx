import { Lock } from 'lucide-react';
import { Avatar } from '@/components';
import { AvatarPreview } from './avatar-preview';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView } from '@/types';
import { avatarOf, titleOf } from '@/utils/chat-conversation';
import { InfoActions } from './info-actions';
import { InfoCard, InfoRow, InfoSection } from './info-parts';
import { MuteSelect } from './mute-select';
import { SharedMedia } from './shared-media';

interface Props {
  conversation: ChatConversationView;
  online: boolean;
  pinned: boolean;
  onTogglePin: () => void;
  onCall?: (video: boolean) => void;
  /** Có thì hiện nút Tìm tin */
  onSearch?: () => void;
}

// Trang chi tiết cuộc 1-1 kiểu Messenger: ảnh lớn, tên, nút tròn, rồi các nhóm "Thông tin", "Hành động", "Quyền riêng tư"
export function DirectInfoPanel({ conversation, online, pinned, onTogglePin, onCall, onSearch }: Props) {
  const name = titleOf(conversation);
  const avatar = avatarOf(conversation);
  return (
    <div className="flex flex-col items-center gap-4 px-4 pb-6 pt-4 text-center">
      <div className="flex w-full flex-col items-center gap-1">
        <AvatarPreview src={avatar ? getFileUrl(avatar) : undefined} name={name}>
          <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={name} size="xl" className="size-[72px] text-2xl" status={online ? 'online' : undefined} />
        </AvatarPreview>
        <h3 className="mt-1 max-w-full font-heading text-lg font-semibold text-slate-900 [overflow-wrap:anywhere]">{name}</h3>
        {online && <p className="text-xs text-emerald-700">Đang hoạt động</p>}
      </div>
      <InfoActions pinned={pinned} onTogglePin={onTogglePin} onCall={onCall} onSearch={onSearch} />
      <div className="flex w-full flex-col gap-4 text-left">
        <SharedMedia conversation={conversation} heading="Ảnh, tệp và liên kết" />
      </div>
      <InfoSection title="Hành động">
        <MuteSelect conversation={conversation} />
      </InfoSection>
      <InfoSection title="Quyền riêng tư">
        <InfoCard>
          <InfoRow icon={<Lock size={18} />} label="Được mã hóa đầu cuối" hint="Chỉ hai bạn đọc được tin nhắn. Quản trị viên cũng không đọc được." />
        </InfoCard>
      </InfoSection>
    </div>
  );
}
