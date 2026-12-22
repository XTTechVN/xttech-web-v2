'use client';

import { useQuery } from '@tanstack/react-query';
import { getChatMessageEdits } from '@/actions/chat';
import { Drawer, DrawerBody, DrawerHeader, TabState } from '@/components-remake';
import { dayLabel, timeOfDay } from '@/utils/chat-format';
import type { ChatConversationView, ChatMessageView } from '@/types';
import { decryptEdit } from '@/utils/chat-decrypt';

interface Props {
  conversation?: ChatConversationView;
  /** Tin đang xem lịch sử sửa; rỗng thì đóng */
  message: ChatMessageView | null;
  onClose: () => void;
  /** Phía khách tự tải và giải mã bằng phiên khách; không truyền thì dùng API thành viên */
  load?: (message: ChatMessageView) => Promise<{ at: string; text: string | null }[]>;
}

const stamp = (iso: string) => `${timeOfDay(iso)} ${dayLabel(iso)}`;

// Lịch sử sửa của một tin: bản hiện tại trước, các bản cũ sau (giải mã ở máy, máy chủ chỉ giữ bản mã)
export function MessageHistoryDrawer({ conversation, message, onClose, load }: Props) {
  const query = useQuery({
    queryKey: ['chat', 'edits', message?.id, message?.editedAt],
    enabled: !!message,
    queryFn: async () => {
      if (load) return load(message!);
      const edits = await getChatMessageEdits(conversation!.id, message!.id);
      return Promise.all(edits.map(async (e) => ({ at: e.createdAt, text: await decryptEdit(conversation!, message!, e) })));
    },
  });
  const old = (query.data ?? []).slice().reverse();
  return (
    <Drawer isOpen={!!message} onClose={onClose} label="Lịch sử chỉnh sửa">
      <DrawerHeader compact title="Lịch sử chỉnh sửa" onClose={onClose} />
      <DrawerBody>
        <TabState loading={query.isLoading} error={query.isError} onRetry={() => query.refetch()} empty={false} emptyText="">
          <ol className="flex flex-col gap-3">
            <li className="rounded-block border border-primary/30 bg-primary/5 p-3">
              <p className="text-xs font-medium text-primary">Hiện tại{message?.editedAt ? ` · sửa lúc ${stamp(message.editedAt)}` : ''}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900 [overflow-wrap:anywhere]">{message?.text}</p>
            </li>
            {old.map((v, i) => (
              <li key={v.at} className="rounded-block border border-slate-200 p-3">
                <p className="text-xs text-slate-500">
                  {i === old.length - 1 ? 'Bản gốc' : 'Bản cũ'} · thay lúc {stamp(v.at)}
                </p>
                <p className={v.text === null ? 'mt-1 text-sm italic text-slate-500' : 'mt-1 whitespace-pre-wrap text-sm text-slate-900 [overflow-wrap:anywhere]'}>
                  {v.text ?? 'Không đọc được bản này'}
                </p>
              </li>
            ))}
          </ol>
        </TabState>
      </DrawerBody>
    </Drawer>
  );
}
