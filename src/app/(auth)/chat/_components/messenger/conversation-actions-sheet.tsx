'use client';

import { LogOut, Phone, Pin, PinOff, Trash2, Video } from 'lucide-react';
import { Drawer, DrawerBody, DrawerHeader } from '@/components-remake';
import { MuteSelect } from '@/components/chat/mute-select';
import { cn } from '@/utils/cn';
import { titleOf } from '@/utils/chat-conversation';
import type { ChatConversationView } from '@/types';

interface Props {
  /** Cuộc trò chuyện đang được nhấn giữ; null = đóng */
  conversation: ChatConversationView | null;
  pinned: boolean;
  onClose: () => void;
  onTogglePin: () => void;
  /** Chỉ truyền cho cuộc 1-1 gọi được */
  onCall?: (video: boolean) => void;
  /** Xóa phía mình */
  onClear: () => void;
  /** Chỉ truyền khi được rời (nhóm, phòng khách) */
  onLeave?: () => void;
  /** Chỉ truyền cho trưởng nhóm có chat:create */
  onDelete?: () => void;
}

const ROW = 'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-control px-3 text-left text-base transition active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50';

// Bảng chức năng của một cuộc trò chuyện (điện thoại, nhấn giữ trong danh sách); mục nào không đủ quyền thì không hiện
export function ConversationActionsSheet({ conversation, pinned, onClose, onTogglePin, onCall, onClear, onLeave, onDelete }: Props) {
  const run = (action: () => void) => () => {
    onClose();
    action();
  };
  const ownerBlocked = conversation?.kind === 'group' && conversation.myRole === 'owner';
  return (
    <Drawer sheet isOpen={!!conversation} onClose={onClose} label="Chức năng cuộc trò chuyện">
      <DrawerHeader compact title={conversation ? titleOf(conversation) : ''} onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col pb-6 pt-2 [&_svg]:stroke-[1.5]">
          {onCall && (
            <>
              <button type="button" className={cn(ROW, 'text-slate-900')} onClick={run(() => onCall(false))}>
                <Phone size={20} aria-hidden /> Gọi thoại
              </button>
              <button type="button" className={cn(ROW, 'text-slate-900')} onClick={run(() => onCall(true))}>
                <Video size={20} aria-hidden /> Gọi video
              </button>
            </>
          )}
          <button type="button" className={cn(ROW, 'text-slate-900')} onClick={run(onTogglePin)}>
            {pinned ? <PinOff size={20} aria-hidden /> : <Pin size={20} aria-hidden />}
            {pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
          </button>
          {conversation && <MuteSelect key={conversation.id} conversation={conversation} className="flex-none bg-transparent [&>button]:min-h-12 [&>button>span:first-child]:text-slate-900 [&>button>span>span:first-child]:text-base" />}
          <button type="button" className={cn(ROW, 'text-red-600')} onClick={run(onClear)}>
            <Trash2 size={20} aria-hidden /> Xóa cuộc trò chuyện
          </button>
          {onLeave && (
            <button type="button" disabled={ownerBlocked} className={cn(ROW, 'text-slate-900')} onClick={run(onLeave)}>
              <LogOut size={20} aria-hidden />
              <span className="flex flex-col">
                Rời nhóm
                {ownerBlocked && <span className="text-xs text-slate-600">Hãy chuyển quyền trưởng nhóm trước khi rời</span>}
              </span>
            </button>
          )}
          {onDelete && (
            <button type="button" className={cn(ROW, 'text-red-600')} onClick={run(onDelete)}>
              <Trash2 size={20} aria-hidden /> Xóa nhóm
            </button>
          )}
        </div>
      </DrawerBody>
    </Drawer>
  );
}
