import { VOUCHER_TYPE_MAP } from '@/config/finance';
import type { VoucherImportTypeCount } from '@/types';

/** "2 Phiếu thu ngân hàng, 1 Phiếu chi tiền mặt" từ phân bổ loại phiếu của server */
export function formatVoucherTypeCounts(counts: VoucherImportTypeCount[] | undefined): string {
  return (counts ?? [])
    .filter((c) => c.count > 0)
    .map((c) => `${c.count} ${(VOUCHER_TYPE_MAP[c.voucherType]?.label ?? c.voucherType).toLowerCase()}`)
    .join(', ');
}
