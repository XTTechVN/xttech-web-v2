// Trợ lý XT, module Sản xuất, lắp đặt, nghiệm thu: nhãn tương ứng gói `modules/production` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { DOOR_STATUS_MAP } from '../project';
import { fromStatusMap } from './to-enum-map';

export const productionCapabilities = {
  get_door_progress: { running: 'Đang xem tiến độ từng bộ cửa', suggestions: ['Cửa của một dự án đang ở bước nào?'] },
  get_production_orders: { running: 'Đang xem lệnh sản xuất', suggestions: [] },
  get_acceptances: { running: 'Đang xem biên bản nghiệm thu', suggestions: [] },
  draft_door_factory_done: { running: 'Đang soạn thẻ báo sản xuất xong', suggestions: [] },
  draft_door_installed: { running: 'Đang soạn thẻ báo đã lắp', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const productionDrafts = {
  'door.factory_done': { title: 'Báo cửa đã sản xuất xong', confirmLabel: 'Xác nhận sản xuất xong', done: 'Đã cập nhật: cửa sản xuất xong.', linkLabel: 'Mở dự án', listPath: '/app/projects' },
  'door.installed': { title: 'Báo cửa đã lắp đặt', confirmLabel: 'Xác nhận đã lắp', done: 'Đã cập nhật: cửa đã lắp đặt.', linkLabel: 'Mở dự án', listPath: '/app/projects' },
} satisfies AssistantDraftKindLabels;

export const productionEnums = {
  doorStage: fromStatusMap(DOOR_STATUS_MAP),
};

export const productionFields = {
  project: 'Dự án',
  doorCode: 'Bộ cửa',
  floor: 'Tầng',
  fromStage: 'Đang ở bước',
  toStage: 'Chuyển sang',
};
