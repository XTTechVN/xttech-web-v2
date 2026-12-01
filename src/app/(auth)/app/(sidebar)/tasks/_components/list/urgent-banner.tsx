'use client';

import { CircleAlert } from 'lucide-react';

interface Props {
  overdueCount: number;
  dueSoonCount: number;
  onShowOverdue: () => void;
}

// Nhắc việc quá hạn / sắp hết hạn trong 24 giờ; ẩn khi không có
export function UrgentBanner({ overdueCount, dueSoonCount, onShowOverdue }: Props) {
  if (overdueCount === 0 && dueSoonCount === 0) return null;

  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-block border border-slate-200/80 bg-white px-3 py-2.5 text-sm text-slate-700">
      <p className="flex min-w-0 items-start gap-2">
        <CircleAlert size={16} className={`mt-0.5 flex-none ${overdueCount > 0 ? 'text-red-600' : 'text-amber-600'}`} aria-hidden />
        <span>
          Nhắc việc:{' '}
          {overdueCount > 0 && (
            <>
              có <b className="font-semibold tabular-nums text-red-700">{overdueCount} việc quá hạn</b>
              {dueSoonCount > 0 && ' và '}
            </>
          )}
          {dueSoonCount > 0 && (
            <>
              <b className="font-semibold tabular-nums text-amber-800">{dueSoonCount} việc sắp hết hạn</b> trong 24 giờ tới
            </>
          )}
          .
        </span>
      </p>
      {overdueCount > 0 && (
        <button type="button" onClick={onShowOverdue} className="min-h-11 cursor-pointer text-sm font-medium text-primary md:min-h-9">
          Xem việc quá hạn
        </button>
      )}
    </div>
  );
}
