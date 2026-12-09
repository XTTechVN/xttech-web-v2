'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, DoorOpen, MessageCircle, Plus, Users } from 'lucide-react';
import {
  addChatGroupMembers,
  createChatConversation,
  createChatGroup,
  createChatGuestRoom,
  getChatConversations,
  inviteChatGuest,
  leaveChatGroup,
  markChatDelivered,
  relinkChatGuest,
  removeChatGroupMember,
  revokeChatGuest,
  sendChatMessage,
  updateChatGroup,
} from '@/actions/chat';
import { ConfirmDelete, Drawer, DrawerBody, DrawerHeader, IconAction } from '@/components-remake';
import { useCan, useMediaQuery } from '@/hooks';
import { useMeStore } from '@/stores';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import { cn } from '@/utils/cn';
import { createConversationKeys, createGroupKeys, createRoomKeyForMe, newLinkSecret, shareGroupKey, wrapRoomKeyForLink } from '@/utils/chat-crypto';
import type { ChatContact, ChatConversationView, ChatGuest, ChatGuestInvited, ChatSocketEvent } from '@/types';
import { useChatPresence } from '../../_hooks/use-chat-presence';
import { useChatSocket } from '../../_hooks/use-chat-socket';
import { applyMessage, applyReceipt, CONVERSATIONS_KEY, replaceMessage } from '../../_utils/chat-cache';
import { encryptForSend, toConversationView, toMessageView } from '../../_utils/chat-decrypt';
import { callMessageText, withCall } from '@/utils/chat-call';
import type { ChatCallMeta } from '@/types';
import { useCall } from '../../_hooks/use-call';
import { CallOverlay } from '../call-overlay';
import { ConversationList } from './conversation-list';
import { ConversationView } from './conversation-view';
import { AddMembersDrawer } from './add-members-drawer';
import { DirectInfoPanel } from './direct-info-panel';
import { GroupInfoPanel } from './group-info-panel';
import { GuestRoomPanel } from './guest-room-panel';
import { InviteGuestDrawer } from './invite-guest-drawer';
import { NewGuestRoomDrawer } from './new-guest-room-drawer';
import { NewChatDrawer } from './new-chat-drawer';
import { NewGroupDrawer } from './new-group-drawer';

interface Props {
  myPublicKey: string;
  meId: string;
}

const NO_CONVERSATIONS: ChatConversationView[] = [];

