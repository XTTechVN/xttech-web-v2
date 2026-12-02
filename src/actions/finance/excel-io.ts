import api from '@/utils/api';
import { parseBlobError } from '@/utils/error';
import { downloadOrShareBlob, getFilenameFromContentDisposition } from '@/utils/file';
import type {
  BulkDeleteFinanceResponse,
  FinanceVoucherGroup,
  TaxInvoiceExportParams,
  TaxInvoiceImportCommitResponse,
  TaxInvoiceImportInputRow,
  TaxInvoiceImportPreviewResponse,
  TaxInvoiceImportRow,
  TaxInvoiceImportValidateResponse,
  TaxInvoiceDirection,
  VoucherExportParams,
  VoucherImportCommitResponse,
  VoucherImportInputRow,
  VoucherImportPreviewResponse,
  VoucherImportRow,
  VoucherImportValidateResponse,
} from '@/types';

const FINANCE_BASE = '/api/v1/finance';

/** Tải file xlsx từ BE. Lỗi JSON của server về dạng Blob nên đọc lại để hiện details.message */
async function downloadFinanceExcel(url: string, params: object | undefined, fallbackName: string): Promise<void> {
  try {
    const response = await api.get(url, { params, responseType: 'blob' });
    const fileName = getFilenameFromContentDisposition(response.headers['content-disposition'], fallbackName);
    await downloadOrShareBlob(response.data, fileName);
  } catch (error: unknown) {
    throw await parseBlobError(error);
  }
}

/** Bỏ trường chỉ có ở response trước khi gửi lại server (server tự tra lại trùng và lỗi) */
function toTaxInput(row: TaxInvoiceImportRow): TaxInvoiceImportInputRow {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { issues, duplicate, ...input } = row;
  return input;
}

function toVoucherInput(row: VoucherImportRow): VoucherImportInputRow {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { issues, duplicate, ...input } = row;
  return input;
}

// ---------- Hóa đơn ----------
export const exportTaxInvoicesExcel = (params: TaxInvoiceExportParams) =>
  downloadFinanceExcel(`${FINANCE_BASE}/tax-invoices/excel/export`, params, 'hoa_don_gtgt.xlsx');

export const downloadTaxInvoiceTemplate = () =>
  downloadFinanceExcel(`${FINANCE_BASE}/tax-invoices/excel/template`, undefined, 'mau_nhap_hoa_don_gtgt.xlsx');

export const previewTaxInvoiceImport = async (
  file: File,
  direction?: TaxInvoiceDirection,
): Promise<TaxInvoiceImportPreviewResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  if (direction) formData.append('direction', direction);
  const response = await api.post<TaxInvoiceImportPreviewResponse>(`${FINANCE_BASE}/tax-invoices/excel/preview`, formData);
  return response.data;
};

export const validateTaxInvoiceImport = async (
  rows: TaxInvoiceImportRow[],
  signal?: AbortSignal,
): Promise<TaxInvoiceImportValidateResponse> => {
  const response = await api.post<TaxInvoiceImportValidateResponse>(
    `${FINANCE_BASE}/tax-invoices/excel/validate`,
    { rows: rows.map(toTaxInput) },
    { signal },
  );
  return response.data;
};

export const commitTaxInvoiceImport = async (rows: TaxInvoiceImportRow[]): Promise<TaxInvoiceImportCommitResponse> => {
  const response = await api.post<TaxInvoiceImportCommitResponse>(`${FINANCE_BASE}/tax-invoices/excel/commit`, {
    rows: rows.map(toTaxInput),
  });
  return response.data;
};

export const bulkDeleteTaxInvoices = async (ids: number[]): Promise<BulkDeleteFinanceResponse> => {
  const response = await api.post<BulkDeleteFinanceResponse>(`${FINANCE_BASE}/tax-invoices/bulk-delete`, { ids });
  return response.data;
};

// ---------- Phiếu ----------
export const exportVouchersExcel = (params: VoucherExportParams) =>
  downloadFinanceExcel(`${FINANCE_BASE}/vouchers/excel/export`, params, `phieu_${params.voucherGroup}.xlsx`);

export const downloadVoucherTemplate = (voucherGroup: FinanceVoucherGroup) =>
  downloadFinanceExcel(`${FINANCE_BASE}/vouchers/excel/template`, { voucherGroup }, `mau_nhap_phieu_${voucherGroup}.xlsx`);

export const previewVoucherImport = async (
  file: File,
  voucherGroup: FinanceVoucherGroup,
): Promise<VoucherImportPreviewResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('voucherGroup', voucherGroup);
  const response = await api.post<VoucherImportPreviewResponse>(`${FINANCE_BASE}/vouchers/excel/preview`, formData);
  return response.data;
};

export const validateVoucherImport = async (
  voucherGroup: FinanceVoucherGroup,
  rows: VoucherImportRow[],
  signal?: AbortSignal,
): Promise<VoucherImportValidateResponse> => {
  const response = await api.post<VoucherImportValidateResponse>(
    `${FINANCE_BASE}/vouchers/excel/validate`,
    { voucherGroup, rows: rows.map(toVoucherInput) },
    { signal },
  );
  return response.data;
};

export const commitVoucherImport = async (
  voucherGroup: FinanceVoucherGroup,
  rows: VoucherImportRow[],
): Promise<VoucherImportCommitResponse> => {
  const response = await api.post<VoucherImportCommitResponse>(`${FINANCE_BASE}/vouchers/excel/commit`, {
    voucherGroup,
    rows: rows.map(toVoucherInput),
  });
  return response.data;
};

export const bulkDeleteVouchers = async (ids: number[]): Promise<BulkDeleteFinanceResponse> => {
  const response = await api.post<BulkDeleteFinanceResponse>(`${FINANCE_BASE}/vouchers/bulk-delete`, { ids });
  return response.data;
};
