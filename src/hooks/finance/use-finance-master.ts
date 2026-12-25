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

export function useFinanceSettingQuery() {
  return useQuery({
    queryKey: ['finance', 'settings'],
    queryFn: getFinanceSetting,
  });
}

export function useFinanceSetting() {
  const { data = null } = useFinanceSettingQuery();
  return data;
}

export function useFinanceAccounts(enabled = true) {
  const { data } = useQuery({
    queryKey: ['finance', 'accounts', 'all'],
    queryFn: () => getAccounts({ limit: 500 }),
    enabled,
  });
  return data?.items || [];
}

export function useFinanceBankAccounts(enabled = true) {
  const { data } = useQuery({
    queryKey: ['finance', 'bank-accounts', 'master'],
    queryFn: () => getBankAccounts({ limit: 100 }),
    enabled,
  });
  return data?.items || [];
}

export function useCostItems(enabled = true) {
  const { data } = useQuery({
    queryKey: ['finance', 'cost-items', 'master'],
    queryFn: () => getCostItems({ limit: 200 }),
    enabled,
  });
  return data?.items || [];
}

export function useAutoPostingTemplates(enabled = true) {
  const { data } = useQuery({
    queryKey: ['finance', 'auto-posting-templates', 'master'],
    queryFn: () => getAutoPostingTemplates({ limit: 200 }),
    enabled,
  });
  return data?.items || [];
}
