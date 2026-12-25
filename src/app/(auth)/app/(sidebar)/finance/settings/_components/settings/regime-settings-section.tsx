'use client';

import React, { useState } from 'react';
import { CheckCircle2, Save, Sparkles } from 'lucide-react';
import { Alert, CurrencyInput, Input, Switch } from '@/components';
import { Button, ConfirmDelete, Select, Tag } from '@/components-remake';
import { seedFinanceDefaults, updateFinanceSetting } from '@/actions';
import {
  ACCOUNTING_REGIME_MAP,
  ACCOUNTING_REGIME_OPTIONS,
  FINANCE_BADGE_TONE_MAP,
} from '@/config/finance';
import { useCan } from '@/hooks';
import type {
  AccountingRegime,
  FinanceSeedResult,
  FinanceSetting,
} from '@/types';
import { cn, showErrorToast, showSuccessToast } from '@/utils';
import { OpeningBalanceBanner } from './opening-balance-banner';
import { RegimeHelpTooltip } from './regime-help-tooltip';
import { SettlementToleranceFields, type SettlementTolerance } from './settlement-tolerance-fields';

interface RegimeSettingsSectionProps {
  setting: FinanceSetting | null;
  onRefreshMaster: () => Promise<void> | void;
  onOpenOpeningBalance: () => void;
}

