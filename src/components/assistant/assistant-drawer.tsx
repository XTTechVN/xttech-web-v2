'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { History, MessageSquare, SquarePen } from 'lucide-react';
import { Drawer, DrawerHeader, IconAction } from '@/components-remake';
import { closeLayerThenGo } from '@/components-remake/layers';
import { ApexBadge, ApexMark } from './apex-mark';
import { AssistantComposer } from './assistant-composer';
import { apexContinueMessage, ASSISTANT_NAME, ASSISTANT_PRIVACY_STORAGE_KEY } from '@/config/assistant';
import { useAssistantAttachments } from '@/hooks/use-assistant-attachments';
import { useAssistantChat } from '@/hooks/use-assistant-chat';
import { useAssistantThinking } from '@/hooks/use-assistant-thinking';
import { useDrawingReader } from '@/hooks/use-drawing-reader';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useGuideStore } from '@/stores/useGuideStore';
import { useStudioBridge } from '@/stores/useStudioBridge';
import { markContinued, wasContinued } from '@/utils/apex-continuation';
import { safeAppPath } from '@/utils/assistant';
import type { AssistantDraft, AssistantStatus } from '@/types';
import { ConversationHistory } from './conversation-history';
import { GuidePanel, GuideRunner } from './guide';
import { MessageList } from './message-list';
import { PrivacyNotice } from './privacy-notice';
import { QuotaRing } from './quota-ring';
import { StudioPanel } from './studio-panel';

