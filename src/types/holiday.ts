export interface HolidayDepartment {
  id: number;
  name: string;
}

export interface Holiday {
  id: number;
  name: string;
  /** YYYY-MM-DD */
  startDate: string;
  endDate: string;
  appliesToAll: boolean;
  /** Rỗng khi áp dụng cho tất cả phòng ban */
  departments: HolidayDepartment[];
  createdAt: string;
}

export interface HolidayPayload {
  name: string;
  startDate: string;
  endDate: string;
  appliesToAll: boolean;
  departmentIds: number[];
}
