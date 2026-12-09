'use client';

import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components-remake';

interface Props {
  count: number;
  truncated: boolean;
  failed: boolean;
  active: boolean;
  onRetry: () => void;
  onToggle: () => void;
}

// Dòng nhắc số món chưa khai cách tính tiền, kèm nút chuyển sang chỉ xem các món đó
export function UndeclaredPricingNotice({ count, truncated, failed, active, onRetry, onToggle }: Props) {
  if (!failed && !active && count === 0 && !truncated) return null;

  const done = !failed && count === 0 && !truncated;
  const Icon = done ? CheckCircle2 : AlertTriangle;
  const countText = `${truncated ? 'Ít nhất ' : ''}${count} món chưa khai cách tính tiền (mọi hãng)`;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-block border border-slate-200/80 bg-white px-4 py-3">
      <Icon size={18} className={`flex-none ${done ? 'text-emerald-600' : 'text-amber-600'}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">
          {failed ? 'Không kiểm tra được phụ kiện chưa khai cách tính tiền' : done ? 'Đã khai hết cách tính tiền' : countText}
        </p>
        {!failed && !done && (
          <p className="text-xs text-slate-500">
            Các món này đang tính theo mặc định. Nên khai theo nhóm ở nút Danh mục; món không có nhóm thì khai trên từng món.
          </p>
        )}
      </div>
      {failed && (
        <Button variant="outline" onClick={onRetry}>
          Thử lại
        </Button>
      )}
      {(!failed || active) && (
        <Button variant="outline" onClick={onToggle}>
          {active ? 'Về danh sách theo hãng' : 'Chỉ xem món chưa khai'}
        </Button>
      )}
    </div>
  );
}
