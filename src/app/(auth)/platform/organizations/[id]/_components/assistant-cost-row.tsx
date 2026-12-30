'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Drawer, DrawerBody, DrawerHeader } from '@/components-remake';
import { getPlatformOrgAssistantUsage } from '@/actions';
import { currentMonth } from '@/utils';
import { AssistantUsage } from './assistant-usage';

const WARN_RATIO = 0.8;
const num = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

// Dòng chi phí trợ lý tháng này; bảng theo tháng, công cụ, chấm điểm mở trong ngăn
export function AssistantCostRow({ orgId }: { orgId: number }) {
  const [open, setOpen] = useState(false);
  const month = currentMonth();
  const usage = useQuery({ queryKey: ['platform-org-assistant-usage', orgId, month], queryFn: () => getPlatformOrgAssistantUsage(orgId, month) });
  const u = usage.data;
  const warn = !!u && u.budgetUsd > 0 && u.costUsd / u.budgetUsd >= WARN_RATIO;
  const close = () => setOpen(false);

  return (
    <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 text-sm">
      <div className="min-w-0">
        <p className="text-slate-900">Chi phí tháng này</p>
        <p className="text-xs tabular-nums text-slate-500">
          {u ? `${num(u.userMessages)} tin · ${num(u.activeUsers)} người dùng · ${num(u.failedAnswers)} lỗi` : usage.isError ? 'Không tải được' : '…'}
        </p>
      </div>
      <div className="flex flex-none items-center gap-1">
        {u && (
          <span className={`tabular-nums ${warn ? 'font-medium text-amber-700' : 'text-slate-600'}`}>
            {num(u.costUsd)} / {num(u.budgetUsd)} USD
          </span>
        )}
        <button type="button" onClick={() => setOpen(true)} className="-mr-2 min-h-11 cursor-pointer rounded-control px-2 font-medium text-primary hover:bg-slate-50">
          Chi tiết
        </button>
      </div>
      <Drawer isOpen={open} onClose={close} label="Mức dùng trợ lý">
        {open && (
          <>
            <DrawerHeader compact title="Mức dùng trợ lý" onClose={close} />
            <DrawerBody>
              <AssistantUsage orgId={orgId} />
            </DrawerBody>
          </>
        )}
      </Drawer>
    </div>
  );
}
