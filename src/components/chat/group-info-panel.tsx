'use client';

import { useRef, useState } from 'react';
import { Camera, Eraser, LogOut, Pencil, Trash2 } from 'lucide-react';
import { Avatar, Input } from '@/components';
import { Button } from '@/components-remake';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView } from '@/types';
import { avatarOf, MIN_GROUP_MEMBERS, memberCountOf } from '@/utils/chat-conversation';
import { memberActions, ROLE_LABEL, roleOf } from '@/utils/chat-group-roles';
import { AvatarPreview } from './avatar-preview';
import { InfoActions } from './info-actions';
import { DangerRow, DangerSection, PanelSection, SecuritySection } from './info-parts';
import { PeopleRow } from './people-row';
import { MemberMenu, type MemberMenuItem } from './member-menu';
import { SharedMedia } from './shared-media';
import { INFO_BODY, INFO_META, INFO_TITLE } from './info-type';

interface Props {
  /** Xóa lịch sử phía mình; không truyền thì ẩn */
  onClear?: () => void;
  conversation: ChatConversationView;
  meId: string;
  me: { fullName?: string | null; avatar?: string | null } | undefined;
  /** Chỉ truyền khi người dùng được phép thêm thành viên */
  onAdd?: () => void;
  /** Chỉ truyền khi người dùng có quyền chat:create: thao tác quản lý nhóm theo vai trò của mình (xem `memberActions`) */
  onRemove?: (member: { id: string; name: string }) => void;
  onSetRole?: (member: { id: string; name: string }, role: 'deputy' | 'member') => Promise<void>;
  onTransfer?: (member: { id: string; name: string }) => void;
  onLeave: () => void;
  /** Chỉ truyền cho trưởng nhóm: xóa hẳn nhóm */
  onDelete?: () => void;
  /** Chỉ truyền khi người dùng được đổi tên/ảnh nhóm (trưởng nhóm hoặc phó nhóm) */
  onRename?: (name: string) => Promise<void>;
  onChangeAvatar?: (file: File) => Promise<void>;
  pinned: boolean;
  onTogglePin: () => void;
  /** Có thì hiện ô Tìm tin */
  onSearch?: () => void;
}

const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const NAME_MAX = 100;
const ROLE_FAIL = 'Không đổi được vai trò. Thử lại sau.';

interface Row {
  id: string;
  name: string;
  avatar: string | null;
  tag?: string;
}

