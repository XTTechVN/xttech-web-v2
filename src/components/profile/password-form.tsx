'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { changeMyPassword } from '@/actions';
import { Button } from '@/components-remake';
import { showErrorToast, showSuccessToast } from '@/utils';
import { PasswordField } from './password-field';
import { signOutApp } from '@/hooks';
import { Card } from './ui';

const MIN_LENGTH = 8;

// Đổi mật khẩu: nhập mật khẩu hiện tại + mật khẩu mới. Thành công thì mọi phiên bị thu hồi nên đăng nhập lại.
export function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');

  const tooShort = next.length > 0 && next.length < MIN_LENGTH ? `Tối thiểu ${MIN_LENGTH} ký tự` : undefined;
  const sameAsOld = next.length > 0 && next === current ? 'Mật khẩu mới phải khác mật khẩu hiện tại' : undefined;
  const mismatch = confirm.length > 0 && confirm !== next ? 'Mật khẩu nhập lại chưa khớp' : undefined;
  const valid = !!current && next.length >= MIN_LENGTH && !sameAsOld && confirm === next;

  const change = useMutation({
    mutationFn: () => changeMyPassword(current, next),
    onSuccess: () => {
      showSuccessToast('Đã đổi mật khẩu, vui lòng đăng nhập lại');
      void signOutApp();
    },
    onError: (e: Error) => showErrorToast(e, 'Không đổi được mật khẩu'),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) change.mutate();
      }}
    >
      <Card title="Đổi mật khẩu">
        <div className="flex max-w-md flex-col gap-4 p-4">
          <PasswordField label="Mật khẩu hiện tại" autoComplete="current-password" value={current} onChange={setCurrent} />
          <PasswordField label="Mật khẩu mới" autoComplete="new-password" value={next} onChange={setNext} error={tooShort ?? sameAsOld} />
          <PasswordField label="Nhập lại mật khẩu mới" autoComplete="new-password" value={confirm} onChange={setConfirm} error={mismatch} />
          <p className="text-xs text-slate-500">Sau khi đổi, bạn sẽ được đăng xuất khỏi mọi thiết bị.</p>
          <Button type="submit" className="md:self-start" loading={change.isPending} disabled={!valid}>
            Cập nhật mật khẩu
          </Button>
        </div>
      </Card>
    </form>
  );
}
