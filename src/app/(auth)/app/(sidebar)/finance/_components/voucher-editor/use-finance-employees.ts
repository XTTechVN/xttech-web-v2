import { useQuery } from '@tanstack/react-query';
import { getFinanceEmployeeLookups } from '@/actions/finance';
import { useCan } from '@/hooks';
import type { FinanceEmployeeLookup } from '@/types';

const NO_EMPLOYEES: FinanceEmployeeLookup[] = [];

// Danh sách nhân viên cho ô chọn trong chứng từ và biên bản kiểm kê quỹ
export function useFinanceEmployees(enabled = true) {
  const { can } = useCan();
  const { data = NO_EMPLOYEES } = useQuery({
    queryKey: ['finance', 'lookups', 'employees'],
    queryFn: () => getFinanceEmployeeLookups(),
    enabled: enabled && can('finance_voucher:create'),
    staleTime: 60_000,
  });
  return data;
}
