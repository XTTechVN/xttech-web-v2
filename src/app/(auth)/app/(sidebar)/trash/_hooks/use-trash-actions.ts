'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { emptyTrash, purgeTrashItem, restoreTrashItem } from '@/actions';
import type { TrashItem } from '@/types';
import { invalidateDocumentQueries } from '@/utils';
import { itemName } from '../_utils/trash-helpers';

export type TrashConfirm = { kind: 'restore' | 'purge'; items: TrashItem[] } | { kind: 'empty'; items: TrashItem[] };

interface Params {
  selectedItems: TrashItem[];
  orderedKeys: string[];
  selectAll: (keys: string[]) => void;
  clearSelection: () => void;
  openFolder: (id: number) => void;
  /** Đang mở hộp thoại hoặc menu: không nhận phím tắt */
  blocked: boolean;
  onEscape: () => boolean;
}

const noun = (i: TrashItem) => (i.itemType === 'folder' ? 'thư mục' : 'tài liệu');

// Khôi phục, xóa vĩnh viễn, dọn sạch (từng mục hoặc nhiều mục) và phím tắt của thùng rác.
// Backend kiểm chủ sở hữu hoặc quản trị cho từng mục; mục bị từ chối được báo lại, các mục còn lại vẫn xử lý.
export function useTrashActions({ selectedItems, orderedKeys, selectAll, clearSelection, openFolder, blocked, onEscape }: Params) {
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<TrashConfirm | null>(null);

  const run = useMutation({
    mutationFn: async (c: TrashConfirm) => {
      if (c.kind === 'empty') {
        await emptyTrash();
        return { c, ok: 0, failed: 0, firstError: '' };
      }
      const call = c.kind === 'restore' ? restoreTrashItem : purgeTrashItem;
      let ok = 0;
      let firstError = '';
      for (const it of c.items) {
        try {
          await call({ itemType: it.itemType, itemId: it.id });
          ok += 1;
        } catch (e) {
          firstError ||= e instanceof Error ? e.message : '';
        }
      }
      return { c, ok, failed: c.items.length - ok, firstError };
    },
    onSuccess: ({ c, ok, failed, firstError }) => {
      const verb = c.kind === 'restore' ? 'khôi phục' : 'xóa vĩnh viễn';
      if (c.kind === 'empty') toast.success('Đã dọn sạch thùng rác');
      else if (ok > 0) toast.success(ok === 1 ? `Đã ${verb} ${noun(c.items[0])} "${itemName(c.items[0])}"` : `Đã ${verb} ${ok} mục`);
      if (failed > 0) toast.error(`${failed} mục không ${verb} được${firstError ? `: ${firstError}` : ''}`);
      clearSelection();
      setConfirm(null);
    },
    onError: (e) => toast.error(e instanceof Error && e.message ? e.message : 'Không thể thực hiện thao tác'),
    onSettled: () => invalidateDocumentQueries(queryClient),
  });

  // Khôi phục một mục thì làm ngay (hoàn tác được); nhiều mục thì hỏi lại
  const askRestore = (items: TrashItem[]) => {
    if (items.length === 0) return;
    const c: TrashConfirm = { kind: 'restore', items };
    if (items.length === 1) run.mutate(c);
    else setConfirm(c);
  };
  const askPurge = (items: TrashItem[]) => items.length > 0 && setConfirm({ kind: 'purge', items });
  const askEmpty = () => setConfirm({ kind: 'empty', items: [] });

  useEffect(() => {
    if (blocked || confirm) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag && ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      if (e.key === 'Escape') {
        if (onEscape()) e.preventDefault();
        else if (selectedItems.length > 0) {
          e.preventDefault();
          clearSelection();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        selectAll(orderedKeys);
      } else if (e.key === 'Delete' && selectedItems.length > 0) {
        e.preventDefault();
        setConfirm({ kind: 'purge', items: selectedItems });
      } else if (e.key === 'Enter' && selectedItems.length === 1 && selectedItems[0].itemType === 'folder') {
        e.preventDefault();
        openFolder(selectedItems[0].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [blocked, confirm, selectedItems, orderedKeys, selectAll, clearSelection, openFolder, onEscape]);

  return { confirm, setConfirm, run, askRestore, askPurge, askEmpty };
}
