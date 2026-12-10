// Trợ lý XT, module Gói dịch vụ (chỉ tra cứu): nhãn tương ứng gói `modules/subscription` của backend
import type { AssistantCapabilityLabels } from '@/types';
import { MODULE_SHORT_NAMES } from '@/utils/module-name';

export const subscriptionCapabilities = {
  get_subscription: { running: 'Đang xem gói dịch vụ', suggestions: ['Gói dịch vụ còn hạn đến khi nào?'] },
} satisfies AssistantCapabilityLabels;

export const subscriptionTables = {
  subscription_usage: 'Gói dịch vụ và hạn mức',
};

export const subscriptionEnums = {
  // Hạn mức tài liệu tính theo dung lượng
  limitKey: { ...MODULE_SHORT_NAMES, doc: 'Tài liệu (GB)' },
};

export const subscriptionFields = {
  limitName: 'Hạn mức',
  used: 'Đã dùng',
  limitValue: 'Tối đa',
  limitPeriod: 'Chu kỳ',
  planName: 'Gói',
  expiresOn: 'Hết hạn',
  daysLeft: 'Số ngày còn lại',
};
