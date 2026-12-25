'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { getTaxInvoices } from '@/actions/finance';
import { Alert } from '@/components';
import { SearchField, Select } from '@/components-remake';
import { ADJUSTMENT_REASON_OPTIONS } from '@/config/finance-settlement';
import { useCan, useDebounce } from '@/hooks';
import type { AdjustmentReason, TaxInvoice, TaxInvoiceDirection, XmlInvoiceRelation } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { replacedNoticeText, type AdjustmentLink } from './adjustment-link';

const KIND_OPTIONS = [
  { value: 'normal', label: 'Hóa đơn thường' },
  { value: 'adjust', label: 'Điều chỉnh hóa đơn trước' },
];

interface Props {
  direction: TaxInvoiceDirection;
  value: AdjustmentLink;
  onChange: (next: AdjustmentLink) => void;
  partnerTaxCode: string;
  supplierId: number | null;
  editing?: TaxInvoice | null;
  xmlRelation: XmlInvoiceRelation | null;
}

/** Loại hóa đơn đầu vào, hóa đơn gốc và lý do điều chỉnh */
export function AdjustmentLinkFields({ direction, value, onChange, partnerTaxCode, supplierId, editing, xmlRelation }: Props) {
  const { can } = useCan();
  const taxCode = partnerTaxCode.trim();
  const locked = Boolean(editing?.relatedInvoiceId);
  const [search, setSearch] = useState('');
  const keyword = useDebounce(search.trim(), 300);
  // Nhãn của gốc vừa chọn, để vẫn hiện khi đổi từ khóa tìm
  const [picked, setPicked] = useState<{ value: string; label: string } | null>(null);
  const query = useQuery({
    queryKey: ['finance', 'lookups', 'original-invoices', taxCode, keyword],
    queryFn: () =>
      getTaxInvoices({
        direction: 'input',
        partnerTaxCode: taxCode,
        status: 'active',
        search: keyword || undefined,
        limit: 100,
      }),
    enabled: direction === 'input' && value.isAdjustment && !locked && taxCode !== '' && can('finance:read'),
    staleTime: 0,
  });
  if (direction !== 'input') return null;

  const originals = (query.data?.items ?? []).filter(
    (inv) =>
      inv.id !== editing?.id &&
      !inv.adjustmentReason &&
      inv.partnerTaxCode === taxCode &&
      // Máy chủ so bằng tuyệt đối, cả hai trống là bằng nhau
      (inv.supplierId ?? null) === supplierId,
  );
  const options = originals.map((inv) => ({
    value: String(inv.id),
    label: `${inv.invoiceSeries}-${inv.invoiceNumber} · ${dayjs(inv.invoiceDate).format('DD/MM/YYYY')} · ${formatCurrency(inv.totalAmount)}`,
  }));
  if (value.relatedInvoiceId && !options.some((o) => o.value === String(value.relatedInvoiceId))) {
    options.unshift({
      value: String(value.relatedInvoiceId),
      label:
        (locked ? editing?.relatedInvoiceLabel : null) ??
        (picked?.value === String(value.relatedInvoiceId) ? picked.label : 'Hóa đơn gốc đã chọn'),
    });
  }
  const noOriginal = !locked && !query.isLoading && options.length === 0;
  // Danh sách chỉ tải 100 hóa đơn: nhiều hơn thì tìm trên máy chủ
  const needsSearch = !locked && (search !== '' || (query.data?.meta.total ?? 0) > (query.data?.items.length ?? 0));

  return (
    <div className="space-y-3">
      {!editing && xmlRelation?.type === 'replace' && (
        <Alert variant="warning" title="XML cho biết đây là hóa đơn thay thế">
          {replacedNoticeText(xmlRelation)}
        </Alert>
      )}
      <Select
        label="Hóa đơn này là"
        side
        disabled={locked}
        value={value.isAdjustment ? 'adjust' : 'normal'}
        options={KIND_OPTIONS}
        onChange={(v) => onChange({ ...value, isAdjustment: v === 'adjust' })}
      />
      {value.isAdjustment && (
        <>
          {needsSearch && (
            // Enter trong ô tìm không được gửi cả form hóa đơn
            <div onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}>
              <SearchField value={search} onChange={setSearch} label="Tìm hóa đơn gốc theo số" placeholder="Tìm hóa đơn gốc theo số" />
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Hóa đơn gốc *"
              side
              searchable
              disabled={locked}
              placeholder="Chọn hóa đơn gốc"
              value={value.relatedInvoiceId ? String(value.relatedInvoiceId) : ''}
              options={options}
              onChange={(v) => {
                setPicked(options.find((o) => o.value === v) ?? null);
                onChange({ ...value, relatedInvoiceId: v ? Number(v) : null });
              }}
            />
            <Select
              label="Lý do điều chỉnh *"
              side
              value={value.reason}
              options={ADJUSTMENT_REASON_OPTIONS}
              onChange={(v) => onChange({ ...value, reason: v as AdjustmentReason })}
            />
          </div>
          {noOriginal && (
            <p className="text-xs font-medium text-amber-700">
              {!taxCode
                ? 'Nhập mã số thuế đối tác để chọn được hóa đơn gốc.'
                : keyword
                  ? 'Không thấy hóa đơn nào khớp số đang tìm.'
                  : 'Không thấy hóa đơn nào của nhà cung cấp này. Kiểm tra ô Nhà cung cấp, hoặc nhập hóa đơn gốc trước.'}
            </p>
          )}
          <p className="text-xs text-slate-600">
            Hóa đơn giảm thì nhập số âm. Nhà cung cấp giảm tiền cho hàng không giao thì chọn lý do &quot;Giảm tiền cho hàng không giao&quot;, nhập số âm. Hóa đơn thay đổi SỐ LƯỢNG hàng trong các trường hợp khác (kể cả tăng số lượng) thì phần mềm chưa hỗ trợ, đừng chọn sửa giá; kế toán ghi tay. Một hóa đơn chiết khấu cho nhiều hóa đơn cũng ghi tay, không gán hết vào một hóa đơn.
          </p>
          {value.reason === 'returned_goods' && (
            <div className="space-y-1 text-xs font-medium text-slate-700">
              <p>Nhà cung cấp lập hóa đơn cho hàng mình đã trả. Nhập số âm.</p>
              <p>Nếu công ty mình lập hóa đơn trả hàng, đừng nhập vào đây. Phần mềm chưa hỗ trợ, báo kế toán.</p>
              <p>Một hóa đơn trả hàng chỉ gắn một hóa đơn gốc. Nếu gộp nhiều hóa đơn gốc, đề nghị nhà cung cấp lập riêng.</p>
            </div>
          )}
          {value.reason === 'discount' && <p className="text-xs font-medium text-slate-700">Nhớ đính kèm thỏa thuận chiết khấu.</p>}
        </>
      )}
    </div>
  );
}
