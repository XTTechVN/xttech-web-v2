import api from '@/utils/api';
import type { ProjectCostReconciliation } from '@/types';

export const getProjectCostReconciliation = async (projectId: number): Promise<ProjectCostReconciliation> => {
  const response = await api.get(`/api/v1/projects/${projectId}/cost-reconciliation`);
  return response.data;
};
