// Trợ lý XT, module Hồ sơ nhân sự: nhãn tương ứng gói `modules/people` của backend
import type { AssistantCapabilityLabels } from '@/types';

export const peopleCapabilities = {
  find_employees: { running: 'Đang tìm nhân sự', suggestions: [] },
  get_departments: { running: 'Đang xem phòng ban', suggestions: ['Công ty có những phòng ban nào?'] },
  get_employee_profile: { running: 'Đang xem hồ sơ nhân viên', suggestions: ['Hồ sơ của tôi'] },
  get_department_members: { running: 'Đang xem thành viên phòng ban', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const peopleTables = {
  employee_profile: 'Hồ sơ nhân viên',
};

export const peopleFields = {
  fullName: 'Họ và tên',
  gender: 'Giới tính',
  birthday: 'Ngày sinh',
  phoneNumber: 'Điện thoại',
  email: 'Email',
  address: 'Địa chỉ',
  joinedOn: 'Ngày vào làm',
  departmentName: 'Phòng ban',
  positionName: 'Chức vụ',
  roleNames: 'Vai trò',
};
