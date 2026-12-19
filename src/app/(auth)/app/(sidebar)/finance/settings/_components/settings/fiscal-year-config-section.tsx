'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { AlertTriangle, FileSpreadsheet, RefreshCw, Save } from 'lucide-react';
import { Alert, CurrencyInput, Input } from '@/components';
import { Button, Select, TabState, Tag } from '@/components-remake';
import { getFiscalYearConfigs, upsertFiscalYearConfig } from '@/actions';
import { FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import { getOverheadBasisOptions, OVERHEAD_ALLOCATION_BASIS_MAP } from '@/config/finance-overhead';
import { useCan } from '@/hooks';
import { useFinanceSetting } from '@/hooks/finance';
import type { FiscalYearConfig, OverheadAllocationBasis } from '@/types';
import { formatCurrency, getErrorCode, showErrorToast, showSuccessToast } from '@/utils';
import { getOverheadErrorMessage } from '@/utils/finance';
import { ComparativeBaselinesDrawer } from './comparative-baselines-drawer';
import { OverheadPolicySection, useOverheadPolicy } from './overhead-rules';

function FiscalYearEditorForm({
  config,
  year,
  onOpenBaselines,
}: {
  config: FiscalYearConfig | null;
  year: number;
  onOpenBaselines: () => void;
}) {
  const { can } = useCan();
  const canManage = can('finance_setting:manage') || can('finance_period:lock');
  const queryClient = useQueryClient();
  const initialBasis: OverheadAllocationBasis =
    config?.overheadAllocationBasis || 'direct_cost_621_622';
  const [basis, setBasis] = useState<OverheadAllocationBasis>(initialBasis);
  const [priorRevenue, setPriorRevenue] = useState<number>(config?.priorYearRevenue ?? 0);
  const [citRate, setCitRate] = useState<string>(String(config?.citRatePercent ?? 20));
  const [lossCarryforward, setLossCarryforward] = useState<number>(
    config?.lossCarryforwardAmount ?? 0,
  );
  const [openingVatCredit22, setOpeningVatCredit22] = useState<number>(
    config?.openingVatCredit22 ?? 0,
  );
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const regime = useFinanceSetting()?.accountingRegime ?? null;
  const policy = useOverheadPolicy(config);

  const [reasonError, setReasonError] = useState('');
  const reasonRef = useRef<HTMLInputElement>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedReason = reason.trim();
    setReasonError('');
    setSaveError('');
    setSaving(true);
    try {
      await upsertFiscalYearConfig(year, {
        overheadAllocationBasis: basis,
        priorYearRevenue: priorRevenue > 0 ? priorRevenue : null,
        citRatePercent: Number(citRate) || 20,
        lossCarryforwardAmount: lossCarryforward,
        openingVatCredit22,
        ...policy.payload(regime),
        reason: cleanedReason || undefined,
      });
      setReason('');
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(`Đã lưu cấu hình năm tài chính ${year}`);
    } catch (err) {
      const known = getOverheadErrorMessage(err);
      const code = getErrorCode(err);
      if (code === 'ALLOCATION_BASIS_CHANGE_REASON_REQUIRED' || code === 'CAPACITY_CHANGE_REASON_REQUIRED') {
        // Năm đã có phân bổ: bắt buộc lý do, đưa người dùng về ô lý do để nhập rồi lưu lại
        setReasonError(known ?? 'Cần nhập lý do tối thiểu 5 ký tự.');
        reasonRef.current?.focus();
      } else if (known) setSaveError(known);
      else showErrorToast(err, 'Không thể lưu cấu hình năm tài chính');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 rounded-block border border-slate-200/80 bg-white p-4 text-xs md:p-5">
      <fieldset disabled={!canManage} className="min-w-0 space-y-4 border-0 p-0 m-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Cấu hình Tiêu thức Phân bổ 627/154 &amp; Tham số TNDN Năm {year}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Tiêu thức phân bổ chi phí sản xuất chung được khóa cố định theo năm tài chính để đảm bảo nhất quán giá thành công trình.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Tag tone={FINANCE_BADGE_TONE_MAP[OVERHEAD_ALLOCATION_BASIS_MAP[initialBasis].variant]}>
              {OVERHEAD_ALLOCATION_BASIS_MAP[initialBasis].shortLabel || OVERHEAD_ALLOCATION_BASIS_MAP[initialBasis].label}
            </Tag>
            {config?.basisChangedMidYear && <Tag tone="amber">Đã đổi tiêu thức giữa năm</Tag>}
          </div>
        </div>

        {config?.basisChangedMidYear && config.basisChangeDisclosure && (
          <Alert
            variant="warning"
            title="Thuyết minh thay đổi chính sách phân bổ giữa năm"
            icon={<AlertTriangle size={15} />}
          >
            {config.basisChangeDisclosure}
          </Alert>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Tiêu thức phân bổ chi phí chung (TK 627 / 154) *"
            value={basis}
            onChange={(value) => setBasis(value as OverheadAllocationBasis)}
            options={getOverheadBasisOptions(regime)}
            disabled={saving}
          />
          <Input
            label="Thuế suất TNDN áp dụng (%) — tham khảo năm"
            type="number"
            min={0}
            max={50}
            step={0.5}
            value={citRate}
            onChange={(e) => setCitRate(e.target.value)}
            disabled={saving}
            fullWidth
          />
          <CurrencyInput
            label="Tổng doanh thu năm liền kề trước (VNĐ)"
            value={priorRevenue}
            onChange={setPriorRevenue}
            disabled={saving}
            fullWidth
          />
          <CurrencyInput
            label="Số lỗ kết chuyển từ các năm trước (VNĐ)"
            value={lossCarryforward}
            onChange={setLossCarryforward}
            disabled={saving}
            fullWidth
          />
          <CurrencyInput
            label="Thuế GTGT còn được khấu trừ kỳ trước chuyển sang — Chỉ tiêu [22] (VNĐ)"
            value={openingVatCredit22}
            onChange={setOpeningVatCredit22}
            disabled={saving}
            fullWidth
          />
        </div>

        <OverheadPolicySection policy={policy} regime={regime} disabled={saving} />

        {priorRevenue > 0 && (
          <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">
            Doanh thu năm trước: <strong>{formatCurrency(priorRevenue)}</strong> — theo Luật TNDN 67/2025/QH15: ≤ 3 tỷ (15%), &gt; 3–50 tỷ (17%), &gt; 50 tỷ (20%).
          </div>
        )}

        {saveError && <Alert variant="danger">{saveError}</Alert>}

        <Input
          ref={reasonRef}
          label="Lý do thay đổi chính sách phân bổ (Tùy chọn; bắt buộc ≥ 5 ký tự nếu năm đã có phân bổ)"
          error={reasonError || undefined}
          value={reason}
          placeholder="VD: Thống nhất phân bổ theo chi phí NVL + Nhân công trực tiếp từ kỳ kế toán..."
          onChange={(e) => setReason(e.target.value)}
          disabled={saving}
          fullWidth
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <Button variant="outline" onClick={onOpenBaselines} icon={<FileSpreadsheet size={16} />}>
            Số liệu so sánh năm trước (B01 / B02 / B03)
          </Button>
          {canManage && (
            <Button type="submit" loading={saving} icon={<Save size={16} />}>
              {`Lưu cấu hình Năm ${year}`}
            </Button>
          )}
        </div>
      </fieldset>
    </form>
  );
}

export function FiscalYearConfigSection() {
  const currentYear = dayjs().year();
  const [year, setYear] = useState<number>(currentYear);
  const [baselinesOpen, setBaselinesOpen] = useState(false);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['finance', 'fiscal-year-configs', year],
    queryFn: () => getFiscalYearConfigs({ fiscalYear: year }),
  });

  const activeConfig = useMemo(
    () => (data?.items || []).find((c) => c.fiscalYear === year) || null,
    [data?.items, year],
  );

  const yearOptions = [currentYear - 1, currentYear, currentYear + 1].map((y) => ({
    value: String(y),
    label: `Năm tài chính ${y}`,
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="w-56">
          <Select
            label="Năm tài chính"
            value={String(year)}
            onChange={(value) => setYear(Number(value))}
            options={yearOptions}
          />
        </div>
        <Button
          variant="outline"
          onClick={() => refetch()}
          iconOnly="mobile"
          icon={<RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />}
        >
          Làm mới
        </Button>
      </div>

      <TabState loading={isLoading} error={isError} onRetry={() => refetch()} empty={false} emptyText="">
        <FiscalYearEditorForm
          key={`${year}-${activeConfig?.updatedAt || 'new'}`}
          config={activeConfig}
          year={year}
          onOpenBaselines={() => setBaselinesOpen(true)}
        />
      </TabState>

      <ComparativeBaselinesDrawer
        isOpen={baselinesOpen}
        fiscalYear={year}
        onClose={() => setBaselinesOpen(false)}
      />
    </div>
  );
}
