import { useQuery } from '@tanstack/react-query';
import { getPublicPlans, getPublicPriceList } from '@/actions';

// Cùng số với trang quản trị; banner và bảng giá dùng chung cache
export function usePriceData() {
  const plans = useQuery({ queryKey: ['public', 'plans'], queryFn: getPublicPlans });
  const list = useQuery({ queryKey: ['public', 'price-list'], queryFn: getPublicPriceList });
  return {
    plans: plans.data,
    list: list.data,
    isError: plans.isError || list.isError,
    retry: () => void Promise.all([plans.refetch(), list.refetch()]),
  };
}
