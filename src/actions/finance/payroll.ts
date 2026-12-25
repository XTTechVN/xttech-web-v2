import api from '@/utils/api';
import { parseBlobError } from '@/utils/error';
import { downloadOrShareBlob, getFilenameFromContentDisposition } from '@/utils/file';
import type { PayrollPeriodInput, PayrollPreview, PayrollVoucherInput, PayrollVoucherResult } from '@/types';

const PAYROLL = '/api/v1/finance/payroll';

function toForm(file: File, payload: PayrollPeriodInput): FormData {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('payload', JSON.stringify(payload));
  return formData;
}

export const downloadPayrollTemplate = async (): Promise<void> => {
  try {
    const response = await api.get(`${PAYROLL}/template`, { responseType: 'blob' });
    const fileName = getFilenameFromContentDisposition(response.headers['content-disposition'], 'mau_bang_luong.xlsx');
    await downloadOrShareBlob(response.data, fileName);
  } catch (error: unknown) {
    throw await parseBlobError(error);
  }
};

export const previewPayroll = async (file: File, payload: PayrollPeriodInput, signal?: AbortSignal): Promise<PayrollPreview> => {
  const response = await api.post<PayrollPreview>(`${PAYROLL}/preview`, toForm(file, payload), { signal });
  return response.data;
};

export const createPayrollVoucher = async (file: File, payload: PayrollVoucherInput): Promise<PayrollVoucherResult> => {
  const response = await api.post<PayrollVoucherResult>(`${PAYROLL}/vouchers`, toForm(file, payload));
  return response.data;
};
