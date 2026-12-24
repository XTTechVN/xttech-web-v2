import Link from 'next/link';
import { XTLogo } from '@/components';
import { cn } from '@/utils/cn';

export const AccountBrand = ({ className }: { className?: string }) => (
  <Link href="/" className={cn('items-center gap-2.5', className)}>
    <XTLogo variant="solid" className="size-9" />
    <span className="font-heading text-xl font-semibold tracking-tight">XTTECH</span>
  </Link>
);
