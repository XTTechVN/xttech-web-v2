'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components-remake';

interface PagerProps {
  offset: number;
  limit: number;
  total: number;
  onChange: (offset: number) => void;
}

export function Pager({ offset, limit, total, onChange }: PagerProps) {
  if (total <= limit && offset === 0) return null;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs tabular-nums text-slate-500">
        {Math.min(offset + 1, total)}-{Math.min(offset + limit, total)} / {total}
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          icon={<ChevronLeft size={16} />}
          iconOnly="mobile"
          disabled={offset === 0}
          onClick={() => onChange(Math.max(0, offset - limit))}
        >
          Trang trước
        </Button>
        <Button
          variant="outline"
          icon={<ChevronRight size={16} />}
          iconOnly="mobile"
          disabled={offset + limit >= total}
          onClick={() => onChange(offset + limit)}
        >
          Trang sau
        </Button>
      </div>
    </div>
  );
}
