'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { PackagePlus, Save } from 'lucide-react';
import { updateTaxInvoiceLineMapping } from '@/actions/finance';
import { getProjects } from '@/actions/project';
import { getAllWarehouseItems } from '@/actions/warehouse';
import { Button, DrawerBody, DrawerFooter } from '@/components-remake';
import type { ReceiptPrefill } from '@/components/warehouse/receipt-form/receipt-rows';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { useCan } from '@/hooks';
import type { Account, TaxInvoice, TaxInvoiceLine, TaxInvoiceLines } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import { InvoiceLineCard } from './invoice-line-card';
import { buildReceiptPrefill, draftError, isLineDirty, toDraft, toMappingItem, type LineDraft } from './line-draft';

interface Props {
  invoice: TaxInvoice;
  lines: TaxInvoiceLine[];
  accounts: Account[];
  summary: React.ReactNode;
  onSaved: (data: TaxInvoiceLines) => void;
  onCreateReceipt: (prefill: ReceiptPrefill) => void;
}

export function InvoiceLinesEditor({ invoice, lines, accounts, summary, onSaved, onCreateReceipt }: Props) {
  const { can } = useCan();
  const canUpdate = can('finance_voucher:update');
  const canCreateReceipt = can('warehouse_receipt:create');
  const canRemember = Boolean(invoice.supplierId);
  const [drafts, setDrafts] = useState<Record<number, LineDraft>>(() =>
    Object.fromEntries(lines.map((l) => [l.id, toDraft(l, canRemember, canUpdate)])),
  );
  const [showErrors, setShowErrors] = useState(false);

  const items = useQuery({
    queryKey: ['warehouse', 'items'],
    queryFn: getAllWarehouseItems,
    enabled: can('warehouse_item:read'),
  });
  const projects = useQuery({
    queryKey: ['finance', 'lookups', 'projects'],
    queryFn: () => getProjects({ limit: 200 }),
    enabled: can('project:read'),
    staleTime: 60_000,
  });
  const itemList = useMemo(() => items.data?.items ?? [], [items.data]);
  const itemOptions = useMemo(
    () => itemList.map((i) => ({ value: String(i.id), label: i.itemName, hint: `${i.itemCode} · ${toDisplayUnit(i.unit)}` })),
    [itemList],
  );
  const accountOptions = useMemo(
    () => accounts.filter((a) => a.isPostable).map((a) => ({ value: String(a.id), label: `${a.accountCode} - ${a.name}` })),
    [accounts],
  );
  const projectOptions = useMemo(
    () => (projects.data?.items ?? []).map((p) => ({ value: String(p.id), label: p.name })),
    [projects.data],
  );

  const updateDraft = (line: TaxInvoiceLine, patch: Partial<LineDraft>) => {
    // Đổi vật tư hoặc hệ số của dòng đã ghép thì mới nhớ lại
    const isRemapped = line.warehouseItemId !== null && ('warehouseItemId' in patch || 'conversionFactor' in patch);
    setDrafts((prev) => ({
      ...prev,
      [line.id]: { ...prev[line.id], ...(isRemapped ? { remember: canRemember } : {}), ...patch },
    }));
  };

  const isDirty = lines.some((l) => isLineDirty(l, drafts[l.id]));

  const save = useMutation({
    mutationFn: () => updateTaxInvoiceLineMapping(invoice.id, { items: lines.map((l) => toMappingItem(l.id, drafts[l.id])) }),
    onSuccess: (data) => {
      showSuccessToast('Đã lưu ghép mã');
      onSaved(data);
    },
    onError: (e) => showErrorToast(e, 'Không thể lưu ghép mã'),
  });

  const submit = () => {
    setShowErrors(true);
    if (lines.some((l) => draftError(drafts[l.id]))) {
      showErrorToast('Còn dòng chưa đủ thông tin, xem các dòng viền đỏ.');
      return;
    }
    save.mutate();
  };

  const createReceipt = () => {
    const result = buildReceiptPrefill(invoice, lines, itemList);
    if ('error' in result) showErrorToast(result.error);
    else onCreateReceipt(result.prefill);
  };

  return (
    <>
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-4">
          {summary}
          <ul className="flex flex-col gap-3">
            {lines.map((line) => (
              <InvoiceLineCard
                key={line.id}
                line={line}
                draft={drafts[line.id]}
                items={itemList}
                itemOptions={itemOptions}
                accountOptions={accountOptions}
                projectOptions={projectOptions}
                canRemember={canRemember}
                disabled={!canUpdate}
                error={showErrors ? draftError(drafts[line.id]) : null}
                onChange={(patch) => updateDraft(line, patch)}
              />
            ))}
          </ul>
        </div>
      </DrawerBody>
      {(canUpdate || canCreateReceipt) && (
        <DrawerFooter>
          {canCreateReceipt && isDirty && <p className="mb-2 text-xs text-slate-500">Lưu ghép mã trước khi lập phiếu nhập.</p>}
          <div className="flex flex-wrap justify-end gap-2">
            {canCreateReceipt && can('warehouse_item:read') && (
              <Button variant="outline" icon={<PackagePlus size={16} />} disabled={isDirty || items.isLoading || save.isPending} onClick={createReceipt}>
                Lập phiếu nhập từ hóa đơn
              </Button>
            )}
            {canUpdate && (
              <Button icon={<Save size={16} />} loading={save.isPending} onClick={submit}>
                Lưu ghép mã
              </Button>
            )}
          </div>
        </DrawerFooter>
      )}
    </>
  );
}
