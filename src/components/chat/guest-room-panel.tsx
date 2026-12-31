'use client';

import { Eraser, KeyRound, LogOut, UserMinus, UserX } from 'lucide-react';
import { Avatar } from '@/components';
import { Tag } from '@/components-remake';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView, ChatGuest } from '@/types';
import { InfoActions } from './info-actions';
import { DangerRow, DangerSection, PanelSection, SecuritySection } from './info-parts';
import { PeopleRow } from './people-row';
import { SharedMedia } from './shared-media';
import { INFO_BODY, INFO_META, INFO_TITLE } from './info-type';

interface Props {
  /** Xóa lịch sử phía mình; không truyền thì ẩn */
  onClear?: () => void;
  conversation: ChatConversationView;
  meId: string;
  me: { fullName?: string | null; avatar?: string | null } | undefined;
  /** Chỉ truyền khi người dùng có quyền mời khách */
  onInvite?: () => void;
  onRelink?: (guest: ChatGuest) => void;
  onRevoke?: (guest: ChatGuest) => void;
  /** Thêm nhân viên vào phòng; chỉ truyền khi có quyền */
  onAdd?: () => void;
  /** Bớt nhân viên; chỉ người tạo phòng có quyền */
  onRemove?: (member: { id: string; name: string }) => void;
  onLeave: () => void;
  /** Có thì hiện ô Tìm tin */
  onSearch?: () => void;
  pinned: boolean;
  onTogglePin: () => void;
}

const STATUS = {
  invited: { label: 'Chờ vào', tone: 'amber' },
  active: { label: 'Đã vào', tone: 'green' },
  revoked: { label: 'Đã thu hồi', tone: 'slate' },
} as const;

const iconButton =
  'flex size-11 flex-none cursor-pointer items-center justify-center rounded-full text-slate-500 transition active:bg-slate-100 md:size-9 md:hover:bg-slate-100';

// Cột thông tin phòng khách: nhân viên trong phòng và danh sách khách (số điện thoại đã che)
export function GuestRoomPanel({
  conversation,
  meId,
  me,
  onInvite,
  onRelink,
  onRevoke,
  onAdd,
  onRemove,
  onLeave,
  onSearch,
  pinned,
  onTogglePin,
  onClear,
}: Props) {
  const staff = [
    { id: meId, name: me?.fullName || 'Bạn', avatar: me?.avatar ?? null, mine: true },
    ...conversation.members.map((m) => ({ id: m.id, name: m.fullName || 'Người dùng', avatar: m.avatar, mine: false })),
  ];
  const lastStaff = staff.length <= 1; // phòng khách cần còn ít nhất một nhân viên
  return (
    <div className="flex flex-col">
      <div className="flex flex-col items-center gap-1 px-4 py-4 text-center">
        <Avatar name={conversation.name || 'Phòng khách'} size="xl" className="size-14 text-lg" />
        <h3 className={`max-w-full pt-1 text-slate-900 [overflow-wrap:anywhere] ${INFO_TITLE}`}>{conversation.name || 'Phòng khách'}</h3>
      </div>
      <div className="px-1 pb-4">
        <InfoActions conversation={conversation} pinned={pinned} onTogglePin={onTogglePin} onSearch={onSearch} onAdd={onAdd} onInvite={onInvite} />
      </div>
      <PanelSection title="Khách">
        {conversation.guests.length === 0 ? (
          <p className={`text-slate-500 ${INFO_META}`}>Chưa mời khách nào.</p>
        ) : (
          <PeopleRow key={conversation.id} label={`${conversation.guests.length} khách`} title="Khách">
            {(matches) => (
              <ul className="flex flex-col">
                {conversation.guests
                  .filter((guest) => matches(guest.displayName))
                  .map((guest) => (
                    <li key={guest.id} className="flex min-h-14 items-center gap-2 py-1.5">
                      <Avatar name={guest.displayName} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-slate-900 ${INFO_BODY}`}>{guest.displayName}</span>
                        <span className={`flex items-center gap-1.5 text-slate-500 ${INFO_META}`}>
                          <span className="tabular-nums">{guest.phoneMasked}</span>
                          <Tag tone={STATUS[guest.status].tone}>{STATUS[guest.status].label}</Tag>
                        </span>
                      </span>
                      {onRelink && (
                        <button
                          type="button"
                          aria-label={`Cấp lại link cho ${guest.displayName}`}
                          title="Cấp lại link"
                          onClick={() => onRelink(guest)}
                          className={iconButton}
                        >
                          <KeyRound size={16} strokeWidth={1.5} />
                        </button>
                      )}
                      {onRevoke && (
                        <button
                          type="button"
                          aria-label={`Thu hồi ${guest.displayName}`}
                          title="Thu hồi"
                          onClick={() => onRevoke(guest)}
                          className={`${iconButton} md:hover:text-red-600`}
                        >
                          <UserX size={16} strokeWidth={1.5} />
                        </button>
                      )}
                    </li>
                  ))}
              </ul>
            )}
          </PeopleRow>
        )}
      </PanelSection>
      <PanelSection title="Nhân viên">
        <PeopleRow key={conversation.id} label={`${staff.length} nhân viên`} title="Nhân viên">
          {(matches) => (
            <ul className="flex flex-col">
              {staff
                .filter((person) => matches(person.name))
                .map((person) => (
                  <li key={person.id} className="flex min-h-12 items-center gap-3 py-1.5">
                    <Avatar src={person.avatar ? getFileUrl(person.avatar) : undefined} name={person.name} size="sm" />
                    <span className={`min-w-0 flex-1 truncate text-slate-900 ${INFO_BODY}`}>
                      {person.name}
                      {person.mine && <span className="ml-1 font-normal text-slate-500">(Bạn)</span>}
                      {person.id === conversation.createdBy && <span className="ml-1 font-normal text-slate-500">· Người tạo</span>}
                    </span>
                    {onRemove && !person.mine && (
                      <button
                        type="button"
                        aria-label={`Xóa ${person.name} khỏi phòng`}
                        onClick={() => onRemove({ id: person.id, name: person.name })}
                        className={`${iconButton} md:hover:text-red-600`}
                      >
                        <UserMinus size={16} strokeWidth={1.5} />
                      </button>
                    )}
                  </li>
                ))}
            </ul>
          )}
        </PeopleRow>
      </PanelSection>
      <SharedMedia key={conversation.id} conversation={conversation} />
      <SecuritySection />
      <DangerSection>
        {onClear && <DangerRow icon={Eraser} label="Xóa lịch sử trò chuyện" onClick={onClear} />}
        <DangerRow
          icon={LogOut}
          label="Rời phòng"
          disabled={lastStaff}
          hint={lastStaff ? 'Bạn là nhân viên duy nhất trong phòng, nên chưa rời được.' : undefined}
          onClick={onLeave}
        />
      </DangerSection>
    </div>
  );
}
