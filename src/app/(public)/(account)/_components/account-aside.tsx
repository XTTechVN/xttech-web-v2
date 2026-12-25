import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/utils/cn';
import { AccountBrand } from './account-brand';

interface AccountAsideProps {
  active: boolean;
  side: 'left' | 'right';
  title: string;
  description: string;
  hint: string;
  action: { href: string; label: string };
}

// Nội dung trên vách chéo (từ 1024px). Cả hai bên luôn có mặt, bên không dùng thì mờ đi và khóa tương tác.
export const AccountAside = ({ active, side, title, description, hint, action }: AccountAsideProps) => (
  <aside
    inert={!active}
    className={cn(
      'absolute inset-y-0 hidden w-[42%] flex-col justify-between py-12 transition-[opacity,transform] motion-reduce:transition-none lg:flex',
      side === 'left' ? 'left-0 pl-12 pr-4' : 'right-0 pl-4 pr-12',
      active ? 'opacity-100 delay-300 duration-400' : cn('opacity-0 duration-200', side === 'left' ? '-translate-x-8' : 'translate-x-8'),
    )}
  >
    <AccountBrand className="flex w-fit" />
    <div className="flex flex-col items-start gap-4">
      <h2 className="font-heading text-3xl font-semibold leading-tight tracking-tight">{title}</h2>
      <p className="text-sm leading-relaxed text-white/80">{description}</p>
      <p className="mt-4 text-sm text-white/80">{hint}</p>
      <Link
        href={action.href}
        className="group flex h-11 items-center gap-2 rounded-full border border-white/50 bg-white/10 px-6 text-sm font-medium transition-colors hover:bg-white/20"
      >
        {action.label}
        <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
    <p className="text-xs text-white/70">© {new Date().getFullYear()} XTTECH. Bảo lưu mọi quyền.</p>
  </aside>
);
