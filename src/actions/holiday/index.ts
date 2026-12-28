import type { Holiday, HolidayPayload } from '@/types';
import api from '@/utils/api';

const URL = '/api/v1/holidays';

// Ngày nghỉ lễ trong năm (backend sắp theo ngày bắt đầu)
export const getHolidays = async (year: number): Promise<Holiday[]> => {
  const res = await api.get<{ items: Holiday[] }>(URL, { params: { year, limit: 100 } });
  return res.data.items;
};

export const createHoliday = async (data: HolidayPayload): Promise<Holiday> => (await api.post<Holiday>(URL, data)).data;

export const updateHoliday = async (id: number, data: HolidayPayload): Promise<Holiday> =>
  (await api.put<Holiday>(`${URL}/${id}`, data)).data;

export const deleteHoliday = async (id: number): Promise<void> => {
  await api.delete(`${URL}/${id}`);
};
