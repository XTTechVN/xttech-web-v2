'use client';

import { useState } from 'react';
import { Input } from '@/components';
import { Button, ConfirmDelete } from '@/components-remake';
import type { SupplierPriceTier } from '@/types';
import { buildStepTiers, generateStepThresholds, hasStepData, sanitizeMatrixInput } from './matrix-state';

const STEP_MM = 10;

interface Props {
  /** Trục đang tra theo độ dày tường */
  axis: 'x' | 'y';
  /** Ô giá hiện có của biến thể đang soạn */
  tiers: SupplierPriceTier[];
  variantKey: string | null;
  /** Cho giá âm (khoản phát sinh) */
  allowNegative: boolean;
  /** Ô giá mới của biến thể (thay toàn bộ ô cũ) */
  onGenerate: (tiers: SupplierPriceTier[]) => void;
  onClose: () => void;
}

const toNumber = (s: string): number | null => {
  const text = s.trim();
  if (text === '' || text === '-') return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
};

// Bảng nhập nhanh (mở từ nút "Sinh bậc mỗi 10 mm" ở tiêu đề khối Bảng giá): sinh các bậc độ dày tường mỗi 10 mm (vd 140 → 260), giá bậc đầu + mỗi bậc cộng thêm; hỏi lại nếu sẽ ghi đè ô đã có
export function MatrixStepGenerator({ axis, tiers, variantKey, allowNegative, onGenerate, onClose }: Props) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [startPrice, setStartPrice] = useState('');
  const [priceStep, setPriceStep] = useState('');
  const [confirming, setConfirming] = useState(false);

  const steps = generateStepThresholds({
    from: toNumber(from) ?? 0,
    to: toNumber(to) ?? 0,
    step: STEP_MM,
    startPrice: toNumber(startPrice),
    priceStep: toNumber(priceStep) ?? 0,
  });
  // Sản phẩm cơ bản không được giá âm (BE chặn): không sinh nếu bậc nào tính ra âm
  const hasNegativeResult = !allowNegative && steps.some((s) => s.price !== null && s.price < 0);

  const apply = () => {
    setConfirming(false);
    onGenerate(buildStepTiers(tiers, axis, steps, variantKey));
  };
  const submit = () => (hasStepData(tiers, axis) ? setConfirming(true) : apply());

  return (
    <div className="flex flex-col gap-3 rounded-control border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-semibold text-slate-700">Sinh bậc độ dày tường mỗi {STEP_MM} mm</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Input label="Từ (mm)" inputMode="numeric" className="text-right tabular-nums" value={from} placeholder="140" onChange={(e) => setFrom(sanitizeMatrixInput(e.target.value, false))} />
        <Input label="Đến (mm)" inputMode="numeric" className="text-right tabular-nums" value={to} placeholder="260" onChange={(e) => setTo(sanitizeMatrixInput(e.target.value, false))} />
        <Input
          label="Giá bậc đầu (VNĐ)"
          inputMode={allowNegative ? 'text' : 'numeric'}
          className="text-right tabular-nums"
          value={startPrice}
          placeholder="Báo giá riêng"
          onChange={(e) => setStartPrice(sanitizeMatrixInput(e.target.value, allowNegative))}
        />
        <Input
          label="Mỗi bậc cộng (VNĐ)"
          inputMode={allowNegative ? 'text' : 'numeric'}
          className="text-right tabular-nums"
          value={priceStep}
          placeholder="0"
          onChange={(e) => setPriceStep(sanitizeMatrixInput(e.target.value, allowNegative))}
        />
      </div>
      <p className="text-xs text-slate-500">
        {steps.length > 0
          ? `Sẽ tạo ${steps.length} bậc: ${steps[0].threshold} → ${steps[steps.length - 1].threshold} mm.`
          : 'Nhập "Từ" và "Đến" (Đến không nhỏ hơn Từ).'}
      </p>
      {hasNegativeResult && <p className="text-xs text-amber-800">Sản phẩm cơ bản không được giá âm: sửa giá bậc đầu hoặc mức cộng mỗi bậc.</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Đóng
        </Button>
        <Button disabled={steps.length === 0 || hasNegativeResult} onClick={submit}>
          Sinh bậc
        </Button>
      </div>

      <ConfirmDelete
        isOpen={confirming}
        title="Ghi đè bảng giá?"
        pending={false}
        tone="primary"
        confirmLabel="Ghi đè"
        warning=""
        onClose={() => setConfirming(false)}
        onConfirm={apply}
      >
        Bảng giá của biến thể này đã có bậc hoặc giá. Sinh bậc sẽ thay toàn bộ bằng{' '}
        <strong className="font-semibold text-slate-900">{steps.length}</strong> bậc mới. Thay đổi chỉ có hiệu lực sau khi bấm Lưu.
      </ConfirmDelete>
    </div>
  );
}
