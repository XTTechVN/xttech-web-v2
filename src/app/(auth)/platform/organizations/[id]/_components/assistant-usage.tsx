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
  const used = data.budgetUsd > 0 ? Math.round((data.costUsd / data.budgetUsd) * 100) : null;
  const overBudget = data.budgetUsd > 0 && data.costUsd >= data.budgetUsd * WARN_RATIO;
  const tiles: { label: string; value: string; note?: string }[] = [
    { label: 'Tin người dùng gửi', value: count(data.userMessages) },
    { label: 'Người đã dùng', value: count(data.activeUsers) },
    { label: 'Chi phí ước tính', value: usd(data.costUsd), note: `Ngân sách ${usd(data.budgetUsd)}` },
    { label: 'Câu trả lời', value: count(data.answers), note: `${count(data.failedAnswers)} lỗi` },
    { label: 'Trả lời trung bình', value: data.averageLatencyMs === null ? '–' : `${(data.averageLatencyMs / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giây` },
    { label: 'Được chấm đúng', value: count(data.ratedUp), note: `${count(data.ratedDown)} chấm sai` },
  ];

  return (
    <>
      {overBudget && (
        <p className="border-t border-slate-100 bg-amber-50 px-4 py-2 text-sm text-amber-800">Chi phí đã đạt {used}% ngân sách tháng.</p>
      )}
      <dl className="grid grid-cols-2 gap-px border-t border-slate-100 bg-slate-100">
        {tiles.map((tile) => (
          <div key={tile.label} className="flex flex-col gap-1 bg-white p-4">
            <dt className="text-sm text-slate-500">{tile.label}</dt>
            <dd className="font-heading text-xl font-semibold tabular-nums text-slate-900">{tile.value}</dd>
            {tile.note && <dd className="text-xs tabular-nums text-slate-500">{tile.note}</dd>}
          </div>
        ))}
      </dl>
      {used !== null && (
        <div className="border-t border-slate-100 px-4 py-3">
          <div className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div className={`h-full rounded-full ${overBudget ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${Math.min(100, used)}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-500">Đã dùng {used}% ngân sách tháng</p>
        </div>
      )}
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

// Mức dùng Trợ lý AI theo tháng của một doanh nghiệp (trong ngăn chi tiết): chỉ có số, chi phí là ước tính theo bảng giá trong mã
export function AssistantUsage({ orgId }: { orgId: number }) {
  const [month, setMonth] = useState(currentMonth);
  const usage = useQuery({
    queryKey: ['platform-org-assistant-usage', orgId, month],
    queryFn: () => getPlatformOrgAssistantUsage(orgId, month),
  });
  const data = usage.data;

  return (
    <div className="-mx-4">
      <div className="px-4 py-3">
        <MonthStepper value={month} onChange={(next) => next <= currentMonth() && setMonth(next)} className="w-full" />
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
      {data && <Report data={data} />}
    </div>
  );
}
