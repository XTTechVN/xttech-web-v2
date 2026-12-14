import api from '@/utils/api';
import { downloadOrShareBlob, getFilenameFromContentDisposition, parseBlobError } from '@/utils';
import type { BaseResponseWithPagination } from '@/components';
import type {
  EvidenceMediaItem,
  StaffTask,
  StaffTaskBatchCreateResponse,
  StaffTaskBulkCompletePayload,
  StaffTaskBulkCompleteResponse,
  StaffTaskCompletePayload,
  StaffTaskCreatePayload,
  StaffTaskMonthlyReport,
  StaffTaskMonthlyReportParams,
  StaffTaskQueryParams,
  StaffTaskReopenPayload,
  StaffTaskScope,
  StaffTaskSelfReportCreatePayload,
  StaffTaskSelfReportUpdatePayload,
  StaffTaskSummary,
  StaffTaskUpdatePayload,
} from '@/types';

export const getStaffTasks = async (params?: StaffTaskQueryParams): Promise<BaseResponseWithPagination<StaffTask>> => {
  const response = await api.get('/api/v1/tasks', { params });
  const { items, meta } = response.data;
  return {
    items: items || [],
    meta: {
      total: meta?.total ?? 0,
      offset: meta?.offset ?? 0,
      limit: meta?.limit ?? 20,
      next: meta?.next ?? false,
    },
  };
};

export const getStaffTaskSummary = async (params?: {
  scope?: StaffTaskScope;
  assigneeId?: string;
  departmentId?: number;
}): Promise<StaffTaskSummary> => {
  const response = await api.get<StaffTaskSummary>('/api/v1/tasks/summary', { params });
  return response.data;
};

// Thống kê công việc theo nhân viên trong tháng
export const getStaffTaskMonthlyReport = async (params: StaffTaskMonthlyReportParams): Promise<StaffTaskMonthlyReport> => {
  const response = await api.get<StaffTaskMonthlyReport>('/api/v1/tasks/reports/monthly', { params });
  return response.data;
};

// Xuất thống kê công việc trong tháng ra file Excel (.xlsx)
export const exportStaffTaskMonthlyReport = async (params: StaffTaskMonthlyReportParams): Promise<void> => {
  try {
    const response = await api.get<Blob>('/api/v1/tasks/reports/monthly/export', { params, responseType: 'blob' });
    const departmentSuffix = params.departmentId ? `_pb${params.departmentId}` : '';
    const fileName = getFilenameFromContentDisposition(
      response.headers['content-disposition'],
      `bao_cao_cong_viec_${params.month}${departmentSuffix}.xlsx`,
    );
    await downloadOrShareBlob(response.data, fileName);
  } catch (error) {
    throw await parseBlobError(error);
  }
};

export const getStaffTask = async (taskId: number): Promise<StaffTask> => {
  const response = await api.get<StaffTask>(`/api/v1/tasks/${taskId}`);
  return response.data;
};

export const createStaffTasks = async (data: StaffTaskCreatePayload): Promise<StaffTaskBatchCreateResponse> => {
  const response = await api.post<StaffTaskBatchCreateResponse>('/api/v1/tasks', data);
  return response.data;
};

export const updateStaffTask = async (taskId: number, data: StaffTaskUpdatePayload): Promise<StaffTask> => {
  const response = await api.put<StaffTask>(`/api/v1/tasks/${taskId}`, data);
  return response.data;
};

export const completeStaffTask = async (taskId: number, data: StaffTaskCompletePayload = {}): Promise<StaffTask> => {
  const response = await api.post<StaffTask>(`/api/v1/tasks/${taskId}/complete`, data);
  return response.data;
};

export const startStaffTask = async (taskId: number): Promise<StaffTask> => {
  const response = await api.post<StaffTask>(`/api/v1/tasks/${taskId}/start`);
  return response.data;
};

export const bulkCompleteStaffTasks = async (data: StaffTaskBulkCompletePayload): Promise<StaffTaskBulkCompleteResponse> => {
  const response = await api.post<StaffTaskBulkCompleteResponse>('/api/v1/tasks/bulk-complete', data);
  return response.data;
};

export const reopenStaffTask = async (taskId: number, data: StaffTaskReopenPayload = {}): Promise<StaffTask> => {
  const response = await api.post<StaffTask>(`/api/v1/tasks/${taskId}/reopen`, data);
  return response.data;
};

export const deleteStaffTask = async (taskId: number): Promise<StaffTask> => {
  const response = await api.delete<StaffTask>(`/api/v1/tasks/${taskId}`);
  return response.data;
};

// Nhân viên tự báo cáo việc đã làm
export const createSelfReport = async (data: StaffTaskSelfReportCreatePayload): Promise<StaffTask> => {
  const response = await api.post<StaffTask>('/api/v1/tasks/self-reports', data);
  return response.data;
};

export const updateSelfReport = async (taskId: number, data: StaffTaskSelfReportUpdatePayload): Promise<StaffTask> => {
  const response = await api.put<StaffTask>(`/api/v1/tasks/self-reports/${taskId}`, data);
  return response.data;
};

export const deleteSelfReport = async (taskId: number): Promise<StaffTask> => {
  const response = await api.delete<StaffTask>(`/api/v1/tasks/self-reports/${taskId}`);
  return response.data;
};

export const uploadStaffTaskEvidence = async (file: File): Promise<EvidenceMediaItem> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post<EvidenceMediaItem>('/api/v1/tasks/upload-evidence', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};
