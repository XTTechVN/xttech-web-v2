'use client';

import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getFinanceSetting } from '@/actions/finance';
import { useMeStore } from '@/stores';
import { showErrorToast } from '@/utils/error';
import type { VoucherPrintOptions } from '@/utils/finance';

/**
 * Trả hàm lấy thông tin đơn vị để in chứng từ (luôn tải mới Cấu hình tài chính).
 * Tải lỗi thì báo toast và trả `null`: không in với thông tin thiếu.
 */
export function useVoucherPrintOptions() {
  const queryClient = useQueryClient();
  const orgName = useMeStore((s) => s.me?.org.name);

  return useCallback(async (): Promise<VoucherPrintOptions | null> => {
    try {
      const setting = await queryClient.fetchQuery({
        queryKey: ['finance', 'settings'],
        queryFn: getFinanceSetting,
        staleTime: 0,
      });
      return {
        // Chỉ TÊN được lấy thay từ tổ chức; địa chỉ và MST để trống nếu chưa khai
        companyName: setting.taxpayerName?.trim() || orgName,
        companyAddress: setting.registeredAddress?.trim(),
        companyTaxCode: setting.taxCode?.trim(),
        accountingRegime: setting.accountingRegime,
      };
    } catch (err) {
      showErrorToast(err, 'Không thể tải thông tin đơn vị để in');
      return null;
    }
  }, [queryClient, orgName]);
}
