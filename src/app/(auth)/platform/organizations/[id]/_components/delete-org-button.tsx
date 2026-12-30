'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, ConfirmDelete } from '@/components-remake';
import { closeLayerThenGo } from '@/components-remake/layers';
import { deletePlatformOrganization } from '@/actions';
import type { PlatformOrganization } from '@/types';
import { getErrorMessage } from '@/utils/error';

const normalize = (value: string) => value.trim().normalize('NFC');

/** Xóa vĩnh viễn doanh nghiệp: phải gõ đúng tên mới bấm xác nhận được */
export function DeleteOrgButton({ org }: { org: PlatformOrganization }) {
  const router = useRouter();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const matched = normalize(typed) === normalize(org.name);

  const remove = useMutation({
    mutationFn: () => deletePlatformOrganization(org.id, normalize(typed)),
    onSuccess: ({ filesComplete }) => {
      if (filesComplete) toast.success('Đã xóa doanh nghiệp');
      else toast.error('Đã xóa dữ liệu, nhưng còn sót tệp trên kho lưu trữ');
      // Đóng modal rồi mới chuyển trang (modal giữ một mục lịch sử). Tải lại danh sách sau cùng để không nháy "Không tìm thấy".
      closeLayerThenGo(
        () => setOpen(false),
        () => {
          router.replace('/platform/organizations');
          void client.invalidateQueries({ queryKey: ['platform-orgs'] });
          void client.invalidateQueries({ queryKey: ['platform-stats'] });
        },
      );
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const close = () => {
    if (remove.isPending) return;
    setOpen(false);
    setTyped('');
  };

  return (
    <>
      <Button variant="outline" icon={<Trash2 size={16} aria-hidden="true" />} className="text-red-600" onClick={() => setOpen(true)}>
        Xóa doanh nghiệp
      </Button>
      <ConfirmDelete
        isOpen={open}
        title="Xóa doanh nghiệp"
        confirmLabel="Xóa vĩnh viễn"
        warning=""
        pending={remove.isPending}
        confirmDisabled={!matched}
        onClose={close}
        onConfirm={() => remove.mutate()}
      >
        <p>
          Toàn bộ dữ liệu của <strong className="break-words text-slate-900">{org.name}</strong> trong cơ sở dữ liệu sẽ bị xóa: {org.userCount} người dùng,
          gói dịch vụ, dự án, báo giá, kho, tài chính, chấm công, tài liệu, tin nhắn và tệp đã tải lên.
        </p>
        <p className="mt-2 font-medium text-red-600">Không thể khôi phục.</p>
        <label className="mt-4 block">
          Nhập <strong className="break-words text-slate-900">{org.name}</strong> để xác nhận
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={remove.isPending}
            autoComplete="off"
            className="mt-1.5 h-11 w-full rounded-control border border-slate-200 px-3 text-base text-slate-900 outline-none focus:border-primary md:h-10 md:text-sm"
          />
        </label>
      </ConfirmDelete>
    </>
  );
}
