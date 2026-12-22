'use client';

interface Props {
  showUnit: boolean;
  unitConfirmed: boolean;
  onUnitChange: (value: boolean) => void;
  showPricing: boolean;
  pricingConfirmed: boolean;
  onPricingChange: (value: boolean) => void;
  disabled?: boolean;
}

function ConfirmRow({ checked, onChange, disabled, children }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-block border border-amber-200 bg-amber-50/60 px-3 py-2.5 text-sm text-slate-800 has-disabled:cursor-not-allowed has-disabled:opacity-60">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 flex-none cursor-pointer accent-primary disabled:cursor-not-allowed"
      />
      <span className="min-w-0">{children}</span>
    </label>
  );
}

// Các cờ xác nhận bắt buộc trước khi áp dụng: lệch đơn vị, đổi nhóm tính tiền / giá nhập 0
export function ReplaceConfirms({ showUnit, unitConfirmed, onUnitChange, showPricing, pricingConfirmed, onPricingChange, disabled }: Props) {
  if (!showUnit && !showPricing) return null;
  return (
    <div className="flex flex-col gap-2">
      {showUnit && (
        <ConfirmRow checked={unitConfirmed} onChange={onUnitChange} disabled={disabled}>
          Tôi đã biết <strong>đơn vị tính của hai phụ kiện khác nhau</strong>; số lượng trong combo được giữ nguyên, không quy đổi.
        </ConfirmRow>
      )}
      {showPricing && (
        <ConfirmRow checked={pricingConfirmed} onChange={onPricingChange} disabled={disabled}>
          Tôi đã đọc cảnh báo về <strong>nhóm tính tiền / giá nhập</strong> của phụ kiện mới và chấp nhận ảnh hưởng đến BOM, báo giá mới.
        </ConfirmRow>
      )}
    </div>
  );
}
