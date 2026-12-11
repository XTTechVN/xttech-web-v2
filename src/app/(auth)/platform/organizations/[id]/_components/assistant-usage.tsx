'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, MonthStepper } from '@/components-remake';
import { getPlatformOrgAssistantUsage } from '@/actions';
import { ASSISTANT_CAPABILITY_MAP, ASSISTANT_FEEDBACK_REASON_MAP } from '@/config/assistant';
import { currentMonth } from '@/utils';
import type { AssistantCapabilityKey, PlatformAssistantUsage } from '@/types';

const WARN_RATIO = 0.8;
const usd = (value: number) => `${value.toLocaleString('vi-VN', { maximumFractionDigits: 4 })} USD`;
const count = (value: number) => value.toLocaleString('vi-VN');

// Nhãn công cụ lấy từ câu "Đang ..." hiện trong khung chat; mã lạ thì hiện nguyên mã
const toolLabel = (name: string) => {
  const running = ASSISTANT_CAPABILITY_MAP[name as AssistantCapabilityKey]?.running;
  const label = running?.replace(/^Đang /, '');
  return label ? label.charAt(0).toUpperCase() + label.slice(1) : name;
};

function Report({ data }: { data: PlatformAssistantUsage }) {
  const rows: [string, string][] = [
    ['Tin người dùng gửi', count(data.userMessages)],
    ['Người đã dùng', count(data.activeUsers)],
    ['Chi phí ước tính', `${usd(data.costUsd)} / ${usd(data.budgetUsd)}`],
    ['Câu trả lời', `${count(data.answers)} (lỗi ${count(data.failedAnswers)})`],
    ['Thời gian trả lời trung bình', data.averageLatencyMs === null ? '–' : `${(data.averageLatencyMs / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giây`],
    ['Được chấm', `${count(data.ratedUp)} đúng, ${count(data.ratedDown)} sai`],
  ];
  const overBudget = data.budgetUsd > 0 && data.costUsd >= data.budgetUsd * WARN_RATIO;

  return (
    <>
      {overBudget && (
        <p className="border-t border-slate-100 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          Chi phí đã đạt {Math.round((data.costUsd / data.budgetUsd) * 100)}% ngân sách tháng.
        </p>
      )}
      <dl className="divide-y divide-slate-100 border-t border-slate-100">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-h-11 items-center justify-between gap-4 px-4 py-2 text-sm">
            <dt className="text-slate-500">{label}</dt>
            <dd className="text-right tabular-nums text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      {data.downReasons.length > 0 && (
        <p className="border-t border-slate-100 px-4 py-2 text-sm text-slate-600">
          Lý do chấm sai:{' '}
          {data.downReasons.map((r) => `${r.reason ? ASSISTANT_FEEDBACK_REASON_MAP[r.reason] : 'Không chọn'} ${r.count}`).join(', ')}
        </p>
      )}
      {data.tools.length > 0 && (
        <table className="w-full border-t border-slate-100 text-sm">
          <caption className="sr-only">Công cụ được gọi nhiều nhất trong tháng</caption>
          <thead>
            <tr className="text-left text-xs text-slate-500">
              <th scope="col" className="px-4 py-2 font-medium">Công cụ</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Gọi</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Lỗi</th>
              <th scope="col" className="px-4 py-2 text-right font-medium">Chấm sai</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 border-t border-slate-100">
            {data.tools.map((tool) => (
              <tr key={tool.name}>
                <td className="px-4 py-2 text-slate-900">{toolLabel(tool.name)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{count(tool.calls)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{count(tool.errors)}</td>
                <td className="px-4 py-2 text-right tabular-nums">{count(tool.ratedDown)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

// Mức dùng Trợ lý AI theo tháng của một doanh nghiệp: chỉ có số, chi phí là ước tính theo bảng giá trong mã
export function AssistantUsage({ orgId, standard }: { orgId: number; standard: boolean }) {
  const [month, setMonth] = useState(currentMonth);
  const usage = useQuery({
    queryKey: ['platform-org-assistant-usage', orgId, month],
    queryFn: () => getPlatformOrgAssistantUsage(orgId, month),
    enabled: standard,
  });
  if (!standard) return null;
  const data = usage.data;

  return (
    <section aria-labelledby="org-assistant-usage" className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2">
        <h2 id="org-assistant-usage" className="text-sm font-semibold text-slate-900">
          Mức dùng trợ lý
        </h2>
        <MonthStepper value={month} onChange={(next) => next <= currentMonth() && setMonth(next)} className="w-full flex-none md:w-auto" />
      </div>
      {usage.isLoading && <div className="h-32 animate-pulse border-t border-slate-100 bg-slate-50" aria-busy="true" />}
      {usage.isError && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
          <p className="text-sm text-slate-500">Không tải được số liệu.</p>
          <Button variant="outline" onClick={() => usage.refetch()}>
            Thử lại
          </Button>
        </div>
      )}
      {data &&
        (data.userMessages || data.answers ? (
          <Report data={data} />
        ) : (
          <p className="border-t border-slate-100 px-4 py-6 text-center text-sm text-slate-500">Tháng này chưa dùng trợ lý.</p>
        ))}
    </section>
  );
}
