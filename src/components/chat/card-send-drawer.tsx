'use client';

import type { AssistantCard } from '@/types';
import { richOfCard } from '@/utils/chat-cards';
import type { ForwardableMessage } from '@/utils/chat-forward';
import { itemLabel, projectLabel } from '@/utils/chat-rich';
import { ForwardDrawer } from './forward-drawer';
import { useChatPickerGate } from './use-chat-picker-gate';

/** Thẻ chưa gửi, dựng thành dạng tin để đi chung đường chuyển tiếp */
const messageOf = (card: AssistantCard): ForwardableMessage => {
  const { project, item } = richOfCard(card);
  return { id: 0, text: item ? itemLabel(item) : project ? projectLabel(project) : '', attachmentId: null, project, item };
};

interface Props {
  card: AssistantCard;
  onClose: () => void;
  onSent: () => void;
}

/** Gửi một thẻ từ cửa sổ trợ lý riêng vào cuộc trò chuyện; chưa mở khóa chat thì hỏi mã ngay trong ngăn kéo */
export function CardSendDrawer({ card, onClose, onSent }: Props) {
  const { meId, conversations, gate } = useChatPickerGate();

  return (
    <ForwardDrawer
      messages={[messageOf(card)]}
      conversations={conversations}
      meId={meId}
      onClose={onClose}
      onDone={onSent}
      title="Gửi vào cuộc trò chuyện"
      notice="Mọi người trong cuộc trò chuyện được chọn sẽ thấy nội dung thẻ."
      gate={gate}
    />
  );
}