// Khung chat kiểu Zalo: danh sách bên trái, hội thoại bên phải; dưới 768px chỉ một khung
export function Messenger({ myPublicKey, meId }: Props) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // Chỉ một ngăn kéo con mở một lúc
  const [panel, setPanel] = useState<'chat' | 'group' | 'add' | 'guest-room' | 'invite' | null>(null);
  const [guestLink, setGuestLink] = useState<{ name: string; url: string } | null>(null);
  // null = theo màn hình: desktop mở sẵn cột thông tin, màn hẹp đóng; người dùng bấm thì giữ lựa chọn
  const [infoPref, setInfoPref] = useState<boolean | null>(null);
  const [confirm, setConfirm] = useState<{ kind: 'remove'; member: { id: string; name: string } } | { kind: 'leave' } | { kind: 'revoke'; guest: ChatGuest } | null>(null);
  const [confirmPending, setConfirmPending] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const narrow = useMediaQuery({ breakpoint: '1023px' }) === true;
  const infoOpen = infoPref ?? !narrow;
  const setInfoOpen = (value: boolean | ((open: boolean) => boolean)) => setInfoPref(typeof value === 'function' ? value(infoOpen) : value);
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

  // Mở chat (hoặc nối lại): báo đã nhận mọi tin tới trong lúc chưa mở
  useEffect(() => {
    void markChatDelivered().catch(() => undefined);
  }, []);

  const refreshAll = () => {
    void markChatDelivered().catch(() => undefined);
    void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
    void queryClient.invalidateQueries({ queryKey: ['chat', 'messages'] });
  };

  // Gọi thoại/video chỉ trong cuộc 1-1; cần cả chat:create (đã đặt mã chat) và chat:call
  const canCall = can('chat:call') && can('chat:create');
  const callState = useCall({
    meId,
    resolvePeer: (id) => {
      const peer = conversations.find((c) => c.id === id && c.kind === 'direct')?.peer;
      return peer ? { id: peer.id, name: peer.fullName || 'Người dùng', avatar: peer.avatar ?? undefined } : null;
    },
    // Người gọi ghi lại cuộc gọi như một tin thường (mã hóa như mọi tin); lỗi ghi thì bỏ qua, không ảnh hưởng cuộc gọi
    onFinished: (conversationId: number, meta: ChatCallMeta) => {
      const conv = queryClient.getQueryData<ChatConversationView[]>(CONVERSATIONS_KEY)?.find((c) => c.id === conversationId);
      if (!conv?.wrappedConvKey) return;
      const text = callMessageText(meta);
      void encryptForSend(conv, meId, text)
        .then((payload) => sendChatMessage(conversationId, payload))
        .then((saved) => applyMessage(queryClient, conv, withCall({ ...saved, text }), meId, openIdRef.current === conversationId))
        .catch(() => undefined);
    },
  });

  useChatSocket(
    true,
    (event: ChatSocketEvent) => {
      if (event.type === 'call') {
        if (canCall) void callState.handleSignal(event);
        return;
      }
      if (event.type === 'conversation') {
        refreshAll();
        return;
      }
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
    },
    refreshAll,
  );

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

  const updateGroup = async (data: { name?: string }, avatar?: File) => {
    if (!selected) return;
    const view = await toConversationView(await updateChatGroup(selected.id, data, avatar));
    queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => list.map((c) => (c.id === view.id ? view : c)));
  };

  const runConfirm = async () => {
    if (!selected || !confirm) return;
    setConfirmPending(true);
    setConfirmError('');
    try {
      if (confirm.kind === 'remove') {
        const view = await toConversationView(await removeChatGroupMember(selected.id, confirm.member.id));
        queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => list.map((c) => (c.id === view.id ? view : c)));
      } else if (confirm.kind === 'revoke') {
        await revokeChatGuest(selected.id, confirm.guest.id);
        refreshAll();
      } else {
        await leaveChatGroup(selected.id);
        queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list = []) => list.filter((c) => c.id !== selected.id));
        setSelectedId(null);
        setInfoOpen(false);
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

  const isGroup = selected?.kind === 'group';
  const isGuestRoom = selected?.kind === 'guest';
  const canInvite = can('chat:invite_guest') && !!selected?.wrappedConvKey;
  const canAdd = can('chat:create_group') && can('chat:create') && !!selected?.wrappedConvKey;
  const showInfo = !!selected && infoOpen;
  const openInvite = () => {
    if (narrow) setInfoOpen(false);
    setGuestLink(null);
    setPanel('invite');
  };
  const openAdd = () => {
    if (narrow) setInfoOpen(false); // màn hẹp: panel là drawer, chỉ một ngăn kéo con mở một lúc
    setPanel('add');
  };
  // Chỉ người tạo nhóm, có quyền tạo nhóm, mới bớt được người; ai cũng rời nhóm được
  const canRemove = can('chat:create_group') && selected?.createdBy === meId;
  const infoProps = selected
    ? {
        conversation: selected,
        meId,
        me: meUser,
        onAdd: canAdd ? openAdd : undefined,
        onRename: canRemove ? (name: string) => updateGroup({ name }) : undefined,
        onChangeAvatar: canRemove ? (file: File) => updateGroup({}, file) : undefined,
        onRemove: canRemove ? (member: { id: string; name: string }) => setConfirm({ kind: 'remove', member }) : undefined,
        onLeave: () => setConfirm({ kind: 'leave' }),
      }
    : null;

  const guestProps = selected
    ? {
        conversation: selected,
        meId,
        me: meUser,
        onInvite: canInvite ? openInvite : undefined,
        onRelink: canInvite ? (guest: ChatGuest) => void relinkGuest(guest).catch(() => undefined) : undefined,
        onRevoke: canInvite ? (guest: ChatGuest) => setConfirm({ kind: 'revoke', guest }) : undefined,
        onAdd: canAdd ? openAdd : undefined,
        onRemove: canRemove ? (member: { id: string; name: string }) => setConfirm({ kind: 'remove', member }) : undefined,
        onLeave: () => setConfirm({ kind: 'leave' }),
      }
    : null;

  const infoLabel = isGuestRoom ? 'Thông tin phòng khách' : isGroup ? 'Thông tin nhóm' : 'Thông tin cuộc trò chuyện';
  const infoBody = !selected ? null : isGuestRoom ? (
    <GuestRoomPanel {...guestProps!} />
  ) : isGroup ? (
    <GroupInfoPanel {...infoProps!} />
  ) : (
    <DirectInfoPanel conversation={selected} online={!!selected.peer && onlineIds.has(selected.peer.id)} />
  );

  return (
    <div className="flex h-full md:gap-3 md:bg-slate-100 md:p-3">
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
          {can('chat:create') && (
            <IconAction label="Cuộc trò chuyện mới" onClick={() => setPanel('chat')}>
              <Plus size={20} />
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
            onlineIds={onlineIds}
            onBack={() => setSelectedId(null)}
            onCall={canCall && selected.kind === 'direct' && selected.wrappedConvKey && !callState.call ? (video) => void callState.start(selected.id, video) : undefined}
            infoOpen={showInfo}
            onToggleInfo={() => setInfoOpen((open) => !open)}
          />
        ) : (
          <div className="m-auto flex max-w-xs flex-col items-center gap-2 p-4 text-center">
            <MessageCircle size={32} className="text-slate-400" aria-hidden />
            <p className="text-sm font-medium text-slate-900">Chọn một cuộc trò chuyện để bắt đầu</p>
            <p className="text-sm text-slate-600">Tin nhắn được mã hóa, chỉ người trong cuộc đọc được.</p>
          </div>
        )}
      </section>

      {showInfo && selected && !narrow && (
        <aside aria-label={infoLabel} className="hidden w-80 flex-none flex-col overflow-y-auto bg-white lg:flex lg:rounded-block">
          {infoBody}
        </aside>
      )}
      {selected && narrow && (
        <Drawer isOpen={showInfo} onClose={() => setInfoOpen(false)} label={infoLabel}>
          <DrawerHeader compact title={infoLabel} onClose={() => setInfoOpen(false)} />
          <DrawerBody>{infoBody}</DrawerBody>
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
        title={confirm?.kind === 'leave' ? (isGuestRoom ? 'Rời phòng' : 'Rời nhóm') : confirm?.kind === 'revoke' ? 'Thu hồi khách' : 'Bớt thành viên'}
        pending={confirmPending}
        confirmLabel={confirm?.kind === 'leave' ? (isGuestRoom ? 'Rời phòng' : 'Rời nhóm') : confirm?.kind === 'revoke' ? 'Thu hồi' : isGuestRoom ? 'Bớt khỏi phòng' : 'Bớt khỏi nhóm'}
        warning=""
        onClose={() => {
          setConfirm(null);
          setConfirmError('');
        }}
        onConfirm={runConfirm}
      >
        {confirm?.kind === 'leave' ? (
          <>Bạn sẽ rời <strong>{selected?.name}</strong> và không đọc hay nhắn được trong {isGuestRoom ? 'phòng' : 'nhóm'} nữa.</>
        ) : confirm?.kind === 'revoke' ? (
          <><strong>{confirm.guest.displayName}</strong> sẽ bị đăng xuất và link cũ hết hiệu lực. Tin đã gửi vẫn giữ trong phòng.</>
        ) : (
          <><strong>{confirm?.member.name}</strong> sẽ không còn thấy {isGuestRoom ? 'phòng' : 'nhóm'} và tin mới. Tin đã gửi vẫn giữ nguyên.</>
        )}
        {confirmError && <span role="alert" className="mt-2 block text-red-600">{confirmError}</span>}
      </ConfirmDelete>
      {callState.call && (
        <CallOverlay
          call={callState.call}
          localStream={callState.localStream}
          remoteStream={callState.remoteStream}
          micOn={callState.micOn}
          camOn={callState.camOn}
          onAccept={() => void callState.accept()}
          onReject={callState.reject}
          onHangup={callState.hangup}
          onToggleMic={callState.toggleMic}
          onToggleCam={callState.toggleCam}
        />
      )}
      {callState.error && (
        <div role="alert" className="fixed inset-x-3 top-3 z-[310] mx-auto flex max-w-md items-start gap-2 rounded-block bg-red-600 px-4 py-3 text-sm text-white shadow-lg">
          <span className="min-w-0 flex-1">{callState.error}</span>
          <button type="button" onClick={callState.clearError} className="flex-none font-medium underline">
            Đóng
          </button>
        </div>
      )}
      <NewChatDrawer isOpen={panel === 'chat'} onClose={() => setPanel(null)} onPick={startWith} />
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
