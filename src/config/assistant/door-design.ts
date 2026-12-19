// APEX, module Thiết kế cửa: nhãn tương ứng gói `modules/door_design` của backend (ghi thẳng, không qua thẻ nháp)
import type { ApexBatchSkipReason, AssistantCapabilityLabels, AssistantDoorSkipReason } from '@/types';
import type { DrawingProgress } from '@/utils/pdf/read-drawing';

export const doorDesignCapabilities = {
  create_project_doors: { running: 'Đang tạo cửa trong dự án', suggestions: ['Tạo cửa cho dự án đang mở'] },
  // Không gợi ý sẵn: phải đính kèm bản vẽ trước thì công cụ mới có dữ liệu
  create_project_doors_from_drawing: { running: 'Đang tạo cửa từ bản vẽ', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const APEX_UNREVIEWED_LABEL = 'APEX tạo, chưa kiểm';
export const APEX_BOM_MISSING_LABEL = 'chưa tính được BOM';
export const APEX_REVIEW_LABEL = 'Đã kiểm';
export const APEX_UNDO_LABEL = 'Hoàn tác';

export const APEX_BATCH_SKIP_REASON_MAP: Record<ApexBatchSkipReason, string> = {
  edited: 'đã được sửa',
  status_changed: 'đã đổi trạng thái',
  in_contract: 'đã vào hợp đồng',
  in_production: 'đã vào lệnh sản xuất',
  in_glass_order: 'đã vào đơn đặt kính',
};

/** Công cụ ghi cửa thẳng vào dự án: đã chạy thì phải tải lại dữ liệu dự án */
export const APEX_DOOR_TOOL_NAMES: ReadonlyArray<string> = ['create_project_doors', 'create_project_doors_from_drawing'];

export const APEX_NEEDS_REVIEW_LABEL = 'cần kiểm kỹ';
export const APEX_DOOR_SKIP_REASON_MAP: Record<AssistantDoorSkipReason, string> = {
  wood: 'cửa gỗ, chưa dựng được',
  no_template: 'không có mẫu cửa cùng bộ cánh',
  unsupported_shape: 'hình dạng chưa hỗ trợ (vòm, ghép khung, mặt dựng, lùa ghép ô cố định...)',
  unreadable: 'không đọc được rõ trên bản vẽ',
};

// --- Đọc bản vẽ PDF tại trình duyệt ---

export const DRAWING_MAX_PAGES = 80;
/** Số yêu cầu đọc ảnh cắt từng cửa (lượt 2) gửi song song; cũng là số ảnh tối đa giữ trong bộ nhớ */
export const DRAWING_DETAIL_CONCURRENCY = 4;
/** Ảnh gửi đi: cạnh tối đa (px) và dung lượng tối đa, khớp giới hạn của máy chủ */
export const DRAWING_IMAGE_MAX_SIDE = 1568;
export const DRAWING_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
/** Lề quanh ảnh cắt một cửa, theo phần nghìn của trang (1,5%) */
export const DRAWING_CROP_MARGIN = 15;

export const DRAWING_TOGGLE_LABEL = 'Đọc như bản vẽ cửa';
export const DRAWING_PRIVACY_HINT = 'Ảnh các trang, kể cả khung tên, được gửi tới dịch vụ AI.';
export const DRAWING_PHASE_MAP: Record<DrawingProgress['phase'], string> = {
  preparing: 'Đang mở bản vẽ',
  overview: 'Đang đọc trang',
  detail: 'Đang đọc cửa',
};

export const drawingDefaultMessage = (fileName: string) => `Tạo cửa từ bản vẽ ${fileName}`;
