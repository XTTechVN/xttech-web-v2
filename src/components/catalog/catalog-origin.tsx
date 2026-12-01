'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { restoreCatalogItem, type CatalogKind, type CatalogRestoreResponse } from '@/actions';
import { Button, ConfirmDelete, IconAction, Tag } from '@/components-remake';
import { useCan, useCatalogReadOnly } from '@/hooks';
import type { SharedCatalogFields } from '@/types';
import { showErrorToast } from '@/utils';

export function isItemCustomized(item?: Pick<SharedCatalogFields, 'isCustomized' | 'systemSourceId' | 'isSystem'> | null): boolean {
  if (!item) return false;
  return Boolean(item.isCustomized || (item.systemSourceId != null && !item.isSystem));
}

export function SystemTag() {
  return <Tag tone="teal">Hệ thống</Tag>;
}

export function CustomizedTag() {
  return <Tag tone="amber">Đã tùy chỉnh</Tag>;
}

export function CatalogOriginTags({ item }: { item?: SharedCatalogFields | null }) {
  if (!item) return null;
  return (
    <>
      {item.isSystem && <SystemTag />}
      {isItemCustomized(item) && <CustomizedTag />}
    </>
  );
}

interface RestoreToDefaultProps {
  kind: CatalogKind;
  id: number;
  name?: string;
  isCustomized?: boolean;
  variant?: 'icon' | 'button';
  onRestored?: (res: CatalogRestoreResponse) => void | Promise<void>;
}

export function RestoreToDefault({ kind, id, name, isCustomized, variant = 'icon', onRestored }: RestoreToDefaultProps) {
  const { can } = useCan();
  const { isPlatformAdmin } = useCatalogReadOnly();
  const qc = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const requiredPerm = kind === 'door' ? 'door:update' : 'catalog:update';
  const allowed = Boolean(isCustomized) && !isPlatformAdmin && can(requiredPerm);

  const restore = useMutation({
    mutationFn: () => restoreCatalogItem(kind, id),
    onSuccess: async (res) => {
      setConfirmOpen(false);
      await qc.invalidateQueries();
      toast.success('Đã khôi phục về mặc định nền tảng');
      await onRestored?.(res);
    },
    onError: (e) => showErrorToast(e, 'Không thể khôi phục mặc định'),
  });

  if (!allowed) return null;

  const label = name ? `Khôi phục mặc định ${name}` : 'Khôi phục mặc định';

  return (
    <>
      {variant === 'icon' ? (
        <IconAction label={label} disabled={restore.isPending} onClick={() => setConfirmOpen(true)}>
          <RotateCcw size={16} />
        </IconAction>
      ) : (
        <Button variant="outline" icon={<RotateCcw size={14} />} loading={restore.isPending} onClick={() => setConfirmOpen(true)}>
          Khôi phục mặc định
        </Button>
      )}
      <ConfirmDelete
        isOpen={confirmOpen}
        title="Khôi phục mặc định"
        confirmLabel="Khôi phục mặc định"
        warning="Các thay đổi riêng của doanh nghiệp sẽ bị gỡ bỏ và quay về cấu hình mặc định của nền tảng."
        pending={restore.isPending}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => restore.mutate()}
      >
        Khôi phục{' '}
        <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{name || 'mục này'}</strong> về mặc định nền tảng?
      </ConfirmDelete>
    </>
  );
}
