// APEX, module Thiết kế cửa: nhãn tương ứng gói `modules/door_design` của backend (ghi thẳng, không qua thẻ nháp)
import type {
  ApexBatchSkipReason,
  ApexEditUndoSkipReason,
  AssistantCapabilityLabels,
  AssistantDoorSkipReason,
  AssistantDraftContinuation,
  AssistantStudioDesignStatus,
  DoorEditSkipReason,
} from '@/types';
import type { TagTone } from '@/components-remake/tag';
import type { DrawingProgress } from '@/utils/pdf/read-drawing';

export const doorDesignCapabilities = {
  create_project_doors: { running: 'Đang tạo cửa trong dự án', suggestions: ['Tạo cửa cho dự án đang mở'] },
  // Không gợi ý sẵn: phải đính kèm bản vẽ trước thì công cụ mới có dữ liệu
  create_project_doors_from_drawing: { running: 'Đang tạo cửa từ bản vẽ', suggestions: [] },
  edit_project_doors: { running: 'Đang sửa cửa trong dự án', suggestions: [] },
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
export const APEX_DOOR_TOOL_NAMES: ReadonlyArray<string> = ['create_project_doors', 'create_project_doors_from_drawing', 'edit_project_doors'];

export const APEX_NEEDS_REVIEW_LABEL = 'cần kiểm kỹ';
export const APEX_DOOR_SKIP_REASON_MAP: Record<AssistantDoorSkipReason, string> = {
  wood: 'cửa gỗ, chưa dựng được',
  no_template: 'không có mẫu cửa cùng bộ cánh',
  unsupported_shape: 'hình dạng chưa hỗ trợ (vòm, ghép khung, mặt dựng, lùa ghép ô cố định...)',
  unreadable: 'không đọc được rõ trên bản vẽ',
  size_missing: 'chưa có kích thước, cần bạn nhập',
};

export const APEX_EDIT_SKIP_REASON_MAP: Record<DoorEditSkipReason, string> = {
  not_found: 'không tìm thấy cửa',
  locked: 'cửa đang bị khóa sửa',
  conflict: 'người khác vừa sửa cửa này',
  invalid_design: 'thiết kế sau khi sửa không hợp lệ',
  unsupported: 'chưa hỗ trợ sửa kiểu này',
  needs_confirm: 'cần bạn xác nhận trước',
  no_change: 'không có gì thay đổi',
};

export const APEX_EDIT_UNDO_SKIP_REASON_MAP: Record<ApexEditUndoSkipReason, string> = {
  edited: 'đã được sửa tiếp',
  locked: 'đang bị khóa sửa',
  deleted: 'đã bị xóa',
  snapshot_missing: 'không còn bản lưu trước khi sửa',
};

/** Dùng khi máy chủ mới trả mã lý do mà giao diện chưa biết */
export const APEX_UNKNOWN_SKIP_REASON = 'không xử lý được';
export const APEX_UNDO_PERMISSION_EDIT = 'project_door_position:update';

// --- Đọc bản vẽ PDF tại trình duyệt ---

/** Số trang lớn nhất máy chủ nhận (chỉ số trang từ 1 đến đây) */
export const DRAWING_MAX_PAGE_INDEX = 300;
/** Số trang tối đa gửi tới model trong một lần đọc; tệp nhiều hơn thì người dùng chọn khoảng trang */
export const DRAWING_MAX_MODEL_PAGES = 120;
/** Số yêu cầu đọc cả trang (lượt 1) gửi song song */
export const DRAWING_OVERVIEW_CONCURRENCY = 3;
/** Số yêu cầu đọc ảnh cắt từng cửa (lượt 2) gửi song song; cũng là số ảnh tối đa giữ trong bộ nhớ */
export const DRAWING_DETAIL_CONCURRENCY = 4;
/** Hạn chót một yêu cầu đọc ảnh (ms) */
export const DRAWING_CALL_TIMEOUT_MS = 170_000;
/** Ảnh đang được đọc ở yêu cầu khác: chờ bấy nhiêu ms rồi thử lại, tối đa bấy nhiêu lần */
export const DRAWING_RATE_LIMIT_WAIT_MS = 5000;
export const DRAWING_RATE_LIMIT_RETRIES = 3;
/** Ảnh gửi đi: cạnh tối đa (px) và dung lượng tối đa, khớp giới hạn của máy chủ */
export const DRAWING_IMAGE_MAX_SIDE = 1568;
export const DRAWING_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
/** Lề quanh ảnh cắt một cửa, theo phần nghìn của trang (1,5%) */
export const DRAWING_CROP_MARGIN = 15;

/** Giai đoạn chữ: giới hạn khớp máy chủ (/assistant/drawing-texts) */
export const DRAWING_TEXT_MAX_PAGES_PER_REQUEST = 25;
export const DRAWING_TEXT_MAX_ITEMS_PER_PAGE = 1500;
export const DRAWING_TEXT_MAX_ITEMS_PER_REQUEST = 12_000;
export const DRAWING_TEXT_ITEM_MAX_CHARS = 200;
/** Hạn chót lấy chữ một trang (ms): trang vector nặng bị bỏ qua, vẫn đọc ảnh */
export const DRAWING_TEXT_PAGE_TIMEOUT_MS = 20_000;
/** Số trang lấy chữ song song */
export const DRAWING_TEXT_EXTRACT_CONCURRENCY = 4;
/** Hạn chót một yêu cầu phân loại chữ (ms) và số lần chờ khi bị giới hạn tốc độ */
export const DRAWING_TEXT_CALL_TIMEOUT_MS = 30_000;
export const DRAWING_TEXT_RATE_LIMIT_WAIT_MS = 10_000;
export const DRAWING_TEXT_RATE_LIMIT_RETRIES = 2;

export const DRAWING_TOGGLE_LABEL = 'Đọc như bản vẽ cửa';
export const DRAWING_PRIVACY_HINT =
  'Chữ trong các trang được gửi lên máy chủ để phân loại trang (không lưu chữ thô). Khi đọc, ảnh các trang, kể cả khung tên, vẫn được gửi tới dịch vụ AI.';
export const DRAWING_PHASE_MAP: Record<DrawingProgress['phase'], string> = {
  preparing: 'Đang mở bản vẽ',
  text: 'Đang lọc trang theo chữ',
  overview: 'Đang đọc trang',
  detail: 'Đang đọc cửa',
};

export const drawingDefaultMessage = (fileName: string) => `Tạo cửa từ bản vẽ ${fileName}`;

export const DRAWING_NEEDS_PROJECT_HINT = 'Chưa mở dự án: nhắn tên hoặc mã dự án, APEX sẽ đọc bản vẽ vào dự án đó.';
export const DRAWING_WAITING_NOTE = 'Tệp đang được giữ ở máy, APEX sẽ đọc khi biết dự án. Đừng tải lại trang.';
export const DRAWING_REATTACH_NOTE = 'Tệp bản vẽ không còn ở máy, hãy đính kèm lại rồi gửi trong dự án.';
export const apexContinueMessage = (projectName: string) => `Tiếp tục tạo cửa cho dự án ${projectName}`;
export const APEX_CONTINUE_LABEL: Record<AssistantDraftContinuation, string> = { create_doors: 'Tạo cửa tiếp', read_drawing: 'Đọc bản vẽ' };
export const APEX_CONTINUATION_NOTE: Record<AssistantDraftContinuation, string> = {
  create_doors: 'Sau khi xác nhận, APEX tự tạo tiếp các cửa trong dự án này.',
  read_drawing: 'Sau khi xác nhận, APEX đọc bản vẽ đang giữ vào dự án này. Đừng tải lại trang.',
};
export const drawingSkippedNotice = (count: number) => `Đã bỏ qua ${count} trang có chữ cho thấy không phải bản vẽ cửa.`;
export const drawingReadSkippedLabel = (count: number) => `Đọc thêm ${count} trang đã bỏ qua`;
export const drawingReadSkippedQueued = (count: number) => `Lần gửi tới sẽ đọc cả ${count} trang đã bỏ qua.`;

export const drawingNoDoorNotice = (pagesRead: number) => `Đã đọc ${pagesRead} trang, không thấy bảng thống kê hay chi tiết cửa nào.`;
export const drawingReadRangeNotice = (pagesRead: number, from: number, to: number, totalPages: number) =>
  `Đã đọc ${pagesRead} trang (trang ${from} đến ${to} trong ${totalPages} trang).`;
export const DRAWING_RANGE_FROM_LABEL = 'Đọc từ trang';
export const DRAWING_RANGE_TO_LABEL = 'đến trang';
export const drawingRangeHint = (totalPages: number) =>
  `Tệp có ${totalPages} trang; mỗi lần đọc tối đa ${DRAWING_MAX_MODEL_PAGES} trang (trang 1 đến ${DRAWING_MAX_PAGE_INDEX}).`;
export const drawingRangeError = (totalPages: number) =>
  `Khoảng trang không hợp lệ: từ 1 đến ${Math.min(totalPages, DRAWING_MAX_PAGE_INDEX)}, tối đa ${DRAWING_MAX_MODEL_PAGES} trang.`;

// Sửa trực tiếp trong Door Studio
export const APEX_STUDIO_MAX_CONFIG_BYTES = 64 * 1024;
export const APEX_STUDIO_TOO_LARGE_NOTE = 'Bản vẽ quá lớn nên APEX không đọc được phần đang vẽ.';
export const APEX_STUDIO_CLOSED_NOTE = 'Studio của cửa này đã đóng nên thiết kế không được áp.';
export const APEX_STUDIO_BUSY_NOTE = 'Studio đang tính chia đố, hãy thử lại sau giây lát.';
export const APEX_STUDIO_SKETCH_NOTE = 'Cửa nhà cung cấp chỉ phác thảo, APEX không áp được thiết kế.';
export const APEX_STUDIO_UNDO_CONFIRM = 'Bạn đã sửa thêm sau khi áp. Hoàn tác sẽ bỏ cả phần sửa đó.';
export const APEX_STUDIO_STATUS_MAP: Record<AssistantStudioDesignStatus, { label: string; tone: TagTone }> = {
  applied: { label: 'Đã áp vào bản vẽ', tone: 'green' },
  mismatch: { label: 'Bạn vừa vẽ tiếp', tone: 'amber' },
  closed: { label: 'Chưa áp', tone: 'slate' },
  rejected: { label: 'Không áp được', tone: 'red' },
  undone: { label: 'Đã hoàn tác', tone: 'slate' },
  discarded: { label: 'Đã bỏ', tone: 'slate' },
};
