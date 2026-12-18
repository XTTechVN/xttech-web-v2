'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, RotateCcw } from 'lucide-react';
import { getProjects } from '@/actions';
import { Alert } from '@/components';
import { Button, Select } from '@/components-remake';
import type { OverheadAllocationProjectShare } from '@/types';
import { OverheadAdjustmentRow } from './overhead-adjustment-row';
import {
  buildRows,
  deviatingRows,
  evaluateRows,
  type OverheadAdjustmentControls,
  type OverheadAdjustmentDraft,
} from './overhead-adjustments';

export interface OverheadAdjustmentEditorProps {
  shares: OverheadAllocationProjectShare[];
  controls: OverheadAdjustmentControls;
  /** Đã có quy tắc tiêu thức theo nhóm TK: cơ sở tay chỉ áp cho nhóm dùng Nhập tay */
  hasRules?: boolean;
}

const PROJECT_LIMIT = 200;

function toRecord(rows: OverheadAdjustmentDraft[]): Record<number, OverheadAdjustmentDraft> {
  return Object.fromEntries(rows.map((r) => [r.projectId, r]));
}

/** Điều chỉnh tay theo công trình: tích tham gia, cơ sở nhập tay, ghi chú; "Áp dụng" gửi lại bản xem trước. Cha đặt `key` theo `controls.version` */
export function OverheadAdjustmentEditor({ shares, controls, hasRules = false }: OverheadAdjustmentEditorProps) {
  const { applied, applying, onApply, onReset, onDirtyChange } = controls;
  const [drafts, setDrafts] = useState<Record<number, OverheadAdjustmentDraft>>(() => toRecord(applied));
  const [pickerKey, setPickerKey] = useState(0);

  const projectsQuery = useQuery({
    queryKey: ['finance', 'overhead-projects', PROJECT_LIMIT],
    queryFn: () => getProjects({ limit: PROJECT_LIMIT }),
    staleTime: 60_000,
  });

  const rows = useMemo(() => buildRows(shares, drafts), [shares, drafts]);
  const state = useMemo(() => evaluateRows(rows, shares, applied), [rows, shares, applied]);

  const commit = (next: Record<number, OverheadAdjustmentDraft>) => {
    setDrafts(next);
    onDirtyChange(evaluateRows(buildRows(shares, next), shares, applied).dirty);
  };

  const patchRow = (row: OverheadAdjustmentDraft, patch: Partial<OverheadAdjustmentDraft>) =>
    commit({ ...drafts, [row.projectId]: { ...row, ...patch } });

  const removeRow = (projectId: number) => {
    const next = { ...drafts };
    delete next[projectId];
    commit(next);
  };

  const projectOptions = useMemo(() => {
    const shown = new Set(rows.map((r) => r.projectId));
    return (projectsQuery.data?.items ?? [])
      .filter((p) => !shown.has(p.id))
      .map((p) => ({ value: String(p.id), label: `${p.code} - ${p.name}` }));
  }, [projectsQuery.data, rows]);

  const addProject = (value: string) => {
    const project = projectsQuery.data?.items.find((p) => String(p.id) === value);
    if (!project) return;
    commit({
      ...drafts,
      [project.id]: { projectId: project.id, code: project.code, name: project.name, included: true, manualDriver: '', note: '' },
    });
    setPickerKey((k) => k + 1);
  };

  return (
    <section className="space-y-3 rounded-block border border-slate-200/80 bg-white p-4" aria-label="Điều chỉnh tay theo công trình">
      <div>
        <h3 className="font-heading text-sm font-semibold text-slate-800">Điều chỉnh tay theo công trình</h3>
        <p className="mt-1 text-xs text-slate-500">
          Bỏ tích để loại công trình khỏi phân bổ. <strong>Cơ sở nhập tay</strong> là số đo tự chọn (giờ công, m², đồng...), không phải số tiền sổ cái; nếu nhập cho một công trình thì mọi công trình tham gia đều phải nhập, cùng một đơn vị. Ghi chú bắt buộc khi loại công trình hoặc nhập cơ sở tay.
          {hasRules && ' Đã có quy tắc theo nhóm tài khoản: giá trị nhập tay chỉ áp cho nhóm dùng tiêu thức Nhập tay, các nhóm khác vẫn theo sổ cái.'}
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-400">Chưa có công trình nào để điều chỉnh.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-control border border-slate-200/80">
          {rows.map((row) => (
            <OverheadAdjustmentRow
              key={row.projectId}
              row={row}
              error={state.errors[row.projectId]}
              removable={state.extraIds.has(row.projectId)}
              onChange={(patch) => patchRow(row, patch)}
              onRemove={() => removeRow(row.projectId)}
            />
          ))}
        </ul>
      )}

      <Select
        key={pickerKey}
        label="Thêm công trình chưa có chi phí trong kỳ"
        value=""
        options={projectOptions}
        onChange={addProject}
        loading={projectsQuery.isLoading}
        placeholder="Chọn công trình (cần nhập cơ sở tay)"
        searchable
      />
      {(projectsQuery.data?.meta.next ?? false) && (
        <p className="text-xs text-slate-500">Danh sách chỉ hiện {PROJECT_LIMIT} công trình đầu tiên.</p>
      )}

      {state.dirty && !state.hasError && (
        <Alert variant="info">Có thay đổi chưa áp dụng. Bấm Áp dụng để xem số chia mới; nút chạy phân bổ tạm khóa.</Alert>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
        <Button variant="outline" icon={<RotateCcw size={16} />} disabled={applying} onClick={onReset}>
          Khôi phục theo sổ cái
        </Button>
        <Button
          icon={<Check size={16} />}
          loading={applying}
          disabled={state.hasError || !state.dirty}
          onClick={() => onApply(deviatingRows(rows))}
        >
          Áp dụng
        </Button>
      </div>
    </section>
  );
}
