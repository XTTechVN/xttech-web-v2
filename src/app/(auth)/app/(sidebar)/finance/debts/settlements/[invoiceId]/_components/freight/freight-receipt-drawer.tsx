'use client';

import { useState } from 'react';
import dayjs from 'dayjs';
import { Checkbox } from '@/components';
import { Button, DateTimeField, Drawer, DrawerBody, DrawerFooter, DrawerHeader, SearchField, TabState } from '@/components-remake';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { useFreightReceipts } from '@/hooks/finance';
import type { FreightReceipt, FreightReceiptLine, PurchaseFreightDetailLine } from '@/types';
import { formatCurrency } from '@/utils';
import { MAX_FREIGHT_LINES } from './freight-form';

const TITLE = 'Chọn phiếu nhập được chở';

interface Props {
  lines: PurchaseFreightDetailLine[];
  onClose: () => void;
  onApply: (lines: PurchaseFreightDetailLine[]) => void;
}

const toLine = (receipt: FreightReceipt, line: FreightReceiptLine): PurchaseFreightDetailLine => ({
  receiptItemId: line.receiptItemId,
  receiptCode: receipt.code,
  itemCode: line.itemCode,
  itemName: line.itemName,
  unit: line.unit,
  quantity: line.quantity,
  receiptAmount: line.amount,
  theoreticalKg: line.theoreticalKg,
  amount: null,
});

function PickForm({ lines, onClose, onApply }: Props) {
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [picks, setPicks] = useState(() => new Map(lines.map((l) => [l.receiptItemId, l])));
  const query = useFreightReceipts({ search, fromDate, toDate });
  const receipts = query.data?.pages.flatMap((p) => p.items) ?? [];
  const full = picks.size >= MAX_FREIGHT_LINES;

  const toggle = (receipt: FreightReceipt, rows: FreightReceiptLine[], on: boolean) =>
    setPicks((prev) => {
      const next = new Map(prev);
      for (const row of rows) {
        if (!on) next.delete(row.receiptItemId);
        else if (!next.has(row.receiptItemId) && next.size < MAX_FREIGHT_LINES) next.set(row.receiptItemId, toLine(receipt, row));
      }
      return next;
    });

  return (
    <>
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-3">
          <SearchField label="Tìm phiếu nhập" placeholder="Mã phiếu..." value={search} onChange={setSearch} className="md:max-w-none" />
          <div className="grid grid-cols-2 gap-2">
            <DateTimeField label="Từ ngày" value={fromDate} max={toDate || undefined} onChange={setFromDate} />
            <DateTimeField label="Đến ngày" value={toDate} min={fromDate || undefined} onChange={setToDate} />
          </div>
          {full && <p className="text-xs text-amber-700">Đã chọn đủ {MAX_FREIGHT_LINES} dòng.</p>}
          <TabState
            loading={query.isLoading}
            error={query.isError && receipts.length === 0}
            onRetry={() => query.refetch()}
            empty={receipts.length === 0}
            emptyText="Không có phiếu nhập nào phù hợp."
          >
            {receipts.map((receipt) => {
              const picked = receipt.lines.filter((l) => picks.has(l.receiptItemId)).length;
              return (
                <section key={receipt.id} className="rounded-block border border-slate-200/80 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">{receipt.code}</span>
                    <span className="text-xs tabular-nums text-slate-500">
                      {dayjs(receipt.approvedDate).format('DD/MM/YYYY')} · {formatCurrency(receipt.totalAmount)}
                    </span>
                  </div>
                  {receipt.supplierName && <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">{receipt.supplierName}</p>}
                  {receipt.freightAmount > 0 && <p className="text-xs text-amber-700">Phiếu này đã có cước {formatCurrency(receipt.freightAmount)}</p>}
                  <Checkbox
                    label="Chọn cả phiếu"
                    disabled={full && picked === 0}
                    checked={picked > 0 && picked === receipt.lines.length}
                    onChange={(e) => toggle(receipt, receipt.lines, e.target.checked)}
                  />
                  <ul className="divide-y divide-slate-100">
                    {receipt.lines.map((line) => {
                      const on = picks.has(line.receiptItemId);
                      return (
                        <li key={line.receiptItemId} className="py-2">
                          <Checkbox label={line.itemName} checked={on} disabled={!on && full} onChange={(e) => toggle(receipt, [line], e.target.checked)} />
                          <p className="pl-6 text-xs tabular-nums text-slate-500">
                            {line.quantity.toLocaleString('vi-VN')} {line.unit ? toDisplayUnit(line.unit) : ''} · {formatCurrency(line.amount)}
                            {line.theoreticalKg !== null && ` · ${line.theoreticalKg.toLocaleString('vi-VN')} kg`}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
            {query.hasNextPage && (
              <Button variant="outline" loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
                Xem thêm
              </Button>
            )}
          </TabState>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button
            className="flex-1 md:flex-none"
            onClick={() => {
              onApply([...picks.values()]);
              onClose();
            }}
          >
            {`Dùng ${picks.size} dòng phiếu`}
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

export function FreightReceiptDrawer({ isOpen, ...props }: Props & { isOpen: boolean }) {
  return (
    <Drawer isOpen={isOpen} onClose={props.onClose} label={TITLE} width={560}>
      <DrawerHeader compact title={TITLE} onClose={props.onClose} />
      {isOpen && <PickForm {...props} />}
    </Drawer>
  );
}
