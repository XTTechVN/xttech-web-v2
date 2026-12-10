'use client';

import { useState } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { Button, ConfirmDelete, DrawerBody, IconAction, TabState } from '@/components-remake';
import { deleteAssistantConversation, getAssistantConversations } from '@/actions/assistant';
import { ASSISTANT_CONVERSATIONS_KEY } from '@/hooks/use-assistant-chat';
import { showErrorToast } from '@/utils/error';
import { cn } from '@/utils/cn';
import type { AssistantConversationSummary } from '@/types';

const PAGE_SIZE = 20;
const FALLBACK_TITLE = 'Cuộc trò chuyện không tên';

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

interface Props {
  userKey: string;
  currentId: string | null;
  onOpen: (id: string) => void;
  onDeleted: (id: string) => void;
}

export function ConversationHistory({ userKey, currentId, onOpen, onDeleted }: Props) {
  const queryClient = useQueryClient();
  const [removing, setRemoving] = useState<AssistantConversationSummary | null>(null);

  const query = useInfiniteQuery({
    queryKey: [ASSISTANT_CONVERSATIONS_KEY, userKey],
    queryFn: ({ pageParam }) => getAssistantConversations({ limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.meta.next ? last.meta.offset + last.meta.limit : undefined),
    staleTime: 0,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  const remove = useMutation({
    mutationFn: (id: string) => deleteAssistantConversation(id),
    onSuccess: (_, id) => {
      setRemoving(null);
      onDeleted(id);
      void queryClient.invalidateQueries({ queryKey: [ASSISTANT_CONVERSATIONS_KEY] });
    },
    onError: (error) => showErrorToast(error, 'Không xóa được cuộc trò chuyện.'),
  });

  return (
    <DrawerBody>
      <div className="flex flex-col gap-2 pt-3">
        <TabState
          loading={query.isPending}
          error={query.isError && items.length === 0}
          onRetry={() => void query.refetch()}
          empty={items.length === 0}
          emptyText="Chưa có cuộc trò chuyện nào."
        >
          {items.map((item) => (
            <div
              key={item.id}
              className={cn(
                'flex items-center gap-1 rounded-block border border-slate-200/80 bg-white pr-1',
                item.id === currentId && 'border-primary/40 bg-primary/5',
              )}
            >
              <button type="button" onClick={() => onOpen(item.id)} className="min-h-11 min-w-0 flex-1 cursor-pointer px-3 py-2 text-left">
                <span className="block truncate text-sm font-medium text-slate-900">{item.title || FALLBACK_TITLE}</span>
                <span className="block text-xs tabular-nums text-slate-500">{formatTime(item.lastMessageAt ?? item.createdAt)}</span>
              </button>
              <IconAction label="Xóa cuộc trò chuyện" danger onClick={() => setRemoving(item)}>
                <Trash2 size={16} />
              </IconAction>
            </div>
          ))}
          {query.hasNextPage && (
            <Button variant="outline" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
              Xem thêm
            </Button>
          )}
        </TabState>
      </div>
      <ConfirmDelete
        isOpen={!!removing}
        title="Xóa cuộc trò chuyện"
        pending={remove.isPending}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing.id)}
      >
        Xóa <strong>{removing?.title || FALLBACK_TITLE}</strong> cùng toàn bộ nội dung và các bản nháp chưa gửi.
      </ConfirmDelete>
    </DrawerBody>
  );
}
