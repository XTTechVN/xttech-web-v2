'use client';

import Link from 'next/link';
import { XTLogo } from '@/components';
import { useIsIosApp } from '@/hooks/use-is-ios-app';
import { cn } from '@/utils/cn';

export const AccountBrand = ({ className }: { className?: string }) => {
  const isIos = useIsIosApp();
  const classes = cn('items-center gap-2.5', className);
  const content = (
    <>
      <XTLogo variant="solid" className="size-9" />
      <span className="font-heading text-xl font-semibold tracking-tight">XTTECH</span>
    </>
  );

  // App iOS không có trang chủ giới thiệu nên logo không dẫn đi đâu
  return isIos ? (
    <div className={classes}>{content}</div>
  ) : (
    <Link href="/" className={classes}>
      {content}
    </Link>
  );
};
