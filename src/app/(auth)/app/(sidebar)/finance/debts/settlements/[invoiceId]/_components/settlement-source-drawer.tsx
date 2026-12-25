'use client';

import { useState } from 'react';
import dayjs from 'dayjs';
import { Alert, Checkbox, Input } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, SearchField, Tag } from '@/components-remake';
import { getSettlementIssueText } from '@/config/finance-settlement';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { SettlementAllocationInput, SettlementCandidate, SettlementInvoiceLine } from '@/types';
import { formatCurrency } from '@/utils';
import { GlassSources } from './settlement-glass-sources';

interface Props {
  line: SettlementInvoiceLine | null;
  candidates: SettlementCandidate[];
  truncated: boolean;
  allocations: SettlementAllocationInput[];
  onClose: () => void;
  onApply: (lineId: number, next: SettlementAllocationInput[]) => void;
}

interface Pick {
  quantity: string;
  invoiceQuantity: string;
}


const num = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 3 });

function SourceForm({ line, candidates, truncated, allocations, onClose, onApply }: Props & { line: SettlementInvoiceLine }) {
  const mine = allocations.filter((a) => a.taxInvoiceLineId === line.id);
  const [picks, setPicks] = useState<Record<number, Pick>>(() =>
    Object.fromEntries(
      mine.flatMap((a) =>
        a.receiptItemId === null
          ? []
          : [[a.receiptItemId, { quantity: String(a.receiptQuantity ?? ''), invoiceQuantity: String(a.invoiceQuantity ?? '') }]],
      ),
    ),
  );
  const [glassPicks, setGlassPicks] = useState<number[]>(() => mine.flatMap((a) => a.glassOrderId ?? []));
  const [search, setSearch] = useState('');

  // Số còn lại trừ phần các dòng hóa đơn khác đã chọn trên màn hình
  const available = (c: SettlementCandidate) =>
    (c.remainingQuantity ?? 0) -
    allocations
      .filter((a) => a.taxInvoiceLineId !== line.id && a.receiptItemId === c.receiptItemId)
      .reduce((sum, a) => sum + (a.receiptQuantity ?? 0), 0);

  const scoped = candidates.filter(
    (c) =>
      c.receiptItemId !== null &&
      // Dòng đếm cái chưa ghép mã thì không dùng được phiếu nhập, chỉ chọn được đơn kính
      (line.matchByAmount || (line.warehouseItemId !== null && c.warehouseItemId === line.warehouseItemId) || c.receiptItemId in picks),
  );
  const term = search.trim().toLowerCase();
  const found = (c: SettlementCandidate) => !term || [c.sourceCode, c.itemName, c.itemCode ?? ''].some((v) => v.toLowerCase().includes(term));
  const shown = scoped.filter(found);
  // Máy chủ đã xếp: đúng nhà cung cấp, khớp m², gần ngày hóa đơn
  const glassShown = candidates.filter((c) => c.glassOrderId !== null && found(c));
  const hasGlass = candidates.some((c) => c.glassOrderId !== null);
  const total = Object.keys(picks).length + glassPicks.length;
  const groups = [...new Set(shown.map((c) => c.sourceCode))];

  const toggle = (rows: SettlementCandidate[], on: boolean) =>
    setPicks((prev) => {
      const next = { ...prev };
      for (const c of rows) {
        const id = c.receiptItemId as number;
        if (!on) delete next[id];
        else if (!next[id] && !c.blockedCode && available(c) > 0 && glassPicks.length === 0) next[id] = { quantity: String(available(c)), invoiceQuantity: '' };
      }
      return next;
    });

  const chosen = candidates.filter((c) => c.receiptItemId !== null && c.receiptItemId in picks);
  const errorOf = (c: SettlementCandidate) => {
    const qty = Number(picks[c.receiptItemId as number]?.quantity);
    if (!(qty > 0)) return 'Số lượng phải lớn hơn 0';
    return qty > available(c) + 1e-6 ? `Chỉ còn ${num(available(c))}` : undefined;
  };
  const mixed = chosen.length > 0 && glassPicks.length > 0;
  const invalid = mixed || chosen.some((c) => errorOf(c));

  const apply = () => {
    // Cùng bộ đơn như trước thì giữ số sửa tay; đổi bộ đơn thì chia lại
    const before = mine.filter((a) => a.glassOrderId !== null);
    const same = before.length === glassPicks.length && before.every((a) => glassPicks.includes(a.glassOrderId as number));
    const glass = glassPicks.map((glassOrderId) => ({
      taxInvoiceLineId: line.id,
      receiptItemId: null,
      glassOrderId,
      receiptQuantity: null,
      invoiceQuantity: null,
      invoiceAmount: same ? (before.find((a) => a.glassOrderId === glassOrderId)?.invoiceAmount ?? null) : null,
    }));
    onApply(line.id, [
      ...glass,
      ...chosen.map((c) => {
        const pick = picks[c.receiptItemId as number];
        return {
          taxInvoiceLineId: line.id,
          receiptItemId: c.receiptItemId,
          glassOrderId: null,
          receiptQuantity: Number(pick.quantity),
          invoiceQuantity: line.matchByAmount && Number(pick.invoiceQuantity) > 0 ? Number(pick.invoiceQuantity) : null,
          invoiceAmount: null,
        };
      }),
    ]);
    onClose();
  };

  return (
    <>
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-3">
          <p className="text-sm text-slate-700 [overflow-wrap:anywhere]">
            <strong>{line.itemName}</strong>
            {line.remainingQuantity !== null && ` · cần khớp ${num(line.remainingQuantity)} ${line.unitText ?? ''}`} ·{' '}
            {formatCurrency(line.remainingAmount)}
          </p>
          <SearchField
            label={hasGlass ? 'Tìm phiếu nhập, đơn kính' : 'Tìm phiếu nhập'}
            placeholder="Mã phiếu, tên hàng..."
            value={search}
            onChange={setSearch}
          />
          {truncated && <Alert variant="info">{hasGlass ? 'Chỉ hiện 500 nguồn cũ nhất.' : 'Chỉ hiện 500 dòng phiếu cũ nhất.'}</Alert>}
          {groups.length === 0 && glassShown.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-500">{hasGlass ? 'Không có phiếu nhập hay đơn kính nào phù hợp.' : 'Không có phiếu nhập nào phù hợp.'}</p>
          )}
          {mixed && (
            <Alert variant="warning">Một dòng hóa đơn chỉ ghép phiếu nhập hoặc đơn kính, không ghép cả hai.</Alert>
          )}
          <GlassSources
            rows={glassShown}
            picked={glassPicks}
            locked={Object.keys(picks).length > 0}
            onToggle={(id, on) => setGlassPicks((prev) => (on ? [...prev, id] : prev.filter((p) => p !== id)))}
          />
          {groups.map((code) => {
            const rows = shown.filter((c) => c.sourceCode === code);
            const picked = rows.filter((c) => (c.receiptItemId as number) in picks).length;
            return (
              <section key={code} className="rounded-block border border-slate-200/80 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <Tag>Phiếu nhập</Tag>
                    <span className="font-mono text-sm font-bold text-slate-900">{code}</span>
                  </span>
                  <span className="text-xs text-slate-500">
                    {dayjs(rows[0].sourceDate).format('DD/MM/YYYY')}
                    {rows[0].voucherNo && ` · ${rows[0].voucherNo}`}
                  </span>
                </div>
                {line.matchByAmount && (
                  <Checkbox label="Chọn cả phiếu" disabled={glassPicks.length > 0} checked={picked === rows.length} onChange={(e) => toggle(rows, e.target.checked)} />
                )}
                <ul className="divide-y divide-slate-100">
                  {rows.map((c) => {
                    const id = c.receiptItemId as number;
                    const pick = picks[id];
                    const left = available(c);
                    return (
                      <li key={id} className="flex flex-col gap-1.5 py-2">
                        <Checkbox
                          label={c.itemName}
                          checked={Boolean(pick)}
                          disabled={!pick && (Boolean(c.blockedCode) || left <= 0 || glassPicks.length > 0)}
                          onChange={(e) => toggle([c], e.target.checked)}
                        />
                        <p className="pl-6 text-xs tabular-nums text-slate-500">
                          Còn {num(left)} {c.unit ? toDisplayUnit(c.unit) : ''} · đơn giá {formatCurrency(c.unitPrice)}
                        </p>
                        {c.blockedCode && <p className="pl-6 text-xs text-amber-700">{getSettlementIssueText(c.blockedCode)}</p>}
                        {line.matchByAmount && c.unitPrice === 0 && (
                          <p className="pl-6 text-xs text-amber-700">Hàng nhà cung cấp tặng thật thì không ghép vào dòng này.</p>
                        )}
                        {pick && (
                          <div className="grid grid-cols-2 gap-2 pl-6">
                            <Input
                              label="Số lượng ghép"
                              type="number"
                              inputMode="decimal"
                              min={0}
                              step="any"
                              value={pick.quantity}
                              error={errorOf(c)}
                              onChange={(e) => setPicks((p) => ({ ...p, [id]: { ...p[id], quantity: e.target.value } }))}
                              fullWidth
                            />
                            {line.matchByAmount && (
                              <Input
                                label={`SL trên hóa đơn${line.unitText ? ` (${line.unitText})` : ''}`}
                                type="number"
                                inputMode="decimal"
                                min={0}
                                step="any"
                                placeholder="Tự chia"
                                value={pick.invoiceQuantity}
                                onChange={(e) => setPicks((p) => ({ ...p, [id]: { ...p[id], invoiceQuantity: e.target.value } }))}
                                fullWidth
                              />
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button disabled={invalid} onClick={apply} className="flex-1 md:flex-none">
            {hasGlass ? `Dùng ${total} nguồn` : `Dùng ${total} dòng phiếu`}
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

export function SettlementSourceDrawer(props: Props) {
  const { line, onClose, candidates } = props;
  const title = candidates.some((c) => c.glassOrderId !== null) ? 'Chọn phiếu nhập, đơn kính' : 'Đổi phiếu nhập';
  return (
    <Drawer isOpen={line !== null} onClose={onClose} label={title} width={560}>
      <DrawerHeader compact title={title} onClose={onClose} />
      {line && <SourceForm key={line.id} {...props} line={line} />}
    </Drawer>
  );
}
