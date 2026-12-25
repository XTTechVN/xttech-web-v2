// Nối tính năng gọi @APEX vào một cuộc trò chuyện: điều kiện bật, hỏi đồng ý chính sách, chạy lượt sau khi gửi tin gọi, gọi lại
import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { sendChatMessage } from '@/actions/chat';
import { APEX_FORMER_MEMBER, ASSISTANT_PRIVACY_STORAGE_KEY } from '@/config/assistant';
import { ASSISTANT_STATUS_KEY, useAssistantStatus } from '@/hooks/use-assistant-status';
import { useCan } from '@/hooks/use-can';
import { useApexCallStore } from '@/stores/useApexCallStore';
import { hasApexToken } from '@/utils/chat-apex';
import { cardSendKey, richOfCard } from '@/utils/chat-cards';
import { applyMessage } from '@/utils/chat-cache';
import { encryptForSend } from '@/utils/chat-decrypt';
import { richMessageText, withRich } from '@/utils/chat-rich';
import type { AssistantCard, ChatConversationView, ChatMessageView, ChatRich } from '@/types';

/** Những gì bong bóng tin cần để hiện tin gọi và câu trả lời APEX */
export interface ApexBubbleContext {
  meId: string;
  /** "Bạn", tên thành viên, hoặc "một thành viên cũ" khi người gọi đã rời nhóm */
  callerName: (callerId: string) => string;
  /** Gọi lại bằng một tin gọi mới cùng nội dung; không có khi người xem không gọi được APEX ở cuộc này */
  onRecall?: (message: ChatMessageView) => void;
  isGroup: boolean;
  /** Gửi thẻ xem trước thành một tin của người gọi; không có khi không được nhắn ở cuộc này */
  onSendCard?: (replyMessageId: number, card: AssistantCard) => void;
}

interface Options {
  conversation: ChatConversationView;
  meId: string;
  canSend: boolean;
  readable: boolean;
  /** Báo lỗi ở dòng lỗi của ô nhập */
  onNotice: (message: string) => void;
}

const readConsent = (key: string) => {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};

export function useApex({ conversation, meId, canSend, readable, onNotice }: Options) {
  const queryClient = useQueryClient();
  const { status, userKey } = useAssistantStatus();
  const { can } = useCan();
  const start = useApexCallStore((s) => s.start);
  const [consentOpen, setConsentOpen] = useState(false);
  const consentKey = `${ASSISTANT_PRIVACY_STORAGE_KEY}:${userKey}`;
  // Có `assistant:use` + doanh nghiệp đã bật (status), có `chat:create`, cuộc 1-1 hoặc nhóm, đọc được khóa
  const enabled = !!status && can('chat:create') && canSend && readable && (conversation.kind === 'direct' || conversation.kind === 'group');

  const names = useMemo(
    () =>
      new Map([
        ...conversation.members.map((m) => [m.id, m.fullName || 'Người dùng'] as const),
        ...(conversation.peer ? [[conversation.peer.id, conversation.peer.fullName || 'Người dùng'] as const] : []),
      ]),
    [conversation.members, conversation.peer],
  );
  const callerName = useCallback((callerId: string) => (callerId === meId ? 'Bạn' : (names.get(callerId) ?? APEX_FORMER_MEMBER)), [meId, names]);

  const launch = (call: ChatMessageView) => {
    start({ conversation, meId, call, onSettled: () => void queryClient.invalidateQueries({ queryKey: [ASSISTANT_STATUS_KEY] }) }).catch(
      (error: Error) => error.message && onNotice(error.message),
    );
  };

  /** Bọc hàm gửi tin: tin có `@APEX` thì hỏi đồng ý lần đầu (ném lỗi để ô nhập giữ nội dung), gửi xong thì chạy lượt */
  const wrapSend =
    (send: (text: string, rich: ChatRich) => Promise<ChatMessageView>) =>
    async (text: string, rich: ChatRich): Promise<void> => {
      const calling = enabled && hasApexToken(text);
      if (calling && !readConsent(consentKey)) {
        setConsentOpen(true);
        throw new Error('consent');
      }
      const saved = await send(text, rich);
      if (calling) launch(saved);
    };

  const recall = async (message: ChatMessageView) => {
    if (!message.text || !hasApexToken(message.text)) return;
    if (!readConsent(consentKey)) {
      setConsentOpen(true);
      return;
    }
    try {
      // Giữ tin được trả lời: lượt gọi lại vẫn đọc tệp của tin đó
      const full = richMessageText(message.text, { mentions: message.mentions, reply: message.reply ?? undefined, preview: message.preview });
      const saved = await sendChatMessage(conversation.id, await encryptForSend(conversation, meId, full));
      const view = withRich({ ...saved, text: full });
      applyMessage(queryClient, conversation, view, meId, true);
      launch(view);
    } catch {
      onNotice('Gửi lỗi, thử gọi lại sau.');
    }
  };

  const sendCard = async (replyMessageId: number, card: AssistantCard) => {
    const { sentCards, setCardState } = useApexCallStore.getState();
    const key = cardSendKey(replyMessageId, card.id);
    if (sentCards[key]) return;
    setCardState(key, 'sending');
    try {
      // Chữ rỗng như khi đính kèm tay: khung chat tự lấy nhãn của thẻ để xem trước
      const full = richMessageText('', richOfCard(card));
      const saved = await sendChatMessage(conversation.id, await encryptForSend(conversation, meId, full));
      applyMessage(queryClient, conversation, withRich({ ...saved, text: full }), meId, true);
      setCardState(key, 'sent');
    } catch {
      setCardState(key, null);
      onNotice('Gửi thẻ lỗi, bấm gửi để thử lại.');
    }
  };

  const accept = () => {
    try {
      localStorage.setItem(consentKey, '1');
    } catch {
      // trình duyệt chặn lưu trữ: lần sau sẽ hỏi lại
    }
    setConsentOpen(false);
    onNotice('Đã đồng ý. Bấm Gửi để gọi APEX.');
  };

  const canPost = can('chat:create') && canSend && readable && conversation.kind !== 'guest';
  const bubble: ApexBubbleContext = {
    meId,
    callerName,
    onRecall: enabled ? (message) => void recall(message) : undefined,
    isGroup: conversation.kind === 'group',
    onSendCard: canPost ? (replyMessageId, card) => void sendCard(replyMessageId, card) : undefined,
  };

  return {
    enabled,
    wrapSend,
    bubble,
    consent: { isOpen: consentOpen, onAccept: accept, onClose: () => setConsentOpen(false) },
  };
}
