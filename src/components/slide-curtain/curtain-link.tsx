'use client';

import type { ComponentProps } from 'react';
import Link from 'next/link';
import { useCurtainNavigate } from './use-curtain-navigate';

// Link chuyển trang dưới màn che. `onNavigate` chỉ chạy khi chuyển trong tab hiện tại, nên Ctrl+bấm vẫn mở tab mới như thường.
export const CurtainLink = ({ href, ...props }: Omit<ComponentProps<typeof Link>, 'href' | 'onNavigate'> & { href: string }) => {
  const { navigate } = useCurtainNavigate();

  return (
    <Link
      href={href}
      onNavigate={(e) => {
        e.preventDefault();
        void navigate(href);
      }}
      {...props}
    />
  );
};
