'use client';

import { useState, type ReactNode } from 'react';
import { Image as AntdImage } from 'antd';

interface Props {
  /** Địa chỉ ảnh đã đầy đủ; rỗng thì chỉ hiện avatar chữ cái, không bấm được */
  src?: string;
  name: string;
  children: ReactNode;
}

/** Bấm vào avatar để xem ảnh lớn (khung xem của Antd: phóng to, xoay) */
export function AvatarPreview({ src, name, children }: Props) {
  const [open, setOpen] = useState(false);
  if (!src) return <>{children}</>;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Xem ảnh của ${name}`} className="flex-none cursor-zoom-in rounded-[inherit]">
        {children}
      </button>
      <AntdImage alt={name} src={src} styles={{ root: { display: 'none' } }} preview={{ visible: open, onVisibleChange: setOpen }} />
    </>
  );
}
