'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components';
import { Button, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { updatePlatformOrgAssistantSettings } from '@/actions';
import { showErrorToast, showSuccessToast } from '@/utils';
import type { PlatformAssistant, PlatformAssistantSettings } from '@/types';

const MAX_BUDGET = 10000;

// Ngăn chỉnh nhóm chức năng và ngân sách tháng riêng của một doanh nghiệp; mở lại thì form nạp lại
export function AssistantSettings({ orgId, status, onClose }: { orgId: number; status: PlatformAssistant; onClose: () => void }) {
  const qc = useQueryClient();
  const [disabled, setDisabled] = useState(status.disabledModules);
  const [budget, setBudget] = useState(status.monthlyBudgetUsd === null ? '' : String(status.monthlyBudgetUsd));
  const amount = budget.trim() === '' ? null : Number(budget);
  const budgetError = amount !== null && !(amount >= 0 && amount <= MAX_BUDGET) ? `Nhập từ 0 đến ${MAX_BUDGET}` : undefined;
  const changed = amount !== status.monthlyBudgetUsd || [...disabled].sort().join() !== [...status.disabledModules].sort().join();

  const save = useMutation({
    mutationFn: (body: PlatformAssistantSettings) => updatePlatformOrgAssistantSettings(orgId, body),
    onSuccess: (data) => {
      qc.setQueryData(['platform-org-assistant', orgId], data);
      qc.invalidateQueries({ queryKey: ['platform-org-assistant-usage', orgId] });
      qc.invalidateQueries({ queryKey: ['platform-org-audit-recent', orgId] });
      showSuccessToast('Đã lưu cài đặt trợ lý');
      onClose();
    },
    onError: (e) => showErrorToast(e),
  });

  return (
    <>
      <DrawerHeader compact title="Nhóm chức năng và ngân sách" onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-4 text-sm">
          <Input
            label="Ngân sách tháng (USD)"
            type="number"
            inputMode="decimal"
            min={0}
            max={MAX_BUDGET}
            step="0.5"
            placeholder={`Theo mức chung: ${status.defaultMonthlyBudgetUsd}`}
            title="Bỏ trống là theo mức chung. Nhập 0 là chặn nhắn tin."
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            error={budgetError}
            fullWidth
          />
          <fieldset className="divide-y divide-slate-100" title="Tắt nhóm Dự án thì câu hỏi theo dự án ở báo giá, sản xuất, kho cũng không chạy.">
            <legend className="pb-1 text-slate-500">Nhóm chức năng</legend>
            {status.modules.map((m) => (
              <label key={m.key} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 py-1">
                <span className={m.lockedOff ? 'text-slate-400' : 'text-slate-900'}>
                  {m.label}
                  {m.lockedOff && <span className="block text-xs">Máy chủ đang tắt khẩn</span>}
                </span>
                <input
                  type="checkbox"
                  className="size-5 flex-none accent-primary"
                  disabled={m.lockedOff}
                  checked={!m.lockedOff && !disabled.includes(m.key)}
                  onChange={(e) => setDisabled((list) => (e.target.checked ? list.filter((k) => k !== m.key) : [...list, m.key]))}
                />
              </label>
            ))}
          </fieldset>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" onClick={onClose}>
            Hủy
          </Button>
          <Button
            className="flex-1 md:flex-none"
            loading={save.isPending}
            disabled={!changed || !!budgetError}
            onClick={() => save.mutate({ disabledModules: disabled, monthlyBudgetUsd: amount })}
          >
            Lưu cài đặt
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}
