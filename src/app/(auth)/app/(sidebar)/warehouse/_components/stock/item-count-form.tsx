'use client';

import { useState } from 'react';
import { Alert, Input, Textarea } from '@/components';
import { InfoRow } from '@/components-remake';
import {
  NO_LEDGER_HINT,
  REASON_MAX_LENGTH,
  REASON_MIN_LENGTH,
  StockCountDiff,
  buildStockCountPayload,
  evaluateStockCountLine,
  patchStockCountDraft,
  type StockCountDraft,
} from '@/components/warehouse/stock-count';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { StockCountCreatePayload, WarehouseItem } from '@/types';
import { money, num } from '../format';

export const ITEM_COUNT_FORM_ID = 'item-count-form';

interface Props {
  item: WarehouseItem;
  errorMessage: string | null;
  onSubmit: (payload: StockCountCreatePayload) => void;
}

// Cân kho một mặt hàng ngay trong drawer; tồn chỉ đổi qua phiếu do máy chủ tự lập
export function ItemCountForm({ item, errorMessage, onSubmit }: Props) {
  const [draft, setDraft] = useState<StockCountDraft>();
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const line = evaluateStockCountLine(item, draft);
  const unit = toDisplayUnit(item.unit);
  const hasCount = !!draft?.counted.trim();

  const patch = (value: Parameters<typeof patchStockCountDraft>[2]) => setDraft((d) => patchStockCountDraft(d, item, value));

  const countError =
    line.countError ??
    (submitted && !hasCount ? 'Nhập số thực tế' : submitted && line.diff === 0 ? 'Bằng tồn hệ thống, không có gì để ghi' : undefined);
  const reasonError = submitted && reason.trim().length < REASON_MIN_LENGTH ? `Nhập lý do ít nhất ${REASON_MIN_LENGTH} ký tự` : undefined;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSubmitted(true);
    const payload = buildStockCountPayload(reason, [line]);
    if (!payload.lines.length || line.priceError || payload.reason.length < REASON_MIN_LENGTH) return;
    onSubmit(payload);
  };

  return (
    <form id={ITEM_COUNT_FORM_ID} onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div>
        <h3 className="text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">{item.itemName}</h3>
        <p className="mt-0.5 font-mono text-xs text-slate-500">{item.itemCode}</p>
        {item.openingBalanceAllowed && <p className="mt-0.5 text-xs text-slate-500">{NO_LEDGER_HINT}</p>}
      </div>
      <dl className="flex flex-col gap-2">
        <InfoRow label="Tồn hệ thống">
          <span className="tabular-nums">
            {num(item.currentStock)} {unit}
          </span>
        </InfoRow>
        <InfoRow label="Đang giữ chỗ">
          <span className="tabular-nums">{num(item.reservedQty)}</span>
        </InfoRow>
      </dl>

      {line.stale && draft && (
        <Alert variant="warning">
          Tồn hệ thống đã đổi từ {num(draft.expected)} thành {num(item.currentStock)}. Số đã đếm {draft.counted} bị bỏ, hãy đếm lại.
        </Alert>
      )}

      <Input
        label={`Số thực tế (${unit}) *`}
        inputMode="decimal"
        autoComplete="off"
        fullWidth
        value={line.stale ? '' : (draft?.counted ?? '')}
        error={countError}
        onChange={(e) => patch({ counted: e.target.value })}
      />
      <p className="flex justify-between gap-2 text-sm text-slate-500">
        <span>Chênh lệch</span>
        <StockCountDiff diff={line.diff} unit={unit} />
      </p>

      {line.priceRule?.visible && (
        <div className="flex flex-col gap-1">
          <Input
            label={line.priceRule.required ? 'Đơn giá (đ) *' : 'Đơn giá (đ)'}
            inputMode="numeric"
            autoComplete="off"
            fullWidth
            value={line.priceText}
            placeholder={line.priceRule.suggested != null ? `Giá vốn ${money(line.priceRule.suggested)}` : undefined}
            error={line.priceError ?? undefined}
            onChange={(e) => patch({ price: e.target.value })}
          />
          {line.priceRule.required && <p className="text-xs text-slate-600">Mặt hàng chưa có giá vốn. Không có giá thì nhập 0.</p>}
          {item.openingBalanceAllowed && (line.diff ?? 0) > 0 && !line.priceRule.coversOldStock && (
            <p className="text-xs text-slate-500">Đơn giá áp cho phần tăng thêm.</p>
          )}
          {line.priceRule.coversOldStock && <p className="text-xs text-amber-700">Nếu còn tồn khai tay cũ chưa có giá, đơn giá này áp cho cả số đó.</p>}
        </div>
      )}

      {line.countedStock != null && line.countedStock < item.reservedQty && (
        <Alert variant="warning">
          Số đếm ít hơn số đang giữ chỗ ({num(item.reservedQty)}). Vẫn ghi được, nhưng phiếu xuất đang chờ có thể không đủ hàng để duyệt.
        </Alert>
      )}

      <Textarea
        label="Lý do *"
        rows={3}
        maxLength={REASON_MAX_LENGTH}
        fullWidth
        value={reason}
        error={reasonError}
        placeholder="Ví dụ: kiểm kê cuối tháng phát hiện thiếu"
        onChange={(e) => setReason(e.target.value)}
      />
      <p className="text-xs text-slate-500">
        Duyệt hoặc hủy hết phiếu nhập, xuất đang chờ của mặt hàng này trước khi đếm, nếu không hàng sẽ bị tính hai lần.
      </p>
      {errorMessage && (
        <Alert variant="danger" className="whitespace-pre-line">
          {errorMessage}
        </Alert>
      )}
    </form>
  );
}
