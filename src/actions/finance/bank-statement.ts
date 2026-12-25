import api from '@/utils/api';
import type { BaseResponseWithPagination } from '@/components';
import type {
  BankStatementCandidate,
  BankStatementCandidateParams,
  BankStatementFilePayload,
  BankStatementImport,
  BankStatementImportResult,
  BankStatementLine,
  BankStatementLineParams,
  BankStatementMatchInput,
  BankStatementPreview,
  BankStatementSummary,
  BankStatementSummaryParams,
} from '@/types';

const BASE = '/api/v1/finance/bank-statements';

const toFormData = (file: File, payload: BankStatementFilePayload) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('payload', JSON.stringify(payload));
  return formData;
};

export const previewBankStatement = async (
  file: File,
  payload: BankStatementFilePayload,
): Promise<BankStatementPreview> => {
  const response = await api.post<BankStatementPreview>(`${BASE}/preview`, toFormData(file, payload));
  return response.data;
};

export const importBankStatement = async (
  file: File,
  payload: BankStatementFilePayload,
): Promise<BankStatementImportResult> => {
  const response = await api.post<BankStatementImportResult>(`${BASE}/import`, toFormData(file, payload));
  return response.data;
};

export const getBankStatementImports = async (params: {
  bankAccountId: number;
  offset?: number;
  limit?: number;
}): Promise<BaseResponseWithPagination<BankStatementImport>> => {
  const response = await api.get<BaseResponseWithPagination<BankStatementImport>>(`${BASE}/imports`, { params });
  return response.data;
};

export const deleteBankStatementImport = async (importId: number): Promise<void> => {
  await api.delete(`${BASE}/imports/${importId}`);
};

export const getBankStatementLines = async (
  params: BankStatementLineParams,
): Promise<BaseResponseWithPagination<BankStatementLine>> => {
  const response = await api.get<BaseResponseWithPagination<BankStatementLine>>(`${BASE}/lines`, { params });
  return response.data;
};

export const getBankStatementCandidates = async (
  lineId: number,
  params: BankStatementCandidateParams,
): Promise<BaseResponseWithPagination<BankStatementCandidate>> => {
  const response = await api.get<BaseResponseWithPagination<BankStatementCandidate>>(
    `${BASE}/lines/${lineId}/candidates`,
    { params },
  );
  return response.data;
};

export const setBankStatementMatches = async (
  lineId: number,
  matches: BankStatementMatchInput[],
): Promise<BankStatementLine> => {
  const response = await api.put<BankStatementLine>(`${BASE}/lines/${lineId}/matches`, { matches });
  return response.data;
};

export const ignoreBankStatementLine = async (
  lineId: number,
  reason: string | null,
): Promise<BankStatementLine> => {
  const response = await api.put<BankStatementLine>(`${BASE}/lines/${lineId}/ignore`, { reason });
  return response.data;
};

export const getBankStatementSummary = async (
  params: BankStatementSummaryParams,
): Promise<BankStatementSummary> => {
  const response = await api.get<BankStatementSummary>(`${BASE}/summary`, { params });
  return response.data;
};
