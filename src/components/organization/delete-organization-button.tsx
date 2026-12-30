'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteMyOrganization } from '@/actions';
import { Button } from '@/components-remake';
import { signOutApp } from '@/hooks/sign-out-app';
import { useMeStore } from '@/stores/useMeStore';
import { getErrorMessage } from '@/utils/error';
import { clearPushRegistration } from '@/utils/push-notifications';
import { ConfirmDeleteOrg } from './confirm-delete-org';

/** Chủ doanh nghiệp tự xóa doanh nghiệp; xóa xong tài khoản không còn nên đăng xuất. Nơi gọi kiểm quyền `organization:delete`. */
export function DeleteOrganizationButton() {
  const org = useMeStore((s) => s.me?.org);
  const [open, setOpen] = useState(false);

  const remove = useMutation({
    mutationFn: deleteMyOrganization,
    onSuccess: async ({ filesComplete }) => {
      if (filesComplete) toast.success('Đã xóa doanh nghiệp');
      else toast.error('Đã xóa dữ liệu, nhưng còn sót tệp trên kho lưu trữ');
      // Phiên đã mất cùng tài khoản: chỉ dọn phía máy rồi đăng xuất
      await clearPushRegistration(false);
      await signOutApp();
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Không xóa được doanh nghiệp.')),
  });

  // Doanh nghiệp nền tảng không xóa được (API cũng chặn)
  if (!org || org.kind === 'system') return null;

  return (
    <>
      <Button variant="outline" className="text-red-700" icon={<Trash2 size={16} aria-hidden="true" />} onClick={() => setOpen(true)}>
        Xóa doanh nghiệp
      </Button>
      <ConfirmDeleteOrg
        isOpen={open}
        orgName={org.name}
        pending={remove.isPending || remove.isSuccess}
        onClose={() => setOpen(false)}
        onConfirm={(name) => remove.mutate(name)}
      >
        <p>
          Toàn bộ dữ liệu của <strong className="break-words text-slate-900">{org.name}</strong> sẽ bị xóa: tài khoản của mọi người dùng (kể cả bạn), gói dịch
          vụ, dự án, báo giá, kho, tài chính, chấm công, tài liệu, tin nhắn và tệp đã tải lên.
        </p>
      </ConfirmDeleteOrg>
    </>
  );
}
