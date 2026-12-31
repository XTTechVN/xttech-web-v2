'use client';

import { Avatar } from '@/components';
import { Drawer, DrawerBody, DrawerHeader } from '@/components-remake';
import { PanelSection, SecuritySection } from '@/components/chat/info-parts';
import { MediaLoader } from '@/components/chat/media-items';
import { PeopleRow } from '@/components/chat/people-row';
import { hasFile, SharedMediaView, useAttachmentPages } from '@/components/chat/shared-media-view';
import { getFileUrl } from '@/utils/string';
import type { GuestRoom } from '../_hooks/use-guest-room';
import { INFO_BODY, INFO_META } from '@/components/chat/info-type';

const TITLE = 'Thông tin phòng';

// Chỉ dựng khi ngăn kéo mở nên khách không mở thì không tải gì thêm
function GuestInfo({ room }: { room: GuestRoom }) {
  const info = room.info!;
  const meId = `g:${info.guestId}`;
  const attachments = useAttachmentPages(['chat', 'guest-attachments', info.conversationId, info.guestId], async (before) => {
    const page = await room.loadAttachmentPage(before);
    return { ...page, items: page.items.filter(hasFile) };
  });
  const senders = room.people.map((p) => ({ value: p.id, label: p.id === meId ? 'Bạn' : p.name }));

  return (
    <MediaLoader value={room.loadAttachment}>
      <div className="flex flex-col">
        <PanelSection title="Thành viên">
          <PeopleRow label={`${room.people.length} thành viên`} title="Thành viên">
            {(matches) => (
              <ul className="flex flex-col">
                {room.people
                  .filter((p) => matches(p.name))
                  .map((p) => (
                    <li key={p.id} className="flex min-h-12 items-center gap-3 py-1.5">
                      <Avatar src={p.avatar ? getFileUrl(p.avatar) : undefined} name={p.name} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-slate-900 ${INFO_BODY}`}>{p.name}</span>
                        <span className={`block text-slate-500 ${INFO_META}`}>{p.id === meId ? 'Bạn' : p.isGuest ? 'Khách' : 'Nhân viên'}</span>
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </PeopleRow>
        </PanelSection>
        <SharedMediaView messages={room.messages} attachments={attachments} senders={senders} partial={room.hasMore} />
        <SecuritySection />
      </div>
    </MediaLoader>
  );
}

export function GuestInfoDrawer({ room, isOpen, onClose }: { room: GuestRoom; isOpen: boolean; onClose: () => void }) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={TITLE}>
      <div data-info-host className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <DrawerHeader compact title={TITLE} onClose={onClose} />
        <DrawerBody>
          <GuestInfo room={room} />
        </DrawerBody>
      </div>
    </Drawer>
  );
}
