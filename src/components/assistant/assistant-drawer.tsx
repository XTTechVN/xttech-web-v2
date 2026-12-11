'use client';

import { useState } from 'react';
import { History, MessageSquare, SquarePen } from 'lucide-react';
import { Drawer, DrawerHeader, IconAction } from '@/components-remake';
import { ApexBadge, ApexMark } from './apex-mark';
import { AssistantComposer } from './assistant-composer';
import { ASSISTANT_NAME, ASSISTANT_PRIVACY_STORAGE_KEY } from '@/config/assistant';
import { useAssistantChat } from '@/hooks/use-assistant-chat';
import type { AssistantStatus } from '@/types';
import { ConversationHistory } from './conversation-history';
import { MessageList } from './message-list';
import { PrivacyNotice } from './privacy-notice';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  status: AssistantStatus;
  userKey: string;
}

const readConsent = (key: string) => {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};

const disabledReasonOf = ({ available, limits }: AssistantStatus) => {
  if (!available) return 'Trợ lý chưa được cấu hình, vui lòng báo quản trị.';
  if (limits.remainingToday <= 0) return 'Bạn đã dùng hết số tin hôm nay.';
  return '';
};

// Giữ nguyên trên cây sau khi đóng để cuộc trò chuyện và luồng đang chạy không mất
export function AssistantDrawer({ isOpen, onClose, status, userKey }: Props) {
  const chat = useAssistantChat();
  const [showHistory, setShowHistory] = useState(false);
  const consentKey = `${ASSISTANT_PRIVACY_STORAGE_KEY}:${userKey}`;
  const [consented, setConsented] = useState(() => readConsent(consentKey));
  const blockedReason = disabledReasonOf(status);
  const canSend = !blockedReason && !chat.isLoading && !chat.loadFailed;
  const { limits } = status;

  const close = () => {
    setShowHistory(false);
    onClose();
  };

  const accept = () => {
    try {
      localStorage.setItem(consentKey, '1');
    } catch {
      // trình duyệt chặn lưu trữ: lần mở sau sẽ hỏi lại
    }
    setConsented(true);
  };

  return (
    <Drawer isOpen={isOpen} onClose={close} label={ASSISTANT_NAME}>
      <DrawerHeader
        compact
        media={showHistory ? <ApexMark /> : undefined}
        title={showHistory ? 'Lịch sử trò chuyện' : <ApexBadge />}
        onClose={close}
        actions={
          consented && (
            <>
              <IconAction
                label="Cuộc trò chuyện mới"
                onClick={() => {
                  chat.newConversation();
                  setShowHistory(false);
                }}
              >
                <SquarePen size={18} />
              </IconAction>
              <IconAction label={showHistory ? 'Quay lại trò chuyện' : 'Lịch sử trò chuyện'} onClick={() => setShowHistory((v) => !v)}>
                {showHistory ? <MessageSquare size={18} /> : <History size={18} />}
              </IconAction>
            </>
          )
        }
      />

      {!consented ? (
        <PrivacyNotice onAccept={accept} />
      ) : showHistory ? (
        <ConversationHistory
          userKey={userKey}
          currentId={chat.conversationId}
          onOpen={(id) => {
            // Đang xem đúng cuộc này thì chỉ quay lại, không cắt luồng đang chạy
            if (id !== chat.conversationId) chat.openConversation(id);
            setShowHistory(false);
          }}
          onDeleted={(id) => id === chat.conversationId && chat.newConversation()}
        />
      ) : (
        <>
          <MessageList
            chat={chat}
            capabilities={status.capabilities}
            canSend={canSend}
            onPick={(text) => void chat.send(text).catch(() => undefined)}
            onNavigate={close}
          />
          <p className="flex-none border-t border-slate-100 px-3 pt-1.5 text-xs text-slate-500">
            Còn <span className="tabular-nums">{limits.remainingToday}/{limits.perDay}</span> tin hôm nay
            {limits.minuteResetsInSeconds !== null && `. Đã đạt ${limits.perMinute} tin/phút, hãy chờ một chút`}
          </p>
          <AssistantComposer
            disabled={!canSend}
            disabledReason={blockedReason}
            error={chat.sendError}
            onSend={chat.send}
            streaming={chat.isStreaming}
            onStop={chat.stop}
          />
        </>
      )}
    </Drawer>
  );
}
