import api from '@/utils/api';
import type { DebtConfirmation, DebtConfirmationParams } from '@/types';

export const getDebtConfirmation = async (params: DebtConfirmationParams): Promise<DebtConfirmation> => {
  const response = await api.get<DebtConfirmation>('/api/v1/finance/reports/debt-confirmation', { params });
  return response.data;
};
