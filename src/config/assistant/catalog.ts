// Trợ lý XT, module Danh mục vật tư: nhãn tương ứng gói `modules/catalog` của backend
import type { AssistantCapabilityLabels } from '@/types';

export const catalogCapabilities = {
  find_catalog_materials: { running: 'Đang tra danh mục vật tư', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const catalogTables = {
  catalog_materials: 'Danh mục vật tư',
};

export const catalogEnums = {
  catalogKind: { profile_bar: 'Thanh nhôm', accessory: 'Phụ kiện', glass: 'Kính' },
};

export const catalogFields = {
  materialKind: 'Loại',
  price: 'Giá',
};