// Nội dung cột thông tin nhóm (bên phải trên desktop, drawer trên màn hẹp): tên, thêm thành viên, danh sách thành viên
export function GroupInfoPanel({
  conversation,
  meId,
  me,
  onAdd,
  onRemove,
  onSetRole,
  onTransfer,
  onLeave,
  onDelete,
  onRename,
  onChangeAvatar,
  pinned,
  onTogglePin,
  onSearch,
  onClear,
}: Props) {
  const title = conversation.name || 'Nhóm chat';
  const groupAvatar = avatarOf(conversation);
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<void>, fail: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
      return true;
    } catch {
      setError(fail);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const startEdit = () => {
    setDraft(title);
    setError('');
    setEditing(true);
  };
  const saveName = async () => {
    const next = draft.trim();
    if (!next || !onRename) return;
    if (next === conversation.name) return setEditing(false);
    if (await run(() => onRename(next), 'Không đổi được tên nhóm. Thử lại sau.')) setEditing(false);
  };
  const pickAvatar = async (file: File | undefined) => {
    if (!file || !onChangeAvatar) return;
    if (!AVATAR_TYPES.includes(file.type)) return setError('Ảnh nhóm chỉ nhận JPG, PNG, WEBP hoặc GIF.');
    if (file.size > AVATAR_MAX_BYTES) return setError('Ảnh nhóm tối đa 5MB.');
    await run(() => onChangeAvatar(file), 'Không đổi được ảnh nhóm. Thử lại sau.');
  };
  const myRole = conversation.myRole;
  const base: Row[] = [
    { id: meId, name: me?.fullName || 'Bạn', avatar: me?.avatar ?? null, tag: 'Bạn' },
    ...conversation.members.map((m) => ({ id: m.id, name: m.fullName || 'Người dùng', avatar: m.avatar })),
  ];
  // Nhãn vai trò hiện cạnh tên: thành viên thường không có nhãn
  const rows = base.map((row) => {
    const role = roleOf(conversation, row.id, meId);
    return role === 'member' ? row : { ...row, tag: row.tag ? `${row.tag} · ${ROLE_LABEL[role]}` : ROLE_LABEL[role] };
  });
  const owner = myRole === 'owner';
  const menuFor = (row: Row): MemberMenuItem[] => {
    const act = memberActions(myRole, roleOf(conversation, row.id, meId));
    const who = { id: row.id, name: row.name };
    const items: MemberMenuItem[] = [];
    if (onSetRole && act.setDeputy) items.push({ label: 'Đặt làm phó nhóm', onClick: () => void run(() => onSetRole(who, 'deputy'), ROLE_FAIL) });
    if (onSetRole && act.unsetDeputy) items.push({ label: 'Gỡ phó nhóm', onClick: () => void run(() => onSetRole(who, 'member'), ROLE_FAIL) });
    if (onTransfer && act.transfer) items.push({ label: 'Chuyển quyền trưởng nhóm', onClick: () => onTransfer(who) });
    if (onRemove && act.remove)
      items.push({ label: 'Xóa khỏi nhóm', danger: true, disabledReason: tooSmall ? tooSmallReason : undefined, onClick: () => onRemove(who) });
    return items;
  };

  const tooSmall = memberCountOf(conversation) <= MIN_GROUP_MEMBERS;
  const tooSmallReason = `Nhóm cần ít nhất ${MIN_GROUP_MEMBERS} người`;

  return (
    <div className="flex flex-col">
      <div className="flex flex-col items-center gap-1 px-4 py-4 text-center">
        {onChangeAvatar ? (
          <>
            <button
              type="button"
              aria-label="Đổi ảnh nhóm"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="relative cursor-pointer rounded-full disabled:cursor-wait disabled:opacity-60"
            >
              <Avatar src={groupAvatar ? getFileUrl(groupAvatar) : undefined} name={title} size="xl" className="size-14 text-lg" />
              <span className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600">
                <Camera size={11} strokeWidth={1.5} />
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept={AVATAR_TYPES.join(',')}
              className="hidden"
              onChange={(e) => {
                void pickAvatar(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </>
        ) : (
          <AvatarPreview src={groupAvatar ? getFileUrl(groupAvatar) : undefined} name={title}>
            <Avatar src={groupAvatar ? getFileUrl(groupAvatar) : undefined} name={title} size="xl" className="size-14 text-lg" />
          </AvatarPreview>
        )}
        {editing ? (
          <form
            className="flex w-full flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void saveName();
            }}
          >
            <Input
              aria-label="Tên nhóm"
              value={draft}
              maxLength={NAME_MAX}
              autoFocus
              autoComplete="off"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setEditing(false);
                }
              }}
              fullWidth
            />
            <div className="flex justify-center gap-2">
              <Button variant="outline" onClick={() => setEditing(false)} disabled={busy}>
                Hủy
              </Button>
              <Button type="submit" loading={busy} disabled={!draft.trim()}>
                Lưu
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex max-w-full items-center justify-center gap-1">
            {/* Ô trống bằng nút bút chì để tên vẫn đứng giữa */}
            {onRename && <span className="size-9 flex-none" aria-hidden />}
            <h3 className={`min-w-0 text-slate-900 [overflow-wrap:anywhere] ${INFO_TITLE}`}>{title}</h3>
            {onRename && (
              <button
                type="button"
                onClick={startEdit}
                aria-label="Đổi tên nhóm"
                title="Đổi tên nhóm"
                className="flex size-9 flex-none cursor-pointer items-center justify-center rounded-full text-slate-500 transition active:bg-slate-100 md:hover:bg-slate-100"
              >
                <Pencil size={15} strokeWidth={1.5} aria-hidden />
              </button>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className={`text-red-600 ${INFO_META}`}>
            {error}
          </p>
        )}
      </div>
      <div className="px-1 pb-4">
        <InfoActions conversation={conversation} pinned={pinned} onTogglePin={onTogglePin} onSearch={onSearch} onAdd={onAdd} />
      </div>
      <PanelSection title="Thành viên nhóm">
        <PeopleRow key={conversation.id} label={`${rows.length} thành viên`} title="Thành viên">
          {(matches) => (
            <ul className="flex flex-col">
              {rows
                .filter((row) => matches(row.name))
                .map((row) => (
                  <li key={row.id} className="flex min-h-12 items-center gap-3 py-1.5">
                    <Avatar src={row.avatar ? getFileUrl(row.avatar) : undefined} name={row.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-slate-900 ${INFO_BODY}`}>{row.name}</span>
                      {row.tag && <span className={`block text-slate-500 ${INFO_META}`}>{row.tag}</span>}
                    </span>
                    {row.id !== meId && <MemberMenu label={`Thao tác với ${row.name}`} items={menuFor(row)} />}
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
          label="Rời nhóm"
          disabled={tooSmall || owner}
          hint={
            owner
              ? 'Trưởng nhóm cần chuyển quyền cho người khác (menu ⋮ cạnh thành viên) trước khi rời nhóm.'
              : tooSmall
                ? `${tooSmallReason}, nên chưa rời được.`
                : undefined
          }
          onClick={onLeave}
        />
        {onDelete && <DangerRow icon={Trash2} label="Xóa nhóm" onClick={onDelete} />}
      </DangerSection>
    </div>
  );
}
