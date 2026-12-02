'use client';

import { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { Alert } from '@/components';
import { FixedAssetScheduleTable } from '@/components/finance/fixed-asset';
import { Button } from '@/components-remake';
import { useFixedAssetSchedulePreview } from '@/hooks/finance';
import type { FixedAssetScheduleDraft } from '@/types';
import { getErrorMessage } from '@/utils/error';
import { dedupeIssues, formatAssetAmount, formatPeriodKey, summarizeSchedule } from '@/utils/finance';

interface Props {
  /** Null khi form chưa đủ dữ liệu để tính; nơi gọi nên bọc bằng useMemo */
  draft: FixedAssetScheduleDraft | null;
  /** Tháng đầu rơi giữa tháng nên mức tháng điển hình lấy từ tháng thứ hai */
  startsMidMonth?: boolean;
  title?: string;
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-mono text-sm font-semibold tabular-nums text-slate-900 [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}

/** Khung "Lịch khấu hao dự kiến": gọi `schedule-preview` sau khi ngừng gõ, hiện mức tháng, mức năm, tháng kết thúc */
export function FixedAssetSchedulePreview({
  draft,
  startsMidMonth = false,
  title = 'Lịch khấu hao dự kiến',
}: Props) {
  const preview = useFixedAssetSchedulePreview(draft);
  const [showTable, setShowTable] = useState(false);
  const rows = useMemo(() => preview.data?.rows ?? [], [preview.data]);
  const summary = useMemo(() => summarizeSchedule(rows, startsMidMonth), [rows, startsMidMonth]);
  const warnings = dedupeIssues(preview.data?.warnings ?? []);

  return (
    <div className="space-y-3 rounded-control border border-primary/20 bg-primary/5 p-3" aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary">
          <CalendarClock size={16} />
          {title}
        </div>
        {summary && (
          <Button variant="ghost" onClick={() => setShowTable((v) => !v)}>
            {showTable ? 'Ẩn lịch chi tiết' : 'Xem lịch chi tiết'}
          </Button>
        )}
      </div>

      {!draft && (
        <p className="text-xs text-slate-600">
          Nhập nguyên giá, ngày bắt đầu trích và thời gian sử dụng (tài sản có sẵn: thêm ngày chốt và số tháng còn lại) để xem lịch khấu hao dự kiến.
        </p>
      )}

      {draft && preview.isCalculating && !summary && <p className="text-xs text-slate-600">Đang tính lịch khấu hao...</p>}

      {draft && preview.isError && (
        <Alert variant="danger">{getErrorMessage(preview.error, 'Không tính được lịch khấu hao dự kiến.')}</Alert>
      )}

      {draft && summary && (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Metric label="Mức mỗi tháng" value={formatAssetAmount(summary.monthlyAmount)} />
            <Metric label="Mức 12 tháng đầu" value={formatAssetAmount(summary.firstYearAmount)} />
            <Metric label="Tháng kết thúc" value={formatPeriodKey(summary.endPeriod)} />
            <Metric label="Tổng khấu hao" value={formatAssetAmount(summary.totalAmount)} />
          </dl>
          {warnings.map((w) => (
            <Alert key={`${w.code}-${w.message}`} variant="warning">
              {w.message}
            </Alert>
          ))}
          {showTable && (
            <FixedAssetScheduleTable rows={rows} caption="Lịch khấu hao dự kiến của tài sản đang khai báo" />
          )}
        </>
      )}
    </div>
  );
}
