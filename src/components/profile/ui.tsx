import Link from 'next/link';
import { Pencil } from 'lucide-react';

export const CARD = 'rounded-block border border-slate-200/80 bg-white';

export function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={CARD}>
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-slate-100 px-4 py-2">
        <h2 className="font-heading text-sm font-semibold text-slate-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EditLink({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/app/profile/edit"
      className={`h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-medium md:h-10 ${className}`}
    >
      <Pencil size={16} aria-hidden="true" />
      Chỉnh sửa
    </Link>
  );
}
