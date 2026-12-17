'use client';

import { KeyRound, LogOut, UserMinus, UserPlus, UserX } from 'lucide-react';
import { Avatar } from '@/components';
import { Tag } from '@/components-remake';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView, ChatGuest } from '@/types';
import { memberCountOf } from '@/utils/chat-conversation';
import { InfoActions } from './info-actions';
import { MuteSelect } from './mute-select';

interface Props {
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
}

const STATUS = { invited: { label: 'Chờ vào', tone: 'amber' }, active: { label: 'Đã vào', tone: 'green' }, revoked: { label: 'Đã thu hồi', tone: 'slate' } } as const;

const iconButton =
  'flex size-11 flex-none cursor-pointer items-center justify-center rounded-full text-slate-500 transition active:bg-slate-100 md:size-9 md:hover:bg-slate-100';

// Cột thông tin phòng khách: nhân viên trong phòng và danh sách khách (số điện thoại đã che)
export function GuestRoomPanel({ conversation, meId, me, onInvite, onRelink, onRevoke, onAdd, onRemove, onLeave, onSearch }: Props) {
  const staff = [{ id: meId, name: me?.fullName || 'Bạn', avatar: me?.avatar ?? null, mine: true }, ...conversation.members.map((m) => ({ id: m.id, name: m.fullName || 'Người dùng', avatar: m.avatar, mine: false }))];
  const lastStaff = staff.length <= 1; // phòng khách cần còn ít nhất một nhân viên
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex flex-col items-center gap-1 text-center">
        <h3 className="text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">{conversation.name || 'Phòng khách'}</h3>
        <p className="text-sm text-slate-500">
          {memberCountOf(conversation)} thành viên · {conversation.guests.length} khách
        </p>
        {onSearch && (
          <div className="mt-2 w-full max-w-[8rem]">
            <InfoActions onSearch={onSearch} />
          </div>
        )}
        {onInvite && (
          <button type="button" onClick={onInvite} className="mt-1 flex cursor-pointer flex-col items-center gap-1 text-xs text-slate-600">
            <span className="flex size-11 items-center justify-center rounded-full bg-slate-100 transition active:scale-95 md:size-10 md:hover:bg-slate-200">
              <UserPlus size={18} />
            </span>
            Mời khách
          </button>
        )}
      </div>
      <MuteSelect conversation={conversation} />
      <section className="border-t border-slate-100 pt-4">
        <h4 className="mb-2 text-xs font-medium text-slate-500">Khách ({conversation.guests.length})</h4>
        {conversation.guests.length === 0 ? (
          <p className="text-sm text-slate-500">Chưa mời khách nào.</p>
        ) : (
          <ul className="flex flex-col">
            {conversation.guests.map((guest) => (
              <li key={guest.id} className="flex min-h-14 items-center gap-2 py-1.5">
                <Avatar name={guest.displayName} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">{guest.displayName}</span>
                  <span className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="tabular-nums">{guest.phoneMasked}</span>
                    <Tag tone={STATUS[guest.status].tone}>{STATUS[guest.status].label}</Tag>
                  </span>
                </span>
                {onRelink && (
                  <button type="button" aria-label={`Cấp lại link cho ${guest.displayName}`} title="Cấp lại link" onClick={() => onRelink(guest)} className={iconButton}>
                    <KeyRound size={16} />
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
                    <UserX size={16} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="border-t border-slate-100 pt-4">
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-xs font-medium text-slate-500">Nhân viên ({staff.length})</h4>
          {onAdd && (
            <button type="button" aria-label="Thêm nhân viên" title="Thêm nhân viên" onClick={onAdd} className={`${iconButton} md:hover:text-primary`}>
              <UserPlus size={16} />
            </button>
          )}
        </div>
        <ul className="flex flex-col">
          {staff.map((person) => (
            <li key={person.id} className="flex min-h-12 items-center gap-3 py-1.5">
              <Avatar src={person.avatar ? getFileUrl(person.avatar) : undefined} name={person.name} size="md" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">
                {person.name}
                {person.mine && <span className="ml-1 font-normal text-slate-500">(Bạn)</span>}
                {person.id === conversation.createdBy && <span className="ml-1 font-normal text-slate-500">· Người tạo</span>}
              </span>
              {onRemove && !person.mine && (
                <button
                  type="button"
                  aria-label={`Bớt ${person.name} khỏi phòng`}
                  onClick={() => onRemove({ id: person.id, name: person.name })}
                  className={`${iconButton} md:hover:text-red-600`}
                >
                  <UserMinus size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className="border-t border-slate-100 pt-4">
        <button
          type="button"
          disabled={lastStaff}
          onClick={onLeave}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-control px-2 text-sm font-medium text-red-600 transition active:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 md:hover:bg-red-50"
        >
          <LogOut size={16} aria-hidden /> Rời phòng
        </button>
        {lastStaff && <p className="px-2 text-xs text-slate-500">Bạn là nhân viên duy nhất trong phòng, nên chưa rời được.</p>}
      </section>
    </div>
  );
}
