'use client';

import { useRef, useState } from 'react';
import { Camera, LogOut, Trash2, UserMinus } from 'lucide-react';
import { Avatar, Input } from '@/components';
import { Button } from '@/components-remake';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView } from '@/types';
import { avatarOf, MIN_GROUP_MEMBERS, memberCountOf } from '../../_utils/conversation-meta';
import { InfoActions } from './info-actions';
import { SharedMedia } from './shared-media';

interface Props {
  conversation: ChatConversationView;
  meId: string;
  me: { fullName?: string | null; avatar?: string | null } | undefined;
  /** Chỉ truyền khi người dùng được phép thêm thành viên */
  onAdd?: () => void;
  /** Chỉ truyền khi người dùng được bớt thành viên (người tạo nhóm có quyền tạo nhóm) */
  onRemove?: (member: { id: string; name: string }) => void;
  onLeave: () => void;
  /** Chỉ truyền cho người tạo nhóm có quyền tạo nhóm: xóa hẳn nhóm */
  onDelete?: () => void;
  /** Chỉ truyền khi người dùng được đổi tên/ảnh nhóm (người tạo nhóm có quyền tạo nhóm) */
  onRename?: (name: string) => Promise<void>;
  onChangeAvatar?: (file: File) => Promise<void>;
  pinned: boolean;
  onTogglePin: () => void;
}

const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const NAME_MAX = 100;

interface Row {
  id: string;
  name: string;
  avatar: string | null;
  tag?: string;
}

// Nội dung cột thông tin nhóm (bên phải trên desktop, drawer trên màn hẹp): tên, thêm thành viên, danh sách thành viên
export function GroupInfoPanel({ conversation, meId, me, onAdd, onRemove, onLeave, onDelete, onRename, onChangeAvatar, pinned, onTogglePin }: Props) {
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
  const base: Row[] = [
    { id: meId, name: me?.fullName || 'Bạn', avatar: me?.avatar ?? null, tag: 'Bạn' },
    ...conversation.members.map((m) => ({ id: m.id, name: m.fullName || 'Người dùng', avatar: m.avatar })),
  ];
  const rows = base.map((row) => (row.id === conversation.createdBy ? { ...row, tag: row.tag ? `${row.tag} · Người tạo` : 'Người tạo' } : row));

  const tooSmall = memberCountOf(conversation) <= MIN_GROUP_MEMBERS;
  const tooSmallReason = `Nhóm cần ít nhất ${MIN_GROUP_MEMBERS} người`;

  return (
    <div className="flex flex-col gap-5 px-4 py-4">
      <div className="flex flex-col items-center gap-2 text-center">
        {onChangeAvatar ? (
          <>
            <button
              type="button"
              aria-label="Đổi ảnh nhóm"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="relative cursor-pointer rounded-[24px] disabled:cursor-wait disabled:opacity-60"
            >
              <Avatar src={groupAvatar ? getFileUrl(groupAvatar) : undefined} name={title} size="xl" shape="square" className="size-20 !rounded-[24px] text-2xl" />
              <span className="absolute -bottom-0.5 -right-0.5 flex size-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600">
                <Camera size={14} />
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
          <Avatar src={groupAvatar ? getFileUrl(groupAvatar) : undefined} name={title} size="xl" shape="square" className="size-20 !rounded-[24px] text-2xl" />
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
            <h3 className="min-w-0 text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">{title}</h3>
          </div>
        )}
        {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
        <p className="text-sm text-slate-500">{memberCountOf(conversation)} thành viên</p>
      </div>
      <InfoActions pinned={pinned} onTogglePin={onTogglePin} onAdd={onAdd} onRename={onRename ? startEdit : undefined} />
      <SharedMedia conversation={conversation} />
      <section className="border-t border-slate-100 pt-4">
        <h4 className="mb-2 text-sm font-semibold text-slate-900">Thành viên nhóm ({rows.length})</h4>
        <ul className="flex flex-col">
          {rows.map((row) => (
            <li key={row.id} className="flex min-h-12 items-center gap-3 py-1.5">
              <Avatar src={row.avatar ? getFileUrl(row.avatar) : undefined} name={row.name} size="md" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-slate-900">{row.name}</span>
                {row.tag && <span className="block text-xs text-slate-500">{row.tag}</span>}
              </span>
              {onRemove && row.id !== meId && (
                <button
                  type="button"
                  aria-label={`Bớt ${row.name} khỏi nhóm`}
                  title={tooSmall ? tooSmallReason : undefined}
                  disabled={tooSmall}
                  onClick={() => onRemove({ id: row.id, name: row.name })}
                  className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full text-slate-500 transition active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 md:size-9 md:hover:bg-slate-100 md:hover:text-red-600"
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
          disabled={tooSmall}
          onClick={onLeave}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-control px-2 text-sm font-medium text-red-600 transition active:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 md:hover:bg-red-50"
        >
          <LogOut size={16} aria-hidden /> Rời nhóm
        </button>
        {tooSmall && <p className="px-2 text-xs text-slate-500">{tooSmallReason}, nên chưa rời được.</p>}
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-control px-2 text-sm font-medium text-red-600 transition active:bg-red-50 md:hover:bg-red-50"
          >
            <Trash2 size={16} aria-hidden /> Xóa nhóm
          </button>
        )}
      </section>
    </div>
  );
}
