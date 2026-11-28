'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { ConfirmDelete, DrawerSection, IconAction, TabState } from '@/components-remake';
import { deleteNewsComment, getAdminNewsComments } from '@/actions';
import { showErrorToast } from '@/utils';
import queryClient from '@/utils/query';
import type { NewsComment } from '@/types';
import { usePlatformCan } from '../../_components/use-platform-can';

// Danh sách bình luận của một bài viết; người có quyền kiểm duyệt xóa được từng bình luận
export function NewsComments({ articleId }: { articleId: number }) {
  const { can } = usePlatformCan();
  const canModerate = can('news:moderate');
  const [target, setTarget] = useState<NewsComment | null>(null);
  const key = ['admin-news-comments', articleId];

  const q = useQuery({
    queryKey: key,
    queryFn: () => getAdminNewsComments(articleId, { offset: 0, limit: 50 }),
    enabled: can('news:read'),
  });
  const items = q.data?.items ?? [];
  const total = q.data?.meta?.total ?? items.length;

  const remove = useMutation({
    mutationFn: (id: number) => deleteNewsComment(id),
    onSuccess: () => {
      toast.success('Đã xóa bình luận');
      setTarget(null);
      queryClient.invalidateQueries({ queryKey: key });
      queryClient.invalidateQueries({ queryKey: ['admin-news'] });
    },
    onError: (e) => showErrorToast(e, 'Không thể xóa bình luận'),
  });

  return (
    <DrawerSection title={`Bình luận (${total})`}>
      <TabState
        loading={q.isLoading}
        error={q.isError}
        onRetry={() => q.refetch()}
        empty={items.length === 0}
        emptyText="Bài viết chưa có bình luận."
      >
        <ul className="flex flex-col gap-2">
          {items.map((c) => (
            <li key={c.id} className="flex items-start gap-2 rounded-control border border-slate-200/80 p-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-xs">
                  <span className="font-semibold text-slate-900">{c.authorName}</span>
                  <span className="tabular-nums text-slate-500">{new Date(c.createdAt).toLocaleString('vi-VN')}</span>
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-700 [overflow-wrap:anywhere]">{c.content}</p>
              </div>
              {canModerate && (
                <IconAction label="Xóa bình luận" danger onClick={() => setTarget(c)}>
                  <Trash2 size={16} />
                </IconAction>
              )}
            </li>
          ))}
        </ul>
      </TabState>
      <ConfirmDelete
        isOpen={!!target}
        title="Xóa bình luận"
        pending={remove.isPending}
        onClose={() => setTarget(null)}
        onConfirm={() => target && remove.mutate(target.id)}
      >
        <>
          Xóa vĩnh viễn bình luận của <strong>{target?.authorName}</strong>?
        </>
      </ConfirmDelete>
    </DrawerSection>
  );
}
