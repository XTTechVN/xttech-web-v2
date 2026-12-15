import { Lock } from 'lucide-react';
import { Avatar } from '@/components';
import { AvatarPreview } from './avatar-preview';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView } from '@/types';
import { avatarOf, titleOf } from '@/utils/chat-conversation';
import { InfoActions } from './info-actions';
import { SharedMedia } from './shared-media';

interface Props {
  conversation: ChatConversationView;
  online: boolean;
  pinned: boolean;
  onTogglePin: () => void;
  onCall?: (video: boolean) => void;
}

// Cột thông tin của cuộc 1-1 (bên phải trên desktop): ảnh, tên, trạng thái, nhắc mã hóa
export function DirectInfoPanel({ conversation, online, pinned, onTogglePin, onCall }: Props) {
  const name = titleOf(conversation);
  const avatar = avatarOf(conversation);
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-6 text-center">
      <AvatarPreview src={avatar ? getFileUrl(avatar) : undefined} name={name}>
        <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={name} size="xl" className="size-20 text-2xl" status={online ? 'online' : undefined} />
      </AvatarPreview>
      <h3 className="mt-2 max-w-full text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">{name}</h3>
      {online && <p className="text-xs text-emerald-700">Đang hoạt động</p>}
      <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
        <Lock size={12} aria-hidden /> Được mã hóa đầu cuối
      </p>
      <p className="mt-2 text-xs text-slate-500">Chỉ hai bạn đọc được tin nhắn. Quản trị viên cũng không đọc được.</p>
      <div className="mt-3 flex w-full flex-col gap-4 text-left">
        <InfoActions pinned={pinned} onTogglePin={onTogglePin} onCall={onCall} />
        <SharedMedia conversation={conversation} />
      </div>
    </div>
  );
}
