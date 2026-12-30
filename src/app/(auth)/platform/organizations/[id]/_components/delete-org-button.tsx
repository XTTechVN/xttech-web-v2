'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components-remake';
import { closeLayerThenGo } from '@/components-remake/layers';
import { deletePlatformOrganization } from '@/actions';
import { ConfirmDeleteOrg } from '@/components/organization';
import type { PlatformOrganization } from '@/types';
import { getErrorMessage } from '@/utils/error';

/** Xóa vĩnh viễn doanh nghiệp: phải gõ đúng tên mới bấm xác nhận được */
export function DeleteOrgButton({ org }: { org: PlatformOrganization }) {
  const router = useRouter();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);

  const remove = useMutation({
    mutationFn: (name: string) => deletePlatformOrganization(org.id, name),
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

  return (
    <>
      <Button variant="outline" iconOnly="mobile" icon={<Trash2 size={16} aria-hidden="true" />} className="text-red-600" onClick={() => setOpen(true)}>
        Xóa doanh nghiệp
      </Button>
      <ConfirmDeleteOrg isOpen={open} orgName={org.name} pending={remove.isPending} onClose={() => setOpen(false)} onConfirm={(name) => remove.mutate(name)}>
        <p>
          Toàn bộ dữ liệu của <strong className="break-words text-slate-900">{org.name}</strong> trong cơ sở dữ liệu sẽ bị xóa: {org.userCount} người dùng,
          gói dịch vụ, dự án, báo giá, kho, tài chính, chấm công, tài liệu, tin nhắn và tệp đã tải lên.
        </p>
      </ConfirmDeleteOrg>
    </>
  );
}
