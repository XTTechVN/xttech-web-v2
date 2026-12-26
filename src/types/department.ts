export interface Department {
  id: number;
  name: string;
  code: string;
  mainColor: string;
  mainIcon: string;
  createdAt: string;
  /** Ngày bật "bắt buộc chấm công khi mở app" (YYYY-MM-DD); null là không áp dụng */
  attendanceGateFrom: string | null;
}

export interface DepartmentPayload {
  name: string;
  code: string;
  attendanceGateEnabled: boolean;
}
