import type {
  AttendanceGateState,
  BulkReviewPayload,
  BulkReviewResult,
  MissingShift,
  PunchFailurePayload,
  ShiftExplanation,
} from '@/types';
import api from '@/utils/api';

const ATTENDANCES = '/api/v1/attendances';
const REQUESTS = '/api/v1/attendance-request';

export const getAttendanceGate = async (): Promise<AttendanceGateState> => {
  const res = await api.get<AttendanceGateState>(`${ATTENDANCES}/gate`);
  return res.data;
};

export const createPunchFailure = async (data: PunchFailurePayload): Promise<void> => {
  await api.post(`${ATTENDANCES}/punch-failures`, data);
};

export const getMissingShifts = async (): Promise<MissingShift[]> => {
  const res = await api.get<{ items: MissingShift[] }>(`${REQUESTS}/missing`);
  return res.data.items;
};

export const createExplanations = async (items: ShiftExplanation[]): Promise<void> => {
  await api.post(`${REQUESTS}/explanations`, { items });
};

export const bulkReviewAdjustmentRequests = async (data: BulkReviewPayload): Promise<BulkReviewResult[]> => {
  const res = await api.post<{ items: BulkReviewResult[] }>(`${REQUESTS}/bulk-review`, data);
  return res.data.items;
};
