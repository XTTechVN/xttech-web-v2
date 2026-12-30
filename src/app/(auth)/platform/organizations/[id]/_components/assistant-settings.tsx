'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components';
import { Button } from '@/components-remake';
import { updatePlatformOrgAssistantSettings } from '@/actions';
import { showErrorToast, showSuccessToast } from '@/utils';
import type { PlatformAssistant, PlatformAssistantSettings } from '@/types';

const MAX_BUDGET = 10000;

// Nhóm chức năng và ngân sách tháng riêng của một doanh nghiệp. Gán `key={orgId}`: đổi doanh nghiệp thì form nạp lại.
export function AssistantSettings({ orgId, status }: { orgId: number; status: PlatformAssistant }) {
  const qc = useQueryClient();
  const [disabled, setDisabled] = useState(status.disabledModules);
  const [budget, setBudget] = useState(status.monthlyBudgetUsd === null ? '' : String(status.monthlyBudgetUsd));
  const amount = budget.trim() === '' ? null : Number(budget);
  const budgetError = amount !== null && !(amount >= 0 && amount <= MAX_BUDGET) ? `Nhập từ 0 đến ${MAX_BUDGET}` : undefined;
  const changed = amount !== status.monthlyBudgetUsd || [...disabled].sort().join() !== [...status.disabledModules].sort().join();
  const offCount = status.modules.filter((m) => m.lockedOff || status.disabledModules.includes(m.key)).length;

  const save = useMutation({
    mutationFn: (body: PlatformAssistantSettings) => updatePlatformOrgAssistantSettings(orgId, body),
    onSuccess: (data) => {
      qc.setQueryData(['platform-org-assistant', orgId], data);
      qc.invalidateQueries({ queryKey: ['platform-org-assistant-usage', orgId] });
      qc.invalidateQueries({ queryKey: ['platform-org-audit-recent', orgId] });
      showSuccessToast('Đã lưu cài đặt trợ lý');
    },
    onError: (e) => showErrorToast(e),
  });

  return (
    <section aria-labelledby="org-assistant-settings" className="rounded-block border border-slate-200/80 bg-white text-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <h2 id="org-assistant-settings" className="font-semibold text-slate-900">
          Nhóm chức năng và ngân sách
        </h2>
        <span className="text-xs text-slate-500">{offCount ? `Đang tắt ${offCount} nhóm` : 'Đủ nhóm'}</span>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <fieldset className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">
          <legend className="pb-2 text-slate-500">Bỏ chọn để tắt. Tắt nhóm Dự án thì câu hỏi theo dự án ở báo giá, sản xuất, kho cũng không chạy.</legend>
          {status.modules.map((m) => (
            <label key={m.key} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-slate-200 px-3 py-1">
              <input
                type="checkbox"
                className="size-5 flex-none accent-primary"
                disabled={m.lockedOff}
                checked={!m.lockedOff && !disabled.includes(m.key)}
                onChange={(e) => setDisabled((list) => (e.target.checked ? list.filter((k) => k !== m.key) : [...list, m.key]))}
              />
              <span className={m.lockedOff ? 'text-slate-400' : 'text-slate-900'}>
                {m.label}
                {m.lockedOff && <span className="block text-xs">Máy chủ đang tắt khẩn</span>}
              </span>
            </label>
          ))}
        </fieldset>
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 md:flex-row md:items-end md:justify-between">
          <div className="md:w-72">
            <Input
              label="Ngân sách tháng (USD)"
              type="number"
              inputMode="decimal"
              min={0}
              max={MAX_BUDGET}
              step="0.5"
              placeholder={`Theo mức chung: ${status.defaultMonthlyBudgetUsd}`}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              error={budgetError}
            />
            <p className="mt-1 text-xs text-slate-500">Bỏ trống là theo mức chung. Nhập 0 là chặn nhắn tin.</p>
          </div>
          <Button
            className="self-end"
            loading={save.isPending}
            disabled={!changed || !!budgetError}
            onClick={() => save.mutate({ disabledModules: disabled, monthlyBudgetUsd: amount })}
          >
            Lưu cài đặt
          </Button>
        </div>
      </div>
    </section>
  );
}
