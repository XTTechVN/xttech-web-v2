import type { StaffTaskReportSummary } from '@/types';
import { cn } from '@/utils';
import { formatRate } from './format';

function Rate({ label, rate, detail, tone }: { label: string; rate: number | null; detail: string; tone: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={cn('font-heading text-lg font-semibold tabular-nums md:text-xl', tone)}>{formatRate(rate)}</dd>
      <dd className="text-xs tabular-nums text-slate-500">{detail}</dd>
    </div>
  );
}

/** Ba tỷ lệ chung của cả danh sách (cộng lại 100%), tính trên tổng việc không gồm việc đã hủy */
export function ReportRates({ summary }: { summary: StaffTaskReportSummary }) {
  return (
    <section aria-label="Tỷ lệ chung" className="rounded-block border border-slate-200/80 bg-white p-3 md:p-4">
      <dl className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-3">
        <Rate label="Xong đúng hạn" rate={summary.onTimeRate} detail={`${summary.completedOnTimeCount} việc`} tone="text-green-700" />
        <Rate label="Xong trễ hạn" rate={summary.lateRate} detail={`${summary.completedLateCount} việc`} tone="text-amber-700" />
        <Rate
          label="Chưa hoàn thành"
          rate={summary.incompleteRate}
          detail={`${summary.incompleteCount} việc, ${summary.notDueCount} còn hạn`}
          tone="text-slate-900"
        />
      </dl>
      <p className="mt-3 border-t border-slate-100 pt-2 text-xs tabular-nums text-slate-500">
        {summary.employeeCount} nhân viên có công việc. Việc đã hủy: {summary.cancelledCount}, tự báo cáo: {summary.selfReportCount} (không tính vào tổng và tỷ lệ).
      </p>
    </section>
  );
}
