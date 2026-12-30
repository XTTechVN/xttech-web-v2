'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteMyAccount } from '@/actions';
import { Button, ConfirmDelete } from '@/components-remake';
import { DeleteOrganizationButton } from '@/components/organization';
import { signOutApp, useCan } from '@/hooks';
import { useMeStore } from '@/stores/useMeStore';
import { getErrorMessage } from '@/utils/error';
import { clearPushRegistration } from '@/utils/push-notifications';
import { CARD } from './ui';

function Row({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <h2 className="font-heading text-sm font-semibold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500">{text}</p>
      </div>
      {children}
    </div>
  );
}

/** Hai thao tác không hoàn tác được: xóa tài khoản và (nếu có quyền) xóa doanh nghiệp */
export function DangerZone() {
  const { can } = useCan();
  const org = useMeStore((s) => s.me?.org);
  const [confirming, setConfirming] = useState(false);
  const deletion = useMutation({
    mutationFn: deleteMyAccount,
    onSuccess: async () => {
      // Máy chủ đã thu hồi phiên và gỡ token: chỉ dọn phía máy trước khi đăng xuất
      await clearPushRegistration(false);
      await signOutApp();
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Không xóa được tài khoản.')),
  });

  return (
    <section className={`${CARD} divide-y divide-slate-100`}>
      <Row title="Xóa tài khoản" text="Chỉ xóa tài khoản của bạn. Không thể hoàn tác.">
        <Button variant="outline" className="text-red-700" icon={<Trash2 size={16} aria-hidden="true" />} onClick={() => setConfirming(true)}>
          Xóa tài khoản
        </Button>
      </Row>
      {can('organization:delete') && org && org.kind !== 'system' && (
        <Row title="Xóa doanh nghiệp" text="Xóa toàn bộ dữ liệu và thành viên. Không thể hoàn tác.">
          <DeleteOrganizationButton />
        </Row>
      )}
      <ConfirmDelete
        isOpen={confirming}
        title="Xóa tài khoản"
        pending={deletion.isPending || deletion.isSuccess}
        confirmLabel="Xác nhận"
        warning=""
        onClose={() => setConfirming(false)}
        onConfirm={() => deletion.mutate()}
      >
        Bạn muốn xóa tài khoản?
      </ConfirmDelete>
    </section>
  );
}
