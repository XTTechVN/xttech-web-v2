'use client';

import { useState } from 'react';
import { ConfirmDelete } from '@/components-remake';

const normalize = (value: string) => value.trim().normalize('NFC');

interface Props {
  isOpen: boolean;
  orgName: string;
  /** Câu mô tả những gì sẽ bị xóa */
  children: React.ReactNode;
  pending: boolean;
  onClose: () => void;
  onConfirm: (typedName: string) => void;
}

/** Xác nhận xóa vĩnh viễn doanh nghiệp: phải gõ đúng tên mới bấm xác nhận được */
export function ConfirmDeleteOrg({ isOpen, orgName, children, pending, onClose, onConfirm }: Props) {
  const [typed, setTyped] = useState('');

  const close = () => {
    if (pending) return;
    setTyped('');
    onClose();
  };

  return (
    <ConfirmDelete
      isOpen={isOpen}
      title="Xóa doanh nghiệp"
      confirmLabel="Xóa vĩnh viễn"
      warning=""
      pending={pending}
      confirmDisabled={normalize(typed) !== normalize(orgName)}
      onClose={close}
      onConfirm={() => onConfirm(normalize(typed))}
    >
      {children}
      <p className="mt-2 font-medium text-red-600">Không thể khôi phục.</p>
      <label className="mt-4 block">
        Nhập <strong className="break-words text-slate-900">{orgName}</strong> để xác nhận
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={pending}
          autoComplete="off"
          className="mt-1.5 h-11 w-full rounded-control border border-slate-200 px-3 text-base text-slate-900 outline-none focus:border-primary md:h-10 md:text-sm"
        />
      </label>
    </ConfirmDelete>
  );
}
