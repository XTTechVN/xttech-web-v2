'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, DoorOpen, MessageCircle, PhoneIncoming, Users } from 'lucide-react';
import {
  addChatGroupMembers,
  createChatConversation,
  createChatGroup,
  createChatGuestRoom,
  getChatConversations,
  inviteChatGuest,
  deleteChatGroup,
  clearChatConversation,
  leaveChatGroup,
  markChatDelivered,
  relinkChatGuest,
  removeChatGroupMember,
  revokeChatGuest,
  sendChatMessage,
  setChatGroupRole,
  transferChatGroupOwner,
  updateChatGroup,
} from '@/actions/chat';
import { ConfirmDelete, Drawer, DrawerBody, DrawerHeader, IconAction } from '@/components-remake';
import { useCan, useMediaQuery } from '@/hooks';
import { useMeStore } from '@/stores';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import { useShareHandoffStore } from '@/stores/useShareHandoffStore';
import { cn } from '@/utils/cn';
import { closeHistoryLayers, openHistoryLayer } from '@/utils/history-layer';
import { createConversationKeys, createGroupKeys, createRoomKeyForMe, newLinkSecret, shareGroupKey, wrapRoomKeyForLink } from '@/utils/chat-crypto';
import type { ChatContact, ChatConversationView, ChatGuest, ChatGuestInvited, ChatMessageView, ChatSocketEvent } from '@/types';
import { useChatPins } from '@/hooks/use-chat-pins';
import { useChatPresence } from '@/hooks/use-chat-presence';
import { applyMessage, applyReceipt, CONVERSATIONS_KEY, replaceMessage } from '@/utils/chat-cache';
import { encryptForSend, toConversationView, toMessageView } from '@/utils/chat-decrypt';
import { callMessageText, withCall } from '@/utils/chat-call';
import type { ChatCallMeta } from '@/types';
import { useCallFinished, useChatCall, useChatSocketEvents } from '@/components/chat-call';
import { ConversationList } from './conversation-list';
import { ConversationActionsSheet } from './conversation-actions-sheet';
import { ConversationView, DirectInfoPanel, ForwardDrawer, GroupInfoPanel, GuestRoomPanel } from '@/components/chat';
import { AddMembersDrawer } from './add-members-drawer';
import { titleOf } from '@/utils/chat-conversation';
import { confirmCopy, type ConfirmState } from './confirm-copy';
import { InviteGuestDrawer } from './invite-guest-drawer';
import { NewGuestRoomDrawer } from './new-guest-room-drawer';
import { NewGroupDrawer } from './new-group-drawer';
import { INFO_TITLE } from '@/components/chat/info-type';

interface Props {
  myPublicKey: string;
  meId: string;
}

const NO_CONVERSATIONS: ChatConversationView[] = [];
const CONVERSATION_PARAM = 'c';
const INFO_PARAM = 'info';

const peerOf = (peer: ChatContact) => ({ id: peer.id, name: peer.fullName || 'Người dùng', avatar: peer.avatar ?? undefined });

