'use client';

import { useQuery } from '@tanstack/react-query';
import {
  getAccounts,
  getAutoPostingTemplates,
  getBankAccounts,
  getCostItems,
  getFinanceSetting,
} from '@/actions/finance';

// Danh mục dùng chung giữa các trang tài chính: mỗi trang chỉ gọi thứ mình cần

export function useFinanceSetting() {
  const { data = null } = useQuery({
    queryKey: ['finance', 'settings'],
    queryFn: getFinanceSetting,
  });
  return data;
}

export function useFinanceAccounts() {
  const { data } = useQuery({
    queryKey: ['finance', 'accounts', 'all'],
    queryFn: () => getAccounts({ limit: 500 }),
  });
  return data?.items || [];
}

export function useFinanceBankAccounts() {
  const { data } = useQuery({
    queryKey: ['finance', 'bank-accounts', 'master'],
    queryFn: () => getBankAccounts({ limit: 100 }),
  });
  return data?.items || [];
}

export function useCostItems() {
  const { data } = useQuery({
    queryKey: ['finance', 'cost-items', 'master'],
    queryFn: () => getCostItems({ limit: 200 }),
  });
  return data?.items || [];
}

export function useAutoPostingTemplates() {
  const { data } = useQuery({
    queryKey: ['finance', 'auto-posting-templates', 'master'],
    queryFn: () => getAutoPostingTemplates({ limit: 200 }),
  });
  return data?.items || [];
}