interface Props {
  isOpen: boolean;
  onOpen: () => void;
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
export function AssistantDrawer({ isOpen, onOpen, onClose, status, userKey }: Props) {
  const thinking = useAssistantThinking(userKey, status);
  // Hai việc dưới cần cả `chat` lẫn `drawing` nên nối qua ref
  const followUpRef = useRef<{ project: (projectId: number) => void; draft: (draft: AssistantDraft) => void }>({
    project: () => undefined,
    draft: () => undefined,
  });
  const chat = useAssistantChat(thinking.requested, {
    onProject: (project) => project.readDrawing && followUpRef.current.project(project.projectId),
    onDraftConfirmed: (draft) => followUpRef.current.draft(draft),
  });
  const studioOpen = useStudioBridge((s) => !!s.host);
  const studioPanel = useStudioBridge((s) => s.panelOpen) && studioOpen;
  const closeStudioPanel = useCallback(() => useStudioBridge.getState().setPanelOpen(false), []);
  const continuingRef = useRef(new Set<string>());
  const [showHistory, setShowHistory] = useState(false);
  const consentKey = `${ASSISTANT_PRIVACY_STORAGE_KEY}:${userKey}`;
  const [consented, setConsented] = useState(() => readConsent(consentKey));
  const blockedReason = disabledReasonOf(status);
  const canSend = !blockedReason && !chat.isLoading && !chat.loadFailed;
  const { limits } = status;
  // Chữ đang soạn và tệp đính kèm giữ ở đây để không mất khi đổi giữa khung lớn và khung nhỏ
  const [text, setText] = useState('');
  const files = useAssistantAttachments();
  const drawing = useDrawingReader(files, status.capabilities.some((c) => c.key === 'create_project_doors_from_drawing'));

  /** Thẻ tạo dự án vừa xác nhận: gửi tiếp việc còn lại, mỗi thẻ một lần */
  const continueDraft = async (draft: AssistantDraft) => {
    const projectId = Number(draft.result?.resourceId);
    if (!draft.continuation || !projectId || wasContinued(draft.id) || continuingRef.current.has(draft.id)) return;
    continuingRef.current.add(draft.id);
    try {
      if (draft.continuation === 'create_doors') {
        const name = draft.fields.find((field) => field.key === 'projectName')?.value ?? '';
        // Mã tin = mã thẻ: gửi lại cùng thẻ thì máy chủ nhận ra
        await chat.send(apexContinueMessage(name), [], { projectId, continueDraftId: draft.id, clientMessageId: draft.id });
        markContinued(draft.id);
      } else if (await drawing.readWaiting(projectId, chat.send)) {
        markContinued(draft.id);
      }
    } catch {
      // lỗi đã hiện ở khung soạn, nút "Tạo cửa tiếp" còn trên thẻ
    } finally {
      continuingRef.current.delete(draft.id);
    }
  };

  useEffect(() => {
    followUpRef.current = {
      project: (projectId) => void drawing.readInto(projectId, '', [], chat.send),
      draft: (draft) => void continueDraft(draft),
    };
  });

  // Đang được hướng dẫn (chỉ từ 768px): khung lớn nhường chỗ cho khung nhỏ, `isOpen` là mở rộng hay thu gọn
  const hasTour = useGuideStore((s) => !!s.tour);
  const run = useGuideStore((s) => s.run);
  const isNarrow = useMediaQuery({ breakpoint: '767px' });
  const guiding = hasTour && isNarrow === false;
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    // Hết kịch bản (xong hoặc thoát) thì không bật khung lớn lên che trang
    const unsubscribe = useGuideStore.subscribe((now, before) => {
      if (before.tour && !now.tour) onCloseRef.current();
    });
    // Rời khu vực (sidebar), đổi tài khoản hoặc mất quyền dùng trợ lý
    return () => {
      unsubscribe();
      useGuideStore.getState().stop();
    };
  }, []);

  const close = () => {
    setShowHistory(false);
    onClose();
  };

  const router = useRouter();
  // Một chỗ cho mọi link trong khung trợ lý (thẻ, bảng, câu trả lời): chuyển trang sau khi drawer đã đóng xong
  const followLink = (event: React.MouseEvent) => {
    if (studioPanel) {
      // Chuyển trang sẽ mất bản đang vẽ: mở ở thẻ mới
      const link = (event.target as Element).closest('a')?.getAttribute('href') ?? '';
      if (safeAppPath(link)) {
        event.preventDefault();
        window.open(link, '_blank', 'noopener');
      }
      return;
    }
    const href = (event.target as Element).closest('a')?.getAttribute('href') ?? '';
    const path = safeAppPath(href);
    if (!path || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); // `Link` thấy đã chặn thì không tự chuyển
    closeLayerThenGo(close, () => router.push(path));
  };

  const accept = () => {
    try {
      localStorage.setItem(consentKey, '1');
    } catch {
      // trình duyệt chặn lưu trữ: lần mở sau sẽ hỏi lại
    }
    setConsented(true);
  };

  const conversation = (
    <div className="contents" onClickCapture={followLink}>
      <MessageList
        chat={chat}
        capabilities={status.capabilities}
        canSend={canSend}
        onPick={(value) => void chat.send(value, [], drawing.waitingExtra()).catch(() => undefined)}
        onNavigate={studioPanel ? () => undefined : close}
        onContinueDraft={(draft) => void continueDraft(draft)}
      />
      <AssistantComposer
        draft={{ text, setText, files, drawing }}
        disabled={!canSend}
        disabledReason={blockedReason}
        error={chat.sendError}
        onSend={chat.send}
        streaming={chat.isStreaming}
        onStop={chat.stop}
        thinking={thinking}
        quota={<QuotaRing limits={limits} />}
      />
    </div>
  );

  return (
    <>
      <Drawer isOpen={isOpen && !guiding && !studioPanel} onClose={close} label={ASSISTANT_NAME}>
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
          conversation
        )}
      </Drawer>

      {studioPanel && !guiding && (
        <StudioPanel onClose={closeStudioPanel}>
          {consented ? conversation : <PrivacyNotice onAccept={accept} />}
        </StudioPanel>
      )}

      {guiding && (
        <>
          <GuideRunner key={run} />
          <GuidePanel expanded={isOpen} onExpand={onOpen} onCollapse={close}>
            {conversation}
          </GuidePanel>
        </>
      )}
    </>
  );
}
