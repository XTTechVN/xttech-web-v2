'use client';

import { useState } from 'react';
import dayjs from 'dayjs';
import { Download } from 'lucide-react';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Select } from '@/components-remake';
import { exportTaxInvoicesExcel, exportVouchersExcel } from '@/actions/finance';
import { VOUCHER_STATUS_OPTIONS, VOUCHER_TYPE_MAP } from '@/config/finance';
import {
  TAX_INVOICE_IMPORT_DIRECTION_OPTIONS,
  TAX_INVOICE_IMPORT_STATUS_OPTIONS,
  VOUCHER_GROUP_MAP,
} from '@/config/finance-excel-io';
import type { FinanceVoucherGroup, TaxInvoiceDirection, TaxInvoiceStatus, VoucherStatus, VoucherType } from '@/types';
import { showErrorToast } from '@/utils/error';
import { DateRangeFields } from '../shared';

export type FinanceIoTarget = { kind: 'tax_invoice' } | { kind: 'voucher'; group: FinanceVoucherGroup };

interface Props {
  isOpen: boolean;
  onClose: () => void;
  target: FinanceIoTarget;
}

const TITLE = 'Xuất Excel';
/** Giá trị đặc biệt của ô "Loại phiếu": theo tab đang mở, hoặc mọi loại; còn lại là một loại phiếu cụ thể */
const SCOPE_TAB = 'tab';
const SCOPE_ALL = 'all';
const DATE_FORMAT = 'YYYY-MM-DD';

const isTaxTarget = (t: FinanceIoTarget) => t.kind === 'tax_invoice';

/** Form xuất: bắt buộc khoảng ngày, thêm loại và trạng thái; BE trả file xlsx và giới hạn số dòng */
export function ExportExcelDrawer({ isOpen, onClose, target }: Props) {
  const [range, setRange] = useState(() => ({
    fromDate: dayjs().startOf('month').format(DATE_FORMAT),
    toDate: dayjs().endOf('month').format(DATE_FORMAT),
  }));
  const [type, setType] = useState(isTaxTarget(target) ? '' : SCOPE_TAB);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const isTax = target.kind === 'tax_invoice';
  const typeOptions = isTax
    ? TAX_INVOICE_IMPORT_DIRECTION_OPTIONS
    : [
        { value: SCOPE_TAB, label: `Theo tab: ${VOUCHER_GROUP_MAP[target.group].label}` },
        { value: SCOPE_ALL, label: VOUCHER_GROUP_MAP.all.label },
        ...VOUCHER_GROUP_MAP.all.exportTypes.map((value) => ({ value, label: VOUCHER_TYPE_MAP[value].label })),
      ];
  const statusOptions = isTax ? TAX_INVOICE_IMPORT_STATUS_OPTIONS : VOUCHER_STATUS_OPTIONS;
  const rangeValid = Boolean(range.fromDate && range.toDate && range.fromDate <= range.toDate);

  const handleExport = async () => {
    if (!rangeValid) return;
    setBusy(true);
    try {
      if (target.kind === 'tax_invoice') {
        await exportTaxInvoicesExcel({
          fromDate: range.fromDate,
          toDate: range.toDate,
          direction: (type || undefined) as TaxInvoiceDirection | undefined,
          status: (status || undefined) as TaxInvoiceStatus | undefined,
        });
      } else {
        await exportVouchersExcel({
          voucherGroup: type === SCOPE_TAB ? target.group : 'all',
          fromDate: range.fromDate,
          toDate: range.toDate,
          voucherType: type === SCOPE_TAB || type === SCOPE_ALL ? undefined : (type as VoucherType),
          status: (status || undefined) as VoucherStatus | undefined,
        });
      }
      onClose();
    } catch (err) {
      showErrorToast(err, 'Không thể xuất file Excel');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={TITLE} width={480}>
      <DrawerHeader
        compact
        title={isTax ? 'Xuất Excel hóa đơn GTGT' : `Xuất Excel: ${VOUCHER_GROUP_MAP[target.group].label}`}
        onClose={onClose}
      />
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <DateRangeFields
            fromDate={range.fromDate}
            toDate={range.toDate}
            onChange={setRange}
            fromLabel={isTax ? 'Ngày hóa đơn từ' : 'Ngày ghi sổ từ'}
            toLabel={isTax ? 'Ngày hóa đơn đến' : 'Ngày ghi sổ đến'}
            showPresets
          />
          <Select
            label={isTax ? 'Loại hóa đơn' : 'Loại phiếu'}
            side
            value={type}
            options={typeOptions}
            clearLabel={isTax ? 'Tất cả' : undefined}
            onChange={setType}
          />
          <Select label="Trạng thái" side value={status} options={statusOptions} clearLabel="Tất cả" onChange={setStatus} />
          <p className="text-xs text-slate-500">
            {isTax
              ? 'Tối đa 20.000 hóa đơn mỗi file. Nếu vượt, hãy thu hẹp khoảng ngày.'
              : 'Mỗi dòng Excel là một dòng định khoản, tối đa 5.000 phiếu mỗi file. Ngày lọc theo ngày ghi sổ, giống danh sách. Nếu vượt, hãy thu hẹp khoảng ngày.'}
          </p>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Đóng
          </Button>
          <Button loading={busy} disabled={!rangeValid} icon={<Download size={16} />} onClick={handleExport}>
            Tải file Excel
          </Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
