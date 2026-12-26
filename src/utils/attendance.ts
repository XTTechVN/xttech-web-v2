import queryClient from '@/utils/query';

// Gửi / duyệt / từ chối / xóa đơn có thể đổi chấm công nên làm mới cả bảng công, báo cáo và trang chủ
export const invalidateAdjustmentData = () =>
  [
    'adjustments',
    'adjustments-stats',
    'adjustment-requests',
    'attendances',
    'attendances-stats',
    'attendance-report',
    'employee-attendance-detail',
    'personal-recent-attendances',
    'my-today-attendance',
    'dashboard-summary',
    'attendance-gate',
    'attendance-missing',
  ].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
