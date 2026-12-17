import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';

/** Nhóm trong trang chi tiết: tiêu đề nhỏ phía trên, nội dung là thẻ bo góc (kiểu Messenger) */
export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="w-full text-left">
      <h4 className="mb-1.5 px-1 text-sm font-semibold text-slate-600">{title}</h4>
      {children}
    </section>
  );
}

/** Thẻ gom các hàng; đường kẻ mảnh giữa các hàng chừa chỗ cho biểu tượng */
export function InfoCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('overflow-hidden rounded-block bg-slate-100 [&>*+*]:border-t [&>*+*]:border-slate-200/80', className)}>{children}</div>;
}

interface RowProps {
  icon: ReactNode;
  label: string;
  /** Chữ phụ bên phải (giá trị hiện tại) */
  value?: string;
  /** Dòng mô tả nhỏ dưới nhãn */
  hint?: string;
  chevron?: boolean;
  onClick?: () => void;
  expanded?: boolean;
}

/** Một hàng: biểu tượng, nhãn, giá trị, mũi tên; có onClick thì là nút bấm */
export function InfoRow({ icon, label, value, hint, chevron, onClick, expanded }: RowProps) {
  const body = (
    <>
      <span className="flex size-5 flex-none items-center justify-center text-slate-700" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-slate-900">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
      </span>
      {value && <span className="flex-none text-sm text-slate-500">{value}</span>}
      {chevron && <ChevronRight size={18} aria-hidden className={cn('flex-none text-slate-500 transition-transform duration-200', expanded && 'rotate-90')} />}
    </>
  );
  const cls = 'flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left';
  return onClick ? (
    <button type="button" onClick={onClick} aria-expanded={expanded} className={cn(cls, 'cursor-pointer transition active:bg-slate-200 md:hover:bg-slate-200/70')}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}
