import { ALUMINUM_PALETTE, FRAME_SHAPE_ITEMS, SASH_TYPE_ITEMS } from '@/components/door-studio/studio-types';
import { TYPE_TO_FAMILY_MAP } from '@/components/door-studio/studio-constants';
import {
  DOOR_FULFILLMENT_TYPE_MAP,
  DOOR_HISTORY_CATEGORY_LABELS,
  DOOR_HISTORY_EVENT_LABELS,
  DOOR_HISTORY_FIELD_CATEGORY,
  DOOR_HISTORY_FIELD_LABELS,
  POSITION_COST_STATUS_MAP,
  POSITION_VISUAL_MODE_MAP,
  SUPPLIER_DOOR_TYPE_OPTIONS,
  getDoorStageLabel,
} from '@/config';
import type {
  DoorFulfillmentType,
  DoorHistoryChange,
  DoorHistoryField,
  DoorHistoryValue,
  DoorPositionHistoryItem,
  PositionCostStatus,
  PositionVisualMode,
} from '@/types';
import { formatCurrency } from '@/utils';

const BOOLEAN_LABELS: Partial<Record<DoorHistoryField, [string, string]>> = {
  installation_included: ['Có', 'Không'],
  custom_image: ['Có ảnh', 'Không có ảnh'],
  group: ['Trong nhóm', 'Đứng riêng'],
};

function emptyLabel(field: DoorHistoryField): string {
  if (field === 'glass' || field === 'cell_glass') return 'Mặc định';
  if (field.endsWith('_profile')) return 'Chưa chọn';
  if (field === 'accessories' || field === 'accessory_combos') return 'Không có';
  return '—';
}

export function formatHistoryValue(field: DoorHistoryField, value: DoorHistoryValue): string {
  if (value === null) return emptyLabel(field);
  if (typeof value === 'boolean') {
    const [yes, no] = BOOLEAN_LABELS[field] ?? ['Có', 'Không'];
    return value ? yes : no;
  }
  const code = String(value);
  switch (field) {
    case 'width':
    case 'height':
      return `${code} mm`;
    case 'supplier_cost_price':
      return formatCurrency(value);
    case 'accessories':
      return `SL ${code}`;
    case 'accessory_combos':
      // Mã từ backend: số bộ, 'auto', 'default' (theo combo) hoặc 'override:<số lượng món>'
      if (code === 'auto') return 'Tự động';
      if (code === 'default') return 'Theo combo';
      return code.startsWith('override:') ? `Ghi đè ${code.slice('override:'.length)}` : `SL ${code}`;
    case 'cell_layout':
      return `${code} ô`;
    case 'fulfillment_type':
      return DOOR_FULFILLMENT_TYPE_MAP[code as DoorFulfillmentType]?.label ?? code;
    case 'cost_status':
      return POSITION_COST_STATUS_MAP[code as PositionCostStatus]?.label ?? code;
    case 'visual_mode':
      return POSITION_VISUAL_MODE_MAP[code as PositionVisualMode] ?? code;
    case 'door_type':
      return TYPE_TO_FAMILY_MAP[code] ?? SUPPLIER_DOOR_TYPE_OPTIONS.find((o) => o.value === code)?.label ?? code;
    case 'frame_shape':
      return FRAME_SHAPE_ITEMS.find((shape) => shape.id === code)?.name ?? code;
    case 'cell_sash_type':
      return SASH_TYPE_ITEMS.find((sash) => sash.id === code)?.name ?? code;
    case 'progress_status':
      return getDoorStageLabel(code).label;
    case 'aluminum_color':
    case 'hardware_color':
      return (
        ALUMINUM_PALETTE.find((c) => c.code === code || c.colorHex.toLowerCase() === code.toLowerCase())?.name ?? code
      );
    default:
      return code;
  }
}

export const historyChangeLabel = (change: DoorHistoryChange): string =>
  change.scope ? `${DOOR_HISTORY_FIELD_LABELS[change.field]} · ${change.scope}` : DOOR_HISTORY_FIELD_LABELS[change.field];

/** Câu thay cho cặp "trước → sau" khi thay đổi không so được bằng một giá trị; null = hiện cặp giá trị */
export function historyChangeSummary(change: DoorHistoryChange): string | null {
  if (change.field === 'custom_image' && change.before === true && change.after === true) return 'Đã đổi ảnh';
  if (change.before === null && change.after === null) return 'Đã thay đổi';
  return null;
}

/** Tiêu đề ngắn của một mục; sự kiện sửa thì nêu nhóm nội dung đã sửa */
export function historyHeadline(item: DoorPositionHistoryItem): string {
  const isEdit = item.eventType === 'updated' || item.eventType === 'design_saved';
  if (!isEdit) return DOOR_HISTORY_EVENT_LABELS[item.eventType];
  if (item.changes.length === 0) {
    return item.hasDetail ? 'Lưu lại, không đổi nội dung' : DOOR_HISTORY_EVENT_LABELS[item.eventType];
  }
  const categories = new Set(item.changes.map((change) => DOOR_HISTORY_FIELD_CATEGORY[change.field]));
  return `Sửa ${Array.from(categories, (category) => DOOR_HISTORY_CATEGORY_LABELS[category]).join(', ')}`;
}

export const historyActorName = (item: DoorPositionHistoryItem): string =>
  item.actor?.fullName ?? (item.actorType === 'system' ? 'Hệ thống' : 'Không rõ người thực hiện');

export const formatHistoryTime = (iso: string): string =>
  new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
