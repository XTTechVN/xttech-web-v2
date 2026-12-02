import { useQuery } from '@tanstack/react-query';
import { getVouchers } from '@/actions/finance';
import type { VoucherStatus } from '@/types';

interface Params {
  search: string;
  typeFilter?: string;
  statusFilter?: string;
  invoiceFilter?: string;
  deductibleFilter?: string;
  selectedBankId: number | null;
  fromDate?: string;
  toDate?: string;
}

/** Danh sách chứng từ ngân hàng: gộp Báo Có và Ủy nhiệm chi (mỗi loại một lần gọi) rồi sắp theo ngày */
export function useBankVouchers({
  search,
  typeFilter,
  statusFilter,
  invoiceFilter,
  deductibleFilter,
  selectedBankId,
  fromDate,
  toDate,
}: Params) {
  return useQuery({
    queryKey: [
      'finance',
      'vouchers',
      'bank-tab',
      search,
      typeFilter,
      statusFilter,
      invoiceFilter,
      deductibleFilter,
      selectedBankId,
      fromDate,
      toDate,
    ],
    queryFn: async () => {
      const common = {
        search: search || undefined,
        status: statusFilter as VoucherStatus | undefined,
        hasValidInvoice:
          invoiceFilter === 'true' ? true : invoiceFilter === 'false' ? false : undefined,
        isTaxDeductible:
          deductibleFilter === 'true' ? true : deductibleFilter === 'false' ? false : undefined,
        bankAccountId: selectedBankId || undefined,
        fromDate,
        toDate,
        limit: 100,
      };
      if (typeFilter === 'bank_receipt' || typeFilter === 'bank_payment') {
        const res = await getVouchers({ ...common, voucherType: typeFilter });
        return res.items;
      }
      const [rec, pay] = await Promise.all([
        getVouchers({ ...common, voucherType: 'bank_receipt' }),
        getVouchers({ ...common, voucherType: 'bank_payment' }),
      ]);
      return [...rec.items, ...pay.items].sort(
        (a, b) => b.voucherDate.localeCompare(a.voucherDate) || b.id - a.id,
      );
    },
  });
}
