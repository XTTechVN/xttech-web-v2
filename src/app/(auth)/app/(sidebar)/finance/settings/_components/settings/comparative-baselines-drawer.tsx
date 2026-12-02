'use client';

import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save } from 'lucide-react';
import { Alert, CurrencyInput, Input } from '@/components';
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  Select,
  TabState,
} from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { getComparativeBaselines, upsertComparativeBaselines } from '@/actions';
import type { ComparativeBaselineFormCode, ComparativeBaselineItem } from '@/types';
import { cn, getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';
import {
  COMPARATIVE_BASELINE_FORM_OPTIONS,
  COMPARATIVE_BASELINE_PRESETS,
} from './comparative-baselines.constants';

export interface ComparativeBaselinesDrawerProps {
  isOpen: boolean;
  fiscalYear: number;
  onClose: () => void;
}

interface BaselineDraftRow {
  indicatorCode: string;
  label: string;
  amount: number;
  note: string;
}

function BaselinesEditorBody({
  fiscalYear,
  formCode,
  initialItems,
  toolbar,
  onClose,
}: {
  fiscalYear: number;
  formCode: ComparativeBaselineFormCode;
  initialItems: ComparativeBaselineItem[];
  /** Ô chọn mẫu biểu và thông báo lỗi tải, nằm trong vùng cuộn của drawer */
  toolbar: React.ReactNode;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [newCode, setNewCode] = useState('');

  const [rows, setRows] = useState<BaselineDraftRow[]>(() => {
    const presets = COMPARATIVE_BASELINE_PRESETS[formCode] || [];
    const presetMap = new Map(presets.map((p) => [p.indicatorCode, p.label]));
    const byCode = new Map(initialItems.map((it) => [it.indicatorCode, it]));

    const seeded: BaselineDraftRow[] = presets.map((p) => {
      const found = byCode.get(p.indicatorCode);
      return {
        indicatorCode: p.indicatorCode,
        label: p.label,
        amount: found?.amount ?? 0,
        note: found?.note || '',
      };
    });

    const extra: BaselineDraftRow[] = initialItems
      .filter((it) => !presetMap.has(it.indicatorCode))
      .map((it) => ({
        indicatorCode: it.indicatorCode,
        label: `Chỉ tiêu [${it.indicatorCode}]`,
        amount: it.amount ?? 0,
        note: it.note || '',
      }));

    return [...seeded, ...extra];
  });

  const updateRow = (code: string, patch: Partial<BaselineDraftRow>) =>
    setRows((prev) => prev.map((r) => (r.indicatorCode === code ? { ...r, ...patch } : r)));

  const handleAddCustomIndicator = () => {
    const cleaned = newCode.trim();
    if (!cleaned) return;
    if (rows.some((r) => r.indicatorCode === cleaned)) {
      showErrorToast(`Chỉ tiêu [${cleaned}] đã tồn tại trong danh sách.`);
      return;
    }
    setRows((prev) => [
      ...prev,
      { indicatorCode: cleaned, label: `Chỉ tiêu [${cleaned}]`, amount: 0, note: '' },
    ]);
    setNewCode('');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await upsertComparativeBaselines({
        fiscalYear,
        formCode,
        items: rows.map((r) => ({
          indicatorCode: r.indicatorCode,
          amount: Math.round(r.amount || 0),
          note: r.note.trim() || null,
        })),
      });
      await queryClient.invalidateQueries({
        queryKey: ['finance', 'comparative-baselines', fiscalYear],
      });
      showSuccessToast(`Đã lưu số liệu so sánh năm trước (${formCode}) cho năm ${fiscalYear}`);
      onClose();
    } catch (err) {
      showErrorToast(err, 'Không thể lưu số liệu so sánh năm trước');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-3 pt-4">
          {toolbar}

          <Alert variant="info" title={`Số liệu cột "Năm trước" / "Số đầu năm" cho BCTC năm ${fiscalYear}`}>
            Dùng khi doanh nghiệp chuyển từ phần mềm khác sang XTTECH (chưa có sổ cái năm {fiscalYear - 1} trên hệ thống) để Bảng cân đối, KQKD và Lưu chuyển tiền tệ có cột so sánh hợp lệ.
          </Alert>

          <LedgerTable caption="Số liệu so sánh năm trước theo chỉ tiêu" tableClassName="min-w-176">
            <thead className={LEDGER_CLASS.head}>
              <tr>
                <th className={cn(LEDGER_CLASS.th, 'w-24')}>Mã số</th>
                <th className={LEDGER_CLASS.th}>Tên chỉ tiêu</th>
                <th className={cn(LEDGER_CLASS.th, 'w-48 text-right')}>Số tiền kỳ trước (VNĐ)</th>
                <th className={cn(LEDGER_CLASS.th, 'w-44')}>Ghi chú</th>
              </tr>
            </thead>
            <tbody className={LEDGER_CLASS.body}>
              {rows.map((row) => (
                <tr key={row.indicatorCode} className={LEDGER_CLASS.row}>
                  <td className={cn(LEDGER_CLASS.td, 'font-mono font-bold text-primary')}>
                    {row.indicatorCode}
                  </td>
                  <td className={cn(LEDGER_CLASS.td, 'font-medium text-slate-800')}>{row.label}</td>
                  <td className="px-3 py-2">
                    <CurrencyInput
                      value={row.amount || ''}
                      className="h-8 text-right font-mono text-xs tabular-nums"
                      disabled={saving}
                      onChange={(val) => updateRow(row.indicatorCode, { amount: val })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      value={row.note}
                      placeholder="Ghi chú..."
                      className="h-8 text-xs"
                      disabled={saving}
                      onChange={(e) => updateRow(row.indicatorCode, { note: e.target.value })}
                      fullWidth
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </LedgerTable>

          <div className="flex items-end gap-2">
            <Input
              label="Thêm mã chỉ tiêu khác"
              value={newCode}
              placeholder="VD: 131, 211..."
              onChange={(e) => setNewCode(e.target.value)}
              className="w-44"
            />
            <Button
              variant="outline"
              disabled={!newCode.trim()}
              onClick={handleAddCustomIndicator}
              icon={<Plus size={16} />}
            >
              Thêm
            </Button>
          </div>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Đóng
          </Button>
          <Button loading={saving} onClick={handleSave} icon={<Save size={16} />} className="flex-1 md:flex-none">
            Lưu số liệu so sánh
          </Button>
        </div>
      </DrawerFooter>
    </div>
  );
}

export function ComparativeBaselinesDrawer({
  isOpen,
  fiscalYear,
  onClose,
}: ComparativeBaselinesDrawerProps) {
  const [formCode, setFormCode] = useState<ComparativeBaselineFormCode>('B01_DN');
  const title = `Số liệu So sánh Năm trước (BCTC ${fiscalYear})`;

  const { data, isLoading, isError, error, dataUpdatedAt } = useQuery({
    queryKey: ['finance', 'comparative-baselines', fiscalYear, formCode],
    queryFn: () => getComparativeBaselines({ fiscalYear, formCode }),
    enabled: isOpen,
  });

  const items = useMemo(() => data?.items || [], [data?.items]);

  const toolbar = (
    <>
      <Select
        side
        label="Chọn mẫu biểu BCTC"
        value={formCode}
        onChange={(value) => setFormCode(value as ComparativeBaselineFormCode)}
        options={COMPARATIVE_BASELINE_FORM_OPTIONS}
      />
      {isError && (
        <Alert variant="danger" title="Không thể tải số liệu so sánh">
          {getErrorMessage(error)}
        </Alert>
      )}
    </>
  );

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={title} width={900}>
      <DrawerHeader compact title={title} onClose={onClose} />
      {isOpen &&
        (isLoading ? (
          <DrawerBody>
            <div className="space-y-3 pt-4">
              {toolbar}
              <TabState loading empty={false} emptyText="">
                {null}
              </TabState>
            </div>
          </DrawerBody>
        ) : (
          <BaselinesEditorBody
            key={`${fiscalYear}-${formCode}-${dataUpdatedAt}`}
            fiscalYear={fiscalYear}
            formCode={formCode}
            initialItems={items}
            toolbar={toolbar}
            onClose={onClose}
          />
        ))}
    </Drawer>
  );
}
