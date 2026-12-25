import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** Tiêu đề trang nằm trong nội dung: tên trang + mô tả ngắn bên dưới; `actions` là các nút thao tác của trang, nằm bên phải cùng hàng */
export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  /** Nhóm trang, dòng nhỏ phía trên tiêu đề */
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-4 flex min-w-0 items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        {eyebrow && <p className="text-xs font-medium text-primary">{eyebrow}</p>}
        <h1 className="truncate font-heading text-xl font-semibold text-slate-900 md:text-2xl">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-none items-center gap-2">{actions}</div>}
    </div>
  );
}