const parseConversationId = (value: string | null): number | null => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Khung chat kiểu Zalo: danh sách bên trái, hội thoại bên phải; dưới 768px chỉ một khung
export function Messenger({ myPublicKey, meId }: Props) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  // Đoạn chat đang mở = `?c=` (cũng là link thông báo đẩy) và ngăn thông tin ở màn hẹp = `?info=1`: mỗi lớp là một bước lịch sử,
  // nên nút / cử chỉ quay lại đóng ngăn thông tin rồi đóng đoạn chat thay vì rời trang Tin nhắn (`utils/history-layer`).
  const searchParams = useSearchParams();
  const selectedId = parseConversationId(searchParams.get(CONVERSATION_PARAM));
  // Đang mở một đoạn thì đổi tại chỗ (quay lại về danh sách, không đi qua đoạn cũ); chưa mở thì thêm bước
  const setSelectedId = (id: number) => {
    if (id !== selectedId) openHistoryLayer(CONVERSATION_PARAM, String(id), { replace: selectedId !== null });
  };
  const closeConversation = () => closeHistoryLayers(INFO_PARAM, CONVERSATION_PARAM);
  // Chỉ một ngăn kéo con mở một lúc
  const [panel, setPanel] = useState<'group' | 'add' | 'guest-room' | 'invite' | null>(null);
  const [forwarding, setForwarding] = useState<{ messages: ChatMessageView[]; onDone?: () => void } | null>(null);
  const [guestLink, setGuestLink] = useState<{ name: string; url: string } | null>(null);
  // Màn rộng: cột thông tin mở sẵn, người dùng bấm thì giữ lựa chọn (không cần bước lịch sử). Màn hẹp: ngăn kéo theo `?info=1`.
  const [infoPref, setInfoPref] = useState<boolean | null>(null);
  const [actionsFor, setActionsFor] = useState<ChatConversationView | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [confirmPending, setConfirmPending] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const narrow = useMediaQuery({ breakpoint: '1023px' }) === true;
  const infoOpen = narrow ? searchParams.get(INFO_PARAM) === '1' : (infoPref ?? true);
  const setInfoOpen = (value: boolean | ((open: boolean) => boolean)) => {
    const next = typeof value === 'function' ? value(infoOpen) : value;
    if (!narrow) {
      setInfoPref(next);
      return;
    }
    if (next === infoOpen) return;
    if (next) openHistoryLayer(INFO_PARAM, '1');
    else closeHistoryLayers(INFO_PARAM);
  };
  // Màn hẹp: đóng ngăn thông tin rồi mới mở ngăn khác (chờ lùi lịch sử xong, không thì ngăn mới bị đóng theo)
  const closeInfoThen = (open: () => void) => {
    if (narrow && closeHistoryLayers(INFO_PARAM)) window.addEventListener('popstate', () => setTimeout(open, 0), { once: true });
    else open();
  };
  const meUser = useMeStore((s) => s.me?.user);
  const openIdRef = useRef<number | null>(null);

  useEffect(() => {
    openIdRef.current = selectedId;
  });

  const conversationsQuery = useQuery({
    queryKey: CONVERSATIONS_KEY,
    queryFn: async () => Promise.all((await getChatConversations()).map(toConversationView)),
  });
  const conversations = conversationsQuery.data ?? NO_CONVERSATIONS;
  const onlineIds = useChatPresence();
  const selected = conversations.find((c) => c.id === selectedId) ?? null;
  // Tệp app khác chia sẻ vào đúng cuộc đang mở; cửa sổ chat nhỏ không nhận nên lấy ở đây, không để ô soạn tự đọc kho
  const hasShared = useShareHandoffStore((s) => !!selected && s.handoff?.conversationId === selected.id);

  // Mở chat (hoặc nối lại): báo đã nhận mọi tin tới trong lúc chưa mở
  useEffect(() => {
    void markChatDelivered().catch(() => undefined);
  }, []);

  const refreshAll = () => {
    void markChatDelivered().catch(() => undefined);
    void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
    // Chỉ tải lại ngay tin của cuộc đang mở; các cuộc khác chỉ đánh dấu cũ, mở tới đâu tải tới đó (nối lại mạng không còn kéo
    // và giải mã lại mọi cuộc trò chuyện, làm cả danh sách vẽ lại)
    const openId = openIdRef.current;
    void queryClient.invalidateQueries({
      queryKey: ['chat', 'messages'],
      predicate: (query) => query.queryKey[2] === openId,
    });
    void queryClient.invalidateQueries({
      queryKey: ['chat', 'messages'],
      predicate: (query) => query.queryKey[2] !== openId,
      refetchType: 'none',
    });
  };

  // Cuộc gọi và WebSocket do ChatCallProvider (AuthClientLayout) giữ để chuông reo ở mọi trang; ở đây chỉ đăng ký nhận
  const { call, canCall, start, openCallReadiness } = useChatCall();
  const { pins, toggle: togglePin } = useChatPins(meId);

  // Người gọi ghi lại cuộc gọi như một tin thường (mã hóa như mọi tin); lỗi ghi thì bỏ qua, không ảnh hưởng cuộc gọi
  useCallFinished((conversationId: number, meta: ChatCallMeta) => {
    const conv = queryClient.getQueryData<ChatConversationView[]>(CONVERSATIONS_KEY)?.find((c) => c.id === conversationId);
    if (!conv?.wrappedConvKey) return;
    const text = callMessageText(meta);
    void encryptForSend(conv, meId, text)
      .then((payload) => sendChatMessage(conversationId, payload))
      .then((saved) => applyMessage(queryClient, conv, withCall({ ...saved, text }), meId, openIdRef.current === conversationId))
      .catch(() => undefined);
  });

  useChatSocketEvents((event: ChatSocketEvent) => {
    if (event.type === 'call') return; // provider đã xử lý
    if (event.type === 'conversation') {
      refreshAll();
      return;
    }
    if (event.type === 'typing') return; // chỉ khung hội thoại đang mở quan tâm
    if (event.type === 'receipt') {
      applyReceipt(queryClient, event);
      return;
    }
    const known = queryClient.getQueryData<ChatConversationView[]>(CONVERSATIONS_KEY)?.find((c) => c.id === event.conversationId);
    // Cuộc mới hoặc khóa đã đổi: tải lại thay vì tự suy
    if (!known || known.keyVersion !== event.message.keyVersion) {
      refreshAll();
      return;
    }
    if (event.type === 'message_update') {
      void toMessageView(known, event.message).then((view) => replaceMessage(queryClient, known, view));
      return;
    }
    void toMessageView(known, event.message).then((view) => applyMessage(queryClient, known, view, meId, openIdRef.current === known.id));
    // Tin tới máy này: báo "đã nhận" cho người gửi
    if (event.message.senderId !== meId) void markChatDelivered(known.id).catch(() => undefined);
  }, refreshAll);

  const startWith = async (contact: ChatContact) => {
    const existing = conversations.find((c) => c.peer?.id === contact.id && c.wrappedConvKey);
    if (existing) {
      setSelectedId(existing.id);
      setPanel(null);
      return;
    }
    if (!contact.publicKey) return;
    const keys = await createConversationKeys(myPublicKey, contact.publicKey);
    const { conversation } = await createChatConversation({ peerId: contact.id, ...keys });
    const view = await toConversationView(conversation);
    queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => [view, ...list.filter((c) => c.id !== view.id)]);
    setSelectedId(view.id);
    setPanel(null);
  };

  const addMembers = async (members: ChatContact[]) => {
    const privateKey = useChatKeysStore.getState().privateKey;
    if (!selected?.wrappedConvKey || !privateKey) throw new Error('Không mở được khóa nhóm');
    const wrapped = await shareGroupKey(
      selected.wrappedConvKey,
      privateKey,
      members.map((m) => ({ id: m.id, publicKey: m.publicKey ?? '' })),
    );
    const view = await toConversationView(await addChatGroupMembers(selected.id, wrapped));
    queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => list.map((c) => (c.id === view.id ? view : c)));
    setPanel(null);
  };

  const setRole = async (userId: string, role: 'deputy' | 'member') => {
    if (!selected) return;
    const view = await toConversationView(await setChatGroupRole(selected.id, userId, role));
    queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => list.map((c) => (c.id === view.id ? view : c)));
  };

  const updateGroup = async (data: { name?: string }, avatar?: File) => {
    if (!selected) return;
    const view = await toConversationView(await updateChatGroup(selected.id, data, avatar));
    queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => list.map((c) => (c.id === view.id ? view : c)));
  };

  const runConfirm = async () => {
    // Xóa phía mình gọi từ danh sách: không mở cuộc đó ra (mở là thành "đã xem")
    if (!confirm || (confirm.kind !== 'clear' && !selected)) return;
    setConfirmPending(true);
    setConfirmError('');
    try {
      if (confirm.kind === 'clear') {
        await clearChatConversation(confirm.id);
        queryClient.removeQueries({ queryKey: ['chat', 'messages', confirm.id] });
        queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => list.filter((c) => c.id !== confirm.id));
        if (selected?.id === confirm.id) closeConversation();
      } else if (!selected) {
        return;
      } else if (confirm.kind === 'remove') {
        const view = await toConversationView(await removeChatGroupMember(selected.id, confirm.member.id));
        queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => list.map((c) => (c.id === view.id ? view : c)));
      } else if (confirm.kind === 'transfer') {
        const view = await toConversationView(await transferChatGroupOwner(selected.id, confirm.member.id));
        queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => list.map((c) => (c.id === view.id ? view : c)));
      } else if (confirm.kind === 'revoke') {
        await revokeChatGuest(selected.id, confirm.guest.id);
        refreshAll();
      } else {
        await (confirm.kind === 'delete' ? deleteChatGroup : leaveChatGroup)(selected.id);
        queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => list.filter((c) => c.id !== selected.id));
        closeConversation();
      }
      setConfirm(null);
    } catch {
      setConfirmError('Không thực hiện được. Thử lại sau.');
    } finally {
      setConfirmPending(false);
    }
  };

  const createGroup = async (name: string, members: ChatContact[]) => {
    const keys = await createGroupKeys(
      myPublicKey,
      members.map((m) => ({ id: m.id, publicKey: m.publicKey ?? '' })),
    );
    const view = await toConversationView(await createChatGroup({ name, ...keys }));
    queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => [view, ...list.filter((c) => c.id !== view.id)]);
    setSelectedId(view.id);
    setPanel(null);
  };

  const createGuestRoom = async (name: string) => {
    const view = await toConversationView(await createChatGuestRoom({ name, wrappedKeyForMe: await createRoomKeyForMe(myPublicKey) }));
    queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => [view, ...list.filter((c) => c.id !== view.id)]);
    setSelectedId(view.id);
    setInfoOpen(true);
    setPanel(null);
  };

  // Link mời = /g/<mã mời>#<bí mật>; bí mật chỉ nằm ở trình duyệt này, máy chủ không bao giờ nhận
  const buildLink = async (invited: ChatGuestInvited, secret: string) => {
    setGuestLink({ name: invited.guest.displayName, url: `${window.location.origin}/g/${invited.inviteCode}#${secret}` });
    refreshAll();
  };

  const wrapForGuest = async (secret: string) => {
    const privateKey = useChatKeysStore.getState().privateKey;
    if (!selected?.wrappedConvKey || !privateKey) throw new Error('Không mở được khóa phòng');
    return wrapRoomKeyForLink(selected.wrappedConvKey, privateKey, secret);
  };

  const inviteGuest = async (name: string, phone: string) => {
    if (!selected) return;
    const secret = newLinkSecret();
    await buildLink(await inviteChatGuest(selected.id, { displayName: name, phone, wrappedKeyForGuest: await wrapForGuest(secret) }), secret);
  };

  const relinkGuest = async (guest: ChatGuest) => {
    if (!selected) return;
    const secret = newLinkSecret();
    if (narrow) setInfoOpen(false); // màn hẹp: chỉ một ngăn kéo con mở một lúc
    await buildLink(await relinkChatGuest(selected.id, guest.id, await wrapForGuest(secret)), secret);
    setPanel('invite');
  };

  // Gọi chỉ trong cuộc 1-1 đã có khóa; người đối diện do trang này truyền khi bắt đầu gọi
  const callPeer = canCall && selected?.kind === 'direct' && selected.wrappedConvKey && selected.peer ? peerOf(selected.peer) : null;
  const actionsPeer = canCall && actionsFor?.kind === 'direct' && actionsFor.wrappedConvKey && actionsFor.peer ? peerOf(actionsFor.peer) : null;
  const isGroup = selected?.kind === 'group';
  const isGuestRoom = selected?.kind === 'guest';
  const canInvite = can('chat:invite_guest') && !!selected?.wrappedConvKey;
  const canAdd = can('chat:create') && (selected?.myRole === 'owner' || (selected?.kind === 'group' && selected.myRole === 'deputy')) && !!selected?.wrappedConvKey;
  const showInfo = !!selected && infoOpen;
  // Tìm tin nằm ở cột/ngăn thông tin: bấm thì đóng ngăn (màn hẹp) và báo khung chat mở thanh tìm
  // Giữ theo cuộc trò chuyện nên đổi cuộc là tự đóng
  const [searchFor, setSearchFor] = useState<number | null>(null);
  const [searchHost, setSearchHost] = useState<HTMLElement | null>(null);
  const searching = !!selected && searchFor === selected.id;
  const setSearching = (open: boolean) => setSearchFor(open && selected ? selected.id : null);
  // Màn hẹp: đợi ngăn thông tin đóng xong (lịch sử trình duyệt) rồi mới mở khung tìm
  const startSearch = () => closeInfoThen(() => setSearching(true));
  const openInvite = () => {
    setGuestLink(null);
    closeInfoThen(() => setPanel('invite'));
  };
  const openAdd = () => {
    closeInfoThen(() => setPanel('add')); // màn hẹp: panel là drawer, chỉ một ngăn kéo con mở một lúc
  };
  // Quản lý nhóm theo vai trò trong nhóm (máy chủ trả `myRole`); quyền chat:create_group chỉ để tạo nhóm mới. Phòng khách: chỉ trưởng nhóm (người tạo)
  const myRole = selected?.myRole ?? null;
  const canManage = can('chat:create') && (myRole === 'owner' || (isGroup && myRole === 'deputy'));
  const canRemove = canManage;
  const isOwner = can('chat:create') && myRole === 'owner';
  const infoProps = selected
    ? {
        conversation: selected,
        meId,
        me: meUser,
        onSearch: startSearch,
        onAdd: canAdd ? openAdd : undefined,
        onRename: canManage ? (name: string) => updateGroup({ name }) : undefined,
        onChangeAvatar: canManage ? (file: File) => updateGroup({}, file) : undefined,
        onRemove: canManage ? (member: { id: string; name: string }) => setConfirm({ kind: 'remove', member }) : undefined,
        onSetRole: canManage ? (member: { id: string; name: string }, role: 'deputy' | 'member') => setRole(member.id, role) : undefined,
        onTransfer: isOwner ? (member: { id: string; name: string }) => setConfirm({ kind: 'transfer', member }) : undefined,
        onClear: () => setConfirm({ kind: 'clear', id: selected.id, name: titleOf(selected) }),
        onLeave: () => setConfirm({ kind: 'leave' }),
        onDelete: isOwner ? () => setConfirm({ kind: 'delete' }) : undefined,
        pinned: pins.includes(selected.id),
        onTogglePin: () => togglePin(selected.id),
      }
    : null;

  const guestProps = selected
    ? {
        conversation: selected,
        meId,
        me: meUser,
        onSearch: startSearch,
        onInvite: canInvite ? openInvite : undefined,
        onRelink: canInvite ? (guest: ChatGuest) => void relinkGuest(guest).catch(() => undefined) : undefined,
        onRevoke: canInvite ? (guest: ChatGuest) => setConfirm({ kind: 'revoke', guest }) : undefined,
        onAdd: canAdd ? openAdd : undefined,
        onRemove: canRemove ? (member: { id: string; name: string }) => setConfirm({ kind: 'remove', member }) : undefined,
        onClear: () => setConfirm({ kind: 'clear', id: selected.id, name: titleOf(selected) }),
        onLeave: () => setConfirm({ kind: 'leave' }),
        pinned: pins.includes(selected.id),
        onTogglePin: () => togglePin(selected.id),
      }
    : null;

  const copy = confirmCopy(confirm, isGuestRoom, selected?.name);
  const infoLabel = isGuestRoom ? 'Thông tin phòng khách' : isGroup ? 'Thông tin nhóm' : 'Thông tin cuộc trò chuyện';
  const infoBody = !selected ? null : isGuestRoom ? (
    <GuestRoomPanel {...guestProps!} />
  ) : isGroup ? (
    <GroupInfoPanel {...infoProps!} />
  ) : (
    <DirectInfoPanel
      conversation={selected}
      online={!!selected.peer && onlineIds.has(selected.peer.id)}
      pinned={pins.includes(selected.id)}
      onTogglePin={() => togglePin(selected.id)}
      onSearch={startSearch}
      onClear={() => setConfirm({ kind: 'clear', id: selected.id, name: titleOf(selected) })}
      onCall={callPeer && !call ? (video) => void start(selected.id, video, callPeer) : undefined}
    />
  );

  return (
    <div className="flex h-full md:gap-3 md:bg-slate-200 md:p-3">
      <aside className={cn('flex min-h-0 w-full flex-col border-r border-slate-200 bg-white md:w-[340px] md:flex-none md:rounded-block md:border-0', selected && 'hidden md:flex')}>
        <header className="flex flex-none items-center gap-1 px-2 py-2">
          <Link
            href="/app/dashboard"
            aria-label="Quay lại trang làm việc"
            className="inline-flex size-11 flex-none items-center justify-center rounded-full text-slate-600 active:bg-slate-100 md:size-10 md:hover:bg-slate-100"
          >
            <ArrowLeft size={20} />
          </Link>
          <h1 className="min-w-0 flex-1 truncate text-lg font-semibold text-slate-900">Tin nhắn</h1>
          {openCallReadiness && (
            <IconAction label="Kiểm tra nhận cuộc gọi" onClick={openCallReadiness}>
              <PhoneIncoming size={20} />
            </IconAction>
          )}
          {can('chat:create_group') && can('chat:create') && (
            <IconAction label="Tạo nhóm chat" onClick={() => {
                if (narrow) setInfoOpen(false);
                setPanel('group');
              }}>
              <Users size={20} />
            </IconAction>
          )}
          {can('chat:invite_guest') && (
            <IconAction label="Tạo phòng khách" onClick={() => {
                if (narrow) setInfoOpen(false);
                setPanel('guest-room');
              }}>
              <DoorOpen size={20} />
            </IconAction>
          )}
        </header>
        <ConversationList
          conversations={conversations}
          loading={conversationsQuery.isLoading}
          error={conversationsQuery.isError}
          onRetry={() => conversationsQuery.refetch()}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onlineIds={onlineIds}
          meId={meId}
          pins={pins}
          onPickContact={can('chat:create') ? startWith : undefined}
          onLongPress={setActionsFor}
        />
        <ConversationActionsSheet
          // Lấy bản mới nhất trong danh sách để trạng thái tắt thông báo đổi ngay
          conversation={actionsFor && (conversations.find((c) => c.id === actionsFor.id) ?? null)}
          onCall={actionsPeer && !call ? (video) => actionsFor && void start(actionsFor.id, video, actionsPeer) : undefined}
          onClear={() => actionsFor && setConfirm({ kind: 'clear', id: actionsFor.id, name: titleOf(actionsFor) })}
          pinned={!!actionsFor && pins.includes(actionsFor.id)}
          onClose={() => setActionsFor(null)}
          onTogglePin={() => actionsFor && togglePin(actionsFor.id)}
          onLeave={actionsFor && actionsFor.kind !== 'direct' ? () => { setSelectedId(actionsFor.id); setConfirm({ kind: 'leave' }); } : undefined}
          onDelete={actionsFor && actionsFor.kind === 'group' && actionsFor.myRole === 'owner' && can('chat:create') ? () => { setSelectedId(actionsFor.id); setConfirm({ kind: 'delete' }); } : undefined}
        />
      </aside>

      <section className={cn('min-w-0 flex-1 flex-col overflow-hidden bg-white md:rounded-block', selected ? 'flex' : 'hidden md:flex')}>
        {selected ? (
          // key: mỗi cuộc trò chuyện một trạng thái cuộn/đã đọc riêng
          <ConversationView
            key={selected.id}
            conversation={selected}
            meId={meId}
            canSend={can('chat:create')}
            canViewProjects={can('project:read')}
            onlineIds={onlineIds}
            onBack={closeConversation}
            onCall={callPeer && !call ? (video) => void start(selected.id, video, callPeer) : undefined}
            infoOpen={showInfo}
            onToggleInfo={() => setInfoOpen((open) => !open)}
            onOpenInfo={() => setInfoOpen(true)}
            searchOpen={searching}
            onSearchOpen={setSearching}
            searchHost={narrow ? null : searchHost}
            takeShared={hasShared ? () => useShareHandoffStore.getState().take(selected.id) : undefined}
            onForward={can('chat:create') ? (messages, onDone) => setForwarding({ messages, onDone }) : undefined}
          />
        ) : (
          <div className="m-auto flex max-w-xs flex-col items-center gap-2 p-4 text-center">
            <MessageCircle size={32} className="text-slate-400" aria-hidden />
            <p className="text-sm font-medium text-slate-900">Chọn một cuộc trò chuyện để bắt đầu</p>
            <p className="text-sm text-slate-600">Tin nhắn được mã hóa, chỉ người trong cuộc đọc được.</p>
          </div>
        )}
      </section>

      <ForwardDrawer messages={forwarding?.messages ?? null} onDone={forwarding?.onDone} conversations={conversations} meId={meId} onClose={() => setForwarding(null)} />

      {/* Đang tìm thì cột tìm kiếm thay chỗ cột thông tin, như Zalo */}
      {searching && !narrow && <aside ref={setSearchHost} aria-label="Tìm kiếm trong trò chuyện" className="flex w-80 flex-none flex-col overflow-hidden bg-white md:rounded-block" />}
      {showInfo && selected && !narrow && !searching && (
        <aside data-info-host aria-label={infoLabel} className="relative hidden w-80 flex-none flex-col overflow-hidden bg-white lg:flex lg:rounded-block">
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {/* Tiêu đề cột đứng yên như Zalo */}
          <h2 className={`sticky top-0 z-10 flex min-h-14 flex-none items-center justify-center border-b border-slate-200 bg-white px-4 text-slate-900 ${INFO_TITLE}`}>{infoLabel}</h2>
          {infoBody}
          </div>
        </aside>
      )}
      {selected && narrow && (
        <Drawer isOpen={showInfo} onClose={() => setInfoOpen(false)} label={infoLabel} historyManaged>
          <div data-info-host className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            <DrawerHeader compact title={infoLabel} onClose={() => setInfoOpen(false)} />
            <DrawerBody>{infoBody}</DrawerBody>
          </div>
        </Drawer>
      )}
      {canAdd && selected && (isGroup || isGuestRoom) && (
        <AddMembersDrawer
          isOpen={panel === 'add'}
          onClose={() => setPanel(null)}
          existingIds={new Set([meId, ...selected.members.map((m) => m.id)])}
          onAdd={addMembers}
        />
      )}
      <ConfirmDelete
        isOpen={confirm !== null}
        title={copy.title}
        pending={confirmPending}
        confirmLabel={copy.label}
        warning=""
        onClose={() => {
          setConfirm(null);
          setConfirmError('');
        }}
        onConfirm={runConfirm}
      >
        {copy.body}
        {confirmError && <span role="alert" className="mt-2 block text-red-600">{confirmError}</span>}
      </ConfirmDelete>
      {can('chat:invite_guest') && <NewGuestRoomDrawer isOpen={panel === 'guest-room'} onClose={() => setPanel(null)} onCreate={createGuestRoom} />}
      {canInvite && selected && isGuestRoom && (
        <InviteGuestDrawer
          isOpen={panel === 'invite'}
          onClose={() => {
            setPanel(null);
            setGuestLink(null);
          }}
          onInvite={inviteGuest}
          link={guestLink}
        />
      )}
      {can('chat:create_group') && can('chat:create') && <NewGroupDrawer isOpen={panel === 'group'} onClose={() => setPanel(null)} onCreate={createGroup} />}
    </div>
  );
}
