// Trợ lý XT, module Tổng quan: nhãn tương ứng gói `modules/overview` của backend
import type { AssistantCapabilityLabels } from '@/types';

export const overviewCapabilities = {
  get_overview: { running: 'Đang xem số liệu tổng quan', suggestions: ['Tình hình hôm nay thế nào?'] },
} satisfies AssistantCapabilityLabels;