export function RegimeSettingsSection({
  setting,
  onRefreshMaster,
  onOpenOpeningBalance,
}: RegimeSettingsSectionProps) {
  const canManage = useCan().can('finance_setting:manage');
  const [regime, setRegime] = useState<AccountingRegime>(setting?.accountingRegime || 'tt99');
  const [fiscalStartMonth, setFiscalStartMonth] = useState(String(setting?.fiscalYearStartMonth ?? 1));
  const [nonCashThreshold, setNonCashThreshold] = useState<number>(setting?.nonCashVatThreshold ?? 5_000_000);
  const [enforceMakerChecker, setEnforceMakerChecker] = useState<boolean>(
    setting?.enforceMakerChecker ?? true,
  );
  const [nonInvoiceMedium, setNonInvoiceMedium] = useState<number>(
    setting?.nonInvoiceMediumThreshold ?? 500_000,
  );
  const [nonInvoiceLarge, setNonInvoiceLarge] = useState<number>(
    setting?.nonInvoiceLargeThreshold ?? 2_000_000,
  );
  const [defaultCashCode, setDefaultCashCode] = useState(setting?.defaultCashAccountCode || '1111');
  const [defaultBankCode, setDefaultBankCode] = useState(setting?.defaultBankAccountCode || '1121');
  const [defaultVatInCode, setDefaultVatInCode] = useState(setting?.defaultVatInputCode || '1331');
  const [defaultVatOutCode, setDefaultVatOutCode] = useState(setting?.defaultVatOutputCode || '33311');
  const [tolerance, setTolerance] = useState<SettlementTolerance>({
    percent: String(setting?.settlementTolerancePercent ?? 2),
    amount: setting?.settlementToleranceAmount ?? 100_000,
    invoiceCap: setting?.settlementInvoiceCap ?? 5_000_000,
    lumpThreshold: setting?.settlementLumpThreshold ?? 500_000,
    weightPercent: String(setting?.settlementWeightPercent ?? 5),
    yearEndThreshold: setting?.settlementYearEndThreshold ?? 20_000_000,
  });
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmSeedOpen, setConfirmSeedOpen] = useState(false);
  const [seedResult, setSeedResult] = useState<FinanceSeedResult | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tolerance.percent.trim() || !tolerance.weightPercent.trim()) {
      showErrorToast(null, 'Nhập đủ dung sai (%) và mức lệch so với barem (%)');
      return;
    }
    setSaving(true);
    try {
      await updateFinanceSetting({
        accountingRegime: regime,
        fiscalYearStartMonth: Number(fiscalStartMonth) || 1,
        nonCashVatThreshold: nonCashThreshold,
        enforceMakerChecker,
        settlementTolerancePercent: Number(tolerance.percent) || 0,
        settlementToleranceAmount: tolerance.amount,
        settlementInvoiceCap: tolerance.invoiceCap,
        settlementLumpThreshold: tolerance.lumpThreshold,
        settlementWeightPercent: Number(tolerance.weightPercent) || 0,
        settlementYearEndThreshold: tolerance.yearEndThreshold,
        nonInvoiceMediumThreshold: nonInvoiceMedium,
        nonInvoiceLargeThreshold: nonInvoiceLarge,
        defaultCashAccountCode: defaultCashCode.trim() || '1111',
        defaultBankAccountCode: defaultBankCode.trim() || '1121',
        defaultVatInputCode: defaultVatInCode.trim() || '1331',
        defaultVatOutputCode: defaultVatOutCode.trim() || '33311',
      });
      showSuccessToast('Đã cập nhật cấu hình chế độ kế toán');
      await onRefreshMaster();
    } catch (err) {
      showErrorToast(err, 'Không thể cập nhật cấu hình kế toán');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      const res = await seedFinanceDefaults(regime);
      setSeedResult(res);
      setConfirmSeedOpen(false);
      showSuccessToast(res.message || 'Đã khởi tạo dữ liệu kế toán chuẩn thành công');
      await onRefreshMaster();
    } catch (err) {
      showErrorToast(err, 'Không thể khởi tạo dữ liệu mặc định');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSave} className="space-y-4 rounded-block border border-slate-200/80 bg-white p-4 md:p-5">
        <fieldset disabled={!canManage} className="min-w-0 space-y-4 border-0 p-0 m-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-sm font-bold text-slate-900">Chế độ Kế toán &amp; Ngưỡng Thuế Doanh nghiệp</h4>
                <RegimeHelpTooltip />
              </div>
              <p className="text-xs text-slate-500">
                Lựa chọn Thông tư 99/2025 hoặc Thông tư 133 áp dụng cho toàn hệ thống sổ sách và báo cáo
              </p>
            </div>
            <Tag tone={FINANCE_BADGE_TONE_MAP.primary}>
              {`Hiện tại: ${(ACCOUNTING_REGIME_MAP[setting?.accountingRegime || 'tt99'] ?? ACCOUNTING_REGIME_MAP.tt99).shortLabel}`}
            </Tag>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ACCOUNTING_REGIME_OPTIONS.map((opt) => {
              const meta = ACCOUNTING_REGIME_MAP[opt.value];
              const active = regime === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRegime(opt.value)}
                  className={cn(
                    'p-4 rounded-xl border text-left transition cursor-pointer',
                    active ? 'border-primary bg-primary/5 ring-1 ring-primary/30' : 'border-slate-200 hover:border-slate-300 bg-white',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{meta.label}</span>
                    {active && <CheckCircle2 size={16} className="text-primary shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{meta.description}</p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Select
              label="Tháng bắt đầu năm tài chính"
              value={fiscalStartMonth}
              onChange={setFiscalStartMonth}
              options={Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `Tháng ${i + 1}` }))}
              disabled={!canManage}
            />
            <CurrencyInput label="Ngưỡng thanh toán không dùng tiền mặt (VNĐ)" value={nonCashThreshold} onChange={setNonCashThreshold} fullWidth />
            <Input label="TK Tiền mặt mặc định" value={defaultCashCode} onChange={(e) => setDefaultCashCode(e.target.value)} fullWidth />
            <Input label="TK Ngân hàng mặc định" value={defaultBankCode} onChange={(e) => setDefaultBankCode(e.target.value)} fullWidth />
            <Input label="TK GTGT Đầu vào mặc định" value={defaultVatInCode} onChange={(e) => setDefaultVatInCode(e.target.value)} fullWidth />
            <Input label="TK GTGT Đầu ra mặc định" value={defaultVatOutCode} onChange={(e) => setDefaultVatOutCode(e.target.value)} fullWidth />
            <CurrencyInput label="Ngưỡng chứng từ nội bộ Mức TB (VNĐ)" value={nonInvoiceMedium} onChange={setNonInvoiceMedium} fullWidth />
            <CurrencyInput label="Ngưỡng chứng từ nội bộ Mức Lớn (VNĐ)" value={nonInvoiceLarge} onChange={setNonInvoiceLarge} fullWidth />
          </div>

          <SettlementToleranceFields value={tolerance} onChange={setTolerance} />

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900">
                Bắt buộc tách quyền Người lập ≠ Người ghi sổ (Maker-Checker)
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Khi bật: người lập chứng từ chỉ có thể Lưu nháp; phải do một nhân sự khác có quyền Ghi sổ kiểm tra và Post GL.
              </div>
            </div>
            <Switch
              label={enforceMakerChecker ? 'Đang bật' : 'Đang tắt'}
              checked={enforceMakerChecker}
              onChange={(e) => setEnforceMakerChecker(e.target.checked)}
            />
          </div>

          {canManage && (
            <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
              <Button variant="outline" onClick={() => setConfirmSeedOpen(true)} icon={<Sparkles size={16} />}>
                {`Khởi tạo / Bổ sung Dữ liệu Chuẩn (${regime.toUpperCase()})`}
              </Button>
              <Button type="submit" loading={saving} icon={<Save size={16} />}>
                Lưu thiết lập kế toán
              </Button>
            </div>
          )}
        </fieldset>
      </form>

      {seedResult && (
        <Alert variant="success" title="Kết quả khởi tạo dữ liệu chuẩn">
          Tài khoản tạo mới: {seedResult.accountsCreated} (bỏ qua {seedResult.accountsSkipped}) • Khoản mục: {seedResult.costItemsCreated} • Mẫu định khoản: {seedResult.templatesCreated}.
        </Alert>
      )}

      <OpeningBalanceBanner onOpenOpeningBalance={onOpenOpeningBalance} />

      <ConfirmDelete
        isOpen={confirmSeedOpen}
        onClose={() => setConfirmSeedOpen(false)}
        tone="primary"
        warning=""
        confirmLabel="Khởi tạo dữ liệu chuẩn"
        title={`Khởi tạo danh mục chuẩn theo ${regime.toUpperCase()}`}
        pending={seeding}
        onConfirm={handleSeedDefaults}
      >
        Hệ thống sẽ bổ sung các tài khoản kế toán (gồm TK 1111), khoản mục chi phí nhôm kính và mẫu định khoản nhanh còn thiếu (không ghi đè dữ liệu đã có).
      </ConfirmDelete>
    </div>
  );
}
