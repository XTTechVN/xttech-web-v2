'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, ImageIcon, Video } from 'lucide-react';
import toast from 'react-hot-toast';
import { Drawer, DrawerBody, DrawerHeader } from '@/components-remake';
import { closeLayerThenGo } from '@/components-remake/layers';
import { useShareHandoffStore } from '@/stores/useShareHandoffStore';
import { formatFileSize, isImageMime, isVideoMime } from '@/utils/chat-file';
import { closeHistoryLayers, openHistoryLayer } from '@/utils/history-layer';
import { NativeShare } from '@/utils/native-share';
import type { ChatConversationView, ShareBatch, SharedFile } from '@/types';
import { ConversationOptionList } from '../conversation-option-list';
import { useChatPickerGate } from '../use-chat-picker-gate';

const TITLE = 'Chọn cuộc trò chuyện để gửi';

interface Props {
  batch: ShareBatch;
  isOpen: boolean;
  /** Đóng ngăn và bỏ tệp chờ (cả khi đã giao tệp cho ô soạn) */
  onClose: () => void;
}

/** Ngăn hiện khi app khác chia sẻ tệp vào XTTech: chọn một cuộc, tệp nằm ở ô soạn, người dùng tự bấm Gửi */
export function ShareTargetDrawer({ batch, isOpen, onClose }: Props) {
  // Đóng ngăn giữa chừng thì ngừng đọc tệp và không chuyển trang
  const controllerRef = useRef<AbortController | null>(null);
  const close = () => {
    controllerRef.current?.abort();
    onClose();
  };
  return (
    <Drawer isOpen={isOpen} onClose={close} label={TITLE}>
      <DrawerHeader compact title={TITLE} onClose={close} />
      <DrawerBody>
        <ShareTargetBody batch={batch} controllerRef={controllerRef} onDone={onClose} />
      </DrawerBody>
    </Drawer>
  );
}

function FileIcon({ file }: { file: SharedFile }) {
  const Icon = isImageMime(file.mimeType) ? ImageIcon : isVideoMime(file.mimeType) ? Video : FileText;
  return <Icon size={16} aria-hidden className="flex-none text-primary" />;
}

/** Mở cuộc trò chuyện đích; đang ở trang Tin nhắn thì đổi tại chỗ (đóng ngăn thông tin trước) */
function openConversation(id: number, push: (href: string) => void) {
  if (window.location.pathname !== '/chat') return push(`/chat?c=${id}`);
  const swap = () => openHistoryLayer('c', String(id), { replace: new URLSearchParams(window.location.search).has('c') });
  if (closeHistoryLayers('info')) window.addEventListener('popstate', () => setTimeout(swap, 0), { once: true });
  else swap();
}

interface BodyProps {
  batch: ShareBatch;
  controllerRef: React.RefObject<AbortController | null>;
  onDone: () => void;
}

function ShareTargetBody({ batch, controllerRef, onDone }: BodyProps) {
  const router = useRouter();
  const { conversations, gate } = useChatPickerGate();
  const [search, setSearch] = useState('');
  const [reading, setReading] = useState<{ conversationId: number; index: number } | null>(null);
  // Phòng khách được phép (có nhãn "Có khách"); cuộc đã đặt lại mã thì không mã hóa được nên bỏ
  const options = conversations.filter((c) => !!c.wrappedConvKey);

  const pick = async (conversation: ChatConversationView) => {
    if (reading) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    const files: File[] = [];
    for (const [index, shared] of batch.files.entries()) {
      setReading({ conversationId: conversation.id, index });
      try {
        files.push(await NativeShare.readFile(shared, controller.signal));
      } catch {
        // Bỏ tệp hỏng, đọc tiếp phần còn lại
      }
      if (controller.signal.aborted) return;
    }
    if (files.length === 0) {
      toast.error('Không đọc được tệp đã chia sẻ. Hãy chia sẻ lại.');
      return onDone();
    }
    if (files.length < batch.files.length) toast.error(`Không đọc được ${batch.files.length - files.length} tệp nên đã bỏ qua.`);
    useShareHandoffStore.getState().put(conversation.id, files);
    closeLayerThenGo(onDone, () => openConversation(conversation.id, router.push));
  };

  return (
    <div className="flex flex-col gap-3 pt-3">
      <ul aria-label="Tệp được chia sẻ" className="flex flex-col gap-1 rounded-control bg-slate-100 px-3 py-2">
        {batch.files.map((file) => (
          <li key={file.path} className="flex items-center gap-2 text-sm text-slate-700">
            <FileIcon file={file} />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <span className="flex-none text-xs tabular-nums text-slate-500">{formatFileSize(file.size)}</span>
          </li>
        ))}
      </ul>
      {gate ?? (
        <>
          <p role="status" className="text-xs text-slate-500">
            {reading ? `Đang đọc tệp ${reading.index + 1}/${batch.files.length}...` : 'Chọn nơi gửi. Tệp nằm ở ô soạn, bạn bấm Gửi thì mới gửi đi.'}
          </p>
          <ConversationOptionList
            conversations={options}
            search={search}
            onSearch={setSearch}
            onPick={(c) => void pick(c)}
            disabled={!!reading}
            loadingId={reading?.conversationId}
          />
        </>
      )}
    </div>
  );
}
