// APEX: khớp 1:1 với `app/schemas/assistant/*` của backend
import type { ApexBatchUndoResult, ApexEditUndoResult } from './project';

export type AssistantCapabilityKey =
  | 'find_employees'
  | 'get_my_attendance'
  | 'get_my_leave_requests'
  | 'get_my_tasks'
  | 'list_leave_requests_to_review'
  | 'draft_leave_request'
  | 'draft_staff_task'
  | 'draft_attendance_request'
  | 'draft_review_leave_request'
  | 'get_team_attendance'
  | 'get_department_roster'
  | 'get_attendance_requests'
  | 'list_attendance_requests_to_review'
  | 'draft_review_attendance_request'
  | 'draft_delete_leave_request'
  | 'draft_delete_attendance_request'
  | 'get_team_tasks'
  | 'get_task_month_report'
  | 'draft_start_task'
  | 'draft_complete_task'
  | 'draft_update_task'
  | 'get_suggestions'
  | 'draft_suggestion'
  | 'draft_review_suggestion'
  | 'draft_delete_suggestion'
  | 'get_attendance_summary'
  | 'get_work_shifts'
  | 'get_departments'
  | 'get_employee_profile'
  | 'get_department_members'
  | 'get_overview'
  | 'find_customers'
  | 'get_customer_care'
  | 'get_customer_detail'
  | 'find_customer_providers'
  | 'draft_customer_log'
  | 'draft_customer'
  | 'draft_update_customer'
  | 'find_projects'
  | 'get_project_progress'
  | 'get_project_history'
  | 'get_project_detail'
  | 'get_project_statistics'
  | 'get_pending_quotations'
  | 'get_project_quotations'
  | 'get_project_contracts'
  | 'get_project_payments'
  | 'draft_create_quotation'
  | 'draft_submit_quotation'
  | 'draft_approve_quotation'
  | 'draft_return_quotation'
  | 'get_door_progress'
  | 'get_production_orders'
  | 'get_acceptances'
  | 'get_warranty_visits'
  | 'draft_door_factory_done'
  | 'draft_door_installed'
  | 'draft_create_warranty_visit'
  | 'draft_start_warranty_visit'
  | 'draft_complete_warranty_visit'
  | 'draft_record_payment'
  | 'draft_create_contract'
  | 'draft_send_contract_for_signing'
  | 'draft_update_quotation'
  | 'find_stock_items'
  | 'get_stock_history'
  | 'get_warehouse_receipts'
  | 'check_material_shortage'
  | 'find_offcuts'
  | 'find_warehouse_suppliers'
  | 'get_supplier_detail'
  | 'draft_create_supplier'
  | 'draft_create_project'
  | 'draft_change_project_status'
  | 'get_glass_orders'
  | 'draft_receive_glass_order'
  | 'draft_create_receipt'
  | 'draft_approve_receipt'
  | 'draft_cancel_receipt'
  | 'draft_create_glass_order'
  | 'draft_send_glass_order'
  | 'find_catalog_materials'
  | 'get_finance_overview'
  | 'get_cashflow'
  | 'get_ledger_debts'
  | 'get_project_profit'
  | 'get_vat_summary'
  | 'get_tax_deadlines'
  | 'find_finance_refs'
  | 'draft_create_voucher'
  | 'draft_create_tax_invoice'
  | 'get_vouchers'
  | 'draft_update_voucher'
  | 'draft_approve_internal_voucher'
  | 'draft_cashier_confirm_voucher'
  | 'draft_post_voucher'
  | 'draft_void_voucher'
  | 'draft_delete_voucher'
  | 'draft_unpost_voucher'
  | 'find_documents'
  | 'get_rules'
  | 'draft_review_document'
  | 'draft_upload_document'
  | 'draft_add_document_version'
  | 'get_subscription'
  | 'create_project_doors'
  | 'create_project_doors_from_drawing'
  | 'edit_project_doors';

export interface AssistantCapability {
  key: AssistantCapabilityKey;
  /** `action`: công cụ ghi thẳng dữ liệu, không qua thẻ xác nhận */
  kind: 'read' | 'draft' | 'action';
}

/** Mức suy nghĩ của mô hình; nhà cung cấp đang chạy chỉ nhận các mức nằm trong `thinkingLevels` */
export type AssistantThinkingLevel = 'none' | 'minimal' | 'low' | 'medium' | 'high' | 'max';

export interface AssistantStatus {
  enabled: boolean;
  available: boolean;
  reason: 'org_disabled' | 'provider_not_configured' | null;
  limits: {
    perMinute: number;
    perDay: number;
    remainingToday: number;
    minuteResetsInSeconds: number | null;
  };
  capabilities: AssistantCapability[];
  /** Backend cũ không trả hai trường này: giao diện ẩn nút chọn mức */
  thinkingLevels?: AssistantThinkingLevel[];
  defaultThinkingLevel?: AssistantThinkingLevel;
  /** Tên nhà cung cấp AI đang chạy; backend cũ không trả: dùng chữ chung */
  providerLabel?: string;
}

export type AssistantMessageRole = 'user' | 'assistant';
export type AssistantMessageStatus = 'streaming' | 'ok' | 'error' | 'cancelled' | 'blocked';
export type AssistantFinishReason = 'stop' | 'max_tokens' | 'safety' | 'tool_limit';
export type AssistantToolStatus = 'running' | 'done' | 'denied' | 'error';

export type AssistantDraftKind =
  | 'leave_request.create'
  | 'staff_task.create'
  | 'leave_request.review'
  | 'attendance_request.create'
  | 'attendance_request.review'
  | 'leave_request.delete'
  | 'attendance_request.delete'
  | 'staff_task.start'
  | 'staff_task.complete'
  | 'suggestion.create'
  | 'suggestion.review'
  | 'suggestion.delete'
  | 'customer.create'
  | 'customer_log.create'
  | 'quotation.submit'
  | 'quotation.approve'
  | 'quotation.return'
  | 'door.factory_done'
  | 'door.installed'
  | 'warranty.create'
  | 'warranty.start'
  | 'warranty.complete'
  | 'payment.record'
  | 'contract.create'
  | 'contract.send'
  | 'quotation.update'
  | 'glass_order.receive'
  | 'glass_order.create'
  | 'glass_order.send'
  | 'warehouse_receipt.create'
  | 'warehouse_receipt.approve'
  | 'warehouse_receipt.cancel'
  | 'document.review'
  | 'document.upload'
  | 'document.version'
  | 'staff_task.update'
  | 'customer.update'
  | 'supplier.create'
  | 'project.create'
  | 'project.status_change'
  | 'quotation.create'
  | 'voucher.create'
  | 'tax_invoice.create'
  | 'voucher.update'
  | 'voucher.approve'
  | 'voucher.cashier_confirm'
  | 'voucher.post'
  | 'voucher.void'
  | 'voucher.delete'
  | 'voucher.unpost';
export type AssistantDraftStatus =
  | 'pending'
  | 'executing'
  | 'confirmed'
  | 'cancelled'
  | 'expired'
  | 'superseded'
  | 'failed'
  | 'unknown';
export type AssistantDraftWarningCode =
  | 'overlap_pending'
  | 'for_other_employee'
  | 'past_date'
  | 'possible_duplicate'
  | 'updates_attendance'
  | 'late_completion'
  | 'anonymous_post'
  | 'same_phone'
  | 'same_name'
  | 'sets_inactive'
  | 'same_project_name'
  | 'sets_customer_active'
  | 'locks_project_info'
  | 'default_pricing'
  | 'no_evidence_photo'
  | 'closes_production_order'
  | 'out_of_warranty'
  | 'warranty_not_started'
  | 'cannot_undo'
  | 'glass_design_changed'
  | 'open_file_first'
  | 'not_designated_approver'
  | 'no_attachment'
  | 'private_draft_document'
  | 'replaces_current_file'
  | 'image_shrunk'
  | 'reserves_stock'
  | 'changes_stock'
  | 'low_stock_after'
  | 'guessed_account'
  | 'cash_over_threshold'
  | 'negative_cash'
  | 'vat_mismatch'
  | 'missing_invoice'
  | 'reverses_ledger';
export type AssistantDraftFieldKind = 'text' | 'date' | 'datetime' | 'enum' | 'person' | 'number' | 'money' | 'percent' | 'link';
export type AssistantEnumDomain =
  | 'leaveType'
  | 'durationType'
  | 'taskPriority'
  | 'taskCategory'
  | 'reviewDecision'
  | 'attendanceRequestType'
  | 'suggestionType'
  | 'customerType'
  | 'customerKind'
  | 'careChannel'
  | 'careAssessment'
  | 'careResult'
  | 'quotationStatus'
  | 'contractStatus'
  | 'contractKind'
  | 'paymentStatus'
  | 'doorStage'
  | 'warrantyScope'
  | 'paymentMethod'
  | 'stockItemType'
  | 'stockUnit'
  | 'receiptType'
  | 'receiptReason'
  | 'receiptStatus'
  | 'catalogKind'
  | 'partnerType'
  | 'documentType'
  | 'documentStatus'
  | 'limitKey'
  | 'projectStatus'
  | 'supplierType'
  | 'voucherType'
  | 'voucherStatus'
  | 'voucherLineKind'
  | 'invoiceEvidence'
  | 'vatRate';

/** Nhãn mỗi module khai cho công cụ và loại phiếu của mình (`src/config/assistant/`) */
export type AssistantCapabilityLabels = Partial<Record<AssistantCapabilityKey, { running: string; suggestions: string[] }>>;

export interface AssistantDraftLabels {
  title: string;
  confirmLabel: string;
  done: string;
  linkLabel: string;
  listPath: string;
  danger?: boolean;
  /** Câu cảnh báo riêng của loại phiếu, thay câu chung */
  warnings?: Partial<Record<AssistantDraftWarningCode, string>>;
}

export type AssistantDraftKindLabels = Partial<Record<AssistantDraftKind, AssistantDraftLabels>>;

export interface AssistantDraftField {
  key: string;
  kind: AssistantDraftFieldKind;
  value: string | null;
  values: string[] | null;
  enumDomain: AssistantEnumDomain | null;
}

export type AssistantDraftContinuation = 'create_doors' | 'read_drawing';

export interface AssistantDraft {
  id: string;
  kind: AssistantDraftKind;
  status: AssistantDraftStatus;
  fields: AssistantDraftField[];
  warnings: Array<{ code: AssistantDraftWarningCode }>;
  expiresAt: string;
  result: { resourceType: 'leave_request' | 'staff_task' | 'attendance_request' | 'suggestion' | 'customer' | 'quotation' | 'door_position' | 'warranty_visit' | 'glass_order' | 'document' | 'supplier' | 'project' | 'warehouse_receipt' | 'voucher' | 'tax_invoice' | 'payment_transaction' | 'contract'; resourceId: string; path: string } | null;
  error: { code: string; message: string } | null;
  _can: { confirm: boolean; cancel: boolean };
  /** Việc APEX làm tiếp sau khi xác nhận thẻ tạo dự án; máy chủ cũ chưa có trường này */
  continuation?: AssistantDraftContinuation | null;
}

export type AssistantTableKind = 'pending_quotations' | 'project_quotations' | 'project_contracts' | 'project_payments' | 'stock_items' | 'warehouse_receipts' | 'catalog_materials' | 'finance_overview' | 'cashflow' | 'ledger_debts' | 'project_profit' | 'vat_summary' | 'documents' | 'document_rules' | 'subscription_usage' | 'employee_profile' | 'customer_profile' | 'customer_care_log' | 'project_profile' | 'supplier_profile' | 'vouchers';

export interface AssistantTableColumn {
  key: string;
  kind: AssistantDraftFieldKind;
  enumDomain: AssistantEnumDomain | null;
}

/** Bảng số liệu chỉ có trong luồng đang chạy: không lưu, không gửi cho AI */
export interface AssistantTable {
  id: string;
  kind: AssistantTableKind;
  subtitle: string | null;
  columns: AssistantTableColumn[];
  rows: Array<Array<string | null>>;
  summary: AssistantDraftField[];
  total: number;
  path: string;
}

export type AssistantFeedbackRating = 'up' | 'down';
export type AssistantFeedbackReason = 'wrong_data' | 'misunderstood' | 'cannot_do' | 'other';

/** `rating: null` là bỏ chấm; lý do chỉ đi kèm `down` */
export interface AssistantFeedback {
  rating: AssistantFeedbackRating | null;
  reason: AssistantFeedbackReason | null;
}

export type AssistantAttachmentKind = 'image' | 'document';

export interface AssistantAttachment {
  id: string;
  fileName: string;
  kind: AssistantAttachmentKind;
  mimeType: string;
  sizeBytes: number;
  expiresAt: string;
}

/** `click`: người dùng bấm phần tử; `next`: đọc xong bấm "Tiếp" */
export type AssistantTourAdvance = 'click' | 'next';

export interface AssistantTourStep {
  /** Giá trị thuộc tính `data-guide` của phần tử cần tô */
  target: string;
  title: string;
  text: string;
  advance: AssistantTourAdvance;
  /** Ô chỉ có với một số loại đơn hoặc phạm vi quyền: không thấy thì bỏ qua */
  optional: boolean;
}

/** Kịch bản chỉ dẫn trên màn hình: bước đầu là nút mở biểu mẫu, bước cuối là nút gửi, các bước giữa nằm trong drawer */
export interface AssistantTour {
  id: string;
  title: string;
  path: string;
  steps: AssistantTourStep[];
}

export interface AssistantMessage {
  id: number;
  role: AssistantMessageRole;
  content: string;
  status: AssistantMessageStatus;
  drafts: AssistantDraft[];
  hasTable: boolean;
  tours: AssistantTour[];
  /** Lựa chọn bấm nhanh (khung APEX riêng), 0..4 mục */
  choices: string[];
  attachments: AssistantAttachment[];
  feedback: AssistantFeedback | null;
  /** Các lần sửa cửa của tin này; máy chủ cũ chưa có trường này */
  doorsEdited?: AssistantDoorEdit[] | null;
  createdAt: string;
}

export interface AssistantConversationSummary {
  id: string;
  title: string | null;
  messageCount: number;
  lastMessageAt: string | null;
  createdAt: string;
}

export interface AssistantConversationDetail extends AssistantConversationSummary {
  messages: AssistantMessage[];
}

export interface AssistantMessageCreate {
  conversationId: string | null;
  content: string;
  clientMessageId: string;
  /** `guide`: kịch bản đang chạy và bước hiện tại (từ 0) */
  /** `projectId`: dự án đang mở trên màn hình; không có thì APEX không tạo được cửa */
  context: {
    path: string | null;
    guide?: { id: string; step: number };
    projectId?: number;
    /** Bản vẽ đang giữ ở máy, chờ biết dự án */
    pendingDrawing?: AssistantPendingDrawing;
    /** Thẻ tạo dự án vừa xác nhận, còn cửa cần tạo tiếp */
    continueDraftId?: string;
    /** Bản đang vẽ trong Studio (chưa lưu) */
    studio?: AssistantStudioContext;
  };
  attachmentIds: string[];
  /** Bỏ trống khi người dùng chưa chọn: máy chủ dùng mức mặc định */
  thinkingLevel?: AssistantThinkingLevel;
}

export interface AssistantPendingDrawing {
  /** Tối đa 200 ký tự */
  fileName: string;
  numPages: number | null;
}

export interface AssistantStudioContext {
  stamp: string;
  positionId: number | null;
  revision: number | null;
  width: number;
  height: number;
  doorType: string | null;
  doorSeriesId: number | null;
  colorId: number | null;
  glassId: number | null;
  systemConfig: Record<string, unknown>;
}

/** Sự kiện `studio_design`: thiết kế cho bản đang vẽ, máy chủ không ghi cơ sở dữ liệu */
export interface AssistantStudioDesign {
  designId: string;
  stamp: string;
  positionId: number | null;
  width: number;
  height: number;
  doorType: string | null;
  doorSeriesId: number | null;
  colorId: number | null;
  glassId: number | null;
  systemConfig: Record<string, unknown>;
  changes: string[];
  warnings: string[];
}

export type AssistantStudioDesignStatus = 'applied' | 'mismatch' | 'closed' | 'rejected' | 'undone' | 'discarded';

/** Bản trên màn hình của một thiết kế nhận từ APEX */
export interface AssistantStudioDesignEntry {
  design: AssistantStudioDesign;
  status: AssistantStudioDesignStatus;
  message?: string;
}

/** Sự kiện `project`: máy chủ đã xác định dự án cho tin này */
export interface AssistantProjectRef {
  projectId: number;
  code: string;
  name: string;
  readDrawing: boolean;
}

/** Một tin chữ của cuộc trò chuyện đã giải mã ở máy người gọi, gửi kèm lượt `@APEX` */
export interface AssistantChatContextLine {
  messageId: number;
  text: string;
}

/** Body của POST /assistant/chat-turns (gọi APEX trong Tin nhắn) */
export interface AssistantChatTurnCreate {
  chatConversationId: number;
  /** Tin "@APEX …" vừa gửi */
  chatMessageId: number;
  clientMessageId: string;
  content: string;
  /** Tối đa 30 tin trước tin gọi, cũ trước mới sau */
  context: AssistantChatContextLine[];
  /** Tệp của tin mà tin gọi đang trả lời: 0 hoặc 1 phần tử */
  files: AssistantChatFile[];
}

/** Lý do máy người gọi không gửi được nội dung tệp (mã nội bộ, máy chủ đổi thành ghi chú cho AI, không hiện trên UI) */
export type AssistantChatFileSkip = 'too_large' | 'unsupported' | 'unavailable';

/** Tệp gửi kèm lượt gọi APEX trong Tin nhắn; đúng một trong `data` / `skipped` khác null */
export interface AssistantChatFile {
  /** Tin chứa tệp (máy chủ kiểm thuộc cuộc, trước tin gọi, chưa thu hồi) */
  messageId: number;
  /** Tên gốc trong thông tin tệp đã giải mã */
  name: string;
  /** Base64 chuẩn của bản rõ, không có tiền tố `data:`; null khi `skipped` */
  data: string | null;
  skipped: AssistantChatFileSkip | null;
}

export interface AssistantCreatedDoor {
  id: number;
  code: string;
  floorName: string | null;
  width: number;
  height: number;
  bomOk: boolean;
  /** Đọc từ bản vẽ còn chỗ chưa chắc hoặc lệch bảng thống kê */
  needsReview: boolean;
}

export type AssistantDoorSkipReason = 'wood' | 'no_template' | 'unsupported_shape' | 'unreadable' | 'size_missing';

/** Cửa có trên bản vẽ nhưng không được tạo */
export interface AssistantSkippedDoor {
  code: string;
  reason: AssistantDoorSkipReason;
}

/** Một loạt cửa APEX đã ghi thẳng vào dự án (sự kiện `doors`) */
export interface AssistantDoorBatch {
  batchId: string;
  projectId: number;
  projectCode: string;
  projectName: string;
  created: AssistantCreatedDoor[];
  skipped: AssistantSkippedDoor[];
}

/** Bản trên màn hình: `undo` có sau khi người dùng bấm hoàn tác ở thẻ này */
export type AssistantDoorBatchEntry = AssistantDoorBatch & { undo?: ApexBatchUndoResult };

export type DoorEditSkipReason =
  | 'not_found'
  | 'locked'
  | 'conflict'
  | 'invalid_design'
  | 'unsupported'
  | 'needs_confirm'
  | 'no_change';

export interface AssistantEditedDoor {
  id: number;
  code: string;
  width: number;
  height: number;
  bomOk: boolean;
  /** Mô tả ngắn từng thay đổi, máy chủ viết sẵn tiếng Việt */
  changes: string[];
}

export interface AssistantEditSkippedDoor {
  code: string;
  reason: DoorEditSkipReason;
  message: string | null;
}

/** Một lần APEX sửa thẳng cửa đã lưu (sự kiện `doors_edited`) */
export interface AssistantDoorEdit {
  editId: string;
  projectId: number;
  projectCode: string;
  projectName: string;
  canUndo: boolean;
  edited: AssistantEditedDoor[];
  skipped: AssistantEditSkippedDoor[];
}

/** Bản trên màn hình: `undo` có sau khi người dùng bấm hoàn tác ở thẻ này */
export type AssistantDoorEditEntry = AssistantDoorEdit & { undo?: ApexEditUndoResult };

// POST /assistant/drawing-reads: đọc một ảnh của bản vẽ (cả trang hoặc ảnh cắt một cửa)
export type AssistantDrawingKind = 'overview' | 'detail';
export type AssistantDrawingPageType = 'schedule' | 'detail' | 'plan' | 'other' | 'unknown';

// POST /assistant/drawing-texts: lớp chữ của trang PDF để máy chủ phân loại trang (không trả chữ, không lưu chữ thô)
export interface AssistantDrawingTextItem {
  text: string;
  /** Vị trí theo 1/10000 cạnh trang (gốc trên-trái) */
  x: number;
  y: number;
  /** Góc xoay của chữ, độ */
  a: number;
}

export interface AssistantDrawingTextPage {
  pageNumber: number;
  items: AssistantDrawingTextItem[];
}

export interface AssistantDrawingTextPayload {
  projectId: number;
  fileHash: string;
  pages: AssistantDrawingTextPage[];
}

export interface AssistantDrawingTextSignals {
  scheduleTitle: boolean;
  detailTitle: boolean;
  planTitle: boolean;
  doorNote: boolean;
  nonDoorTitle: boolean;
  codeDims: number;
  lineCount: number;
}

export interface AssistantDrawingTextView {
  pageNumber: number;
  pageType: AssistantDrawingPageType;
  signals: AssistantDrawingTextSignals;
  dimensionHintCount: number;
  legendSizeCount: number;
}

export interface AssistantDrawingReadPayload {
  projectId: number;
  /** SHA-256 của tệp PDF: máy chủ trả bản đã đọc, không tốn lại */
  fileHash: string;
  fileName: string;
  pageNumber: number;
  kind: AssistantDrawingKind;
  /** Mã cửa của ảnh cắt, chỉ với `detail` */
  code?: string;
}

/** `box` theo phần nghìn (0..1000) của ảnh đã gửi: [x0, y0, x1, y1] */
export interface AssistantDrawingBox {
  code: string;
  box: [number, number, number, number];
}

/** Một dòng đã đọc: bảng thống kê có thêm số lượng/vật liệu/ghi chú kính; hình mặt đứng chỉ có mã và kích thước */
export interface AssistantDrawingRow {
  code: string;
  width: number | null;
  height: number | null;
  quantity?: number | null;
  material?: string;
  glassNote?: string | null;
}

export interface AssistantDrawingRead {
  id: string;
  pageNumber: number;
  kind: AssistantDrawingKind;
  cached: boolean;
  pageType: AssistantDrawingPageType | null;
  rows: AssistantDrawingRow[];
  boxes: AssistantDrawingBox[];
  warnings: string[];
}

// Sự kiện SSE của POST /assistant/messages và POST /assistant/chat-turns
export type AssistantStreamEvent =
  /** `masked`: câu hỏi có dữ liệu nhạy cảm đã bị che (lượt trong Tin nhắn hiện thông báo riêng; cửa sổ trợ lý bỏ qua) */
  | { event: 'meta'; data: { conversationId: string; userMessageId: number; messageId: number; masked: boolean } }
  | { event: 'delta'; data: { text: string } }
  | { event: 'tool'; data: { callId: string; name: string; status: AssistantToolStatus } }
  | { event: 'draft'; data: { draft: AssistantDraft } }
  | { event: 'table'; data: { table: AssistantTable } }
  | { event: 'card'; data: { card: AssistantCard } }
  | { event: 'tour'; data: { tour: AssistantTour } }
  | { event: 'choices'; data: { options: string[] } }
  | { event: 'doors'; data: AssistantDoorBatch }
  | { event: 'doors_edited'; data: AssistantDoorEdit }
  | { event: 'project'; data: AssistantProjectRef }
  | { event: 'studio_design'; data: AssistantStudioDesign }
  | { event: 'done'; data: { messageId: number; finishReason: AssistantFinishReason } }
  | { event: 'error'; data: { code: string; message: string; retryable: boolean; retryAfterSeconds: number | null } };

// Một bong bóng trên màn hình (tin từ server hoặc tin đang gửi trong phiên này)
export interface AssistantChatEntry {
  key: string;
  role: AssistantMessageRole;
  content: string;
  status: AssistantMessageStatus;
  drafts: AssistantDraft[];
  tables: AssistantTable[];
  /** Thẻ đính kèm chờ người gọi xem trước: chỉ có trong luồng đang chạy, không lưu */
  cards?: AssistantCard[];
  tours: AssistantTour[];
  choices: string[];
  /** Chỉ có trong luồng đang chạy: lịch sử trò chuyện không trả lại thẻ loạt cửa */
  doorBatches: AssistantDoorBatchEntry[];
  /** Các lần sửa cửa đã lưu */
  doorEdits: AssistantDoorEditEntry[];
  /** Thiết kế cho cửa đang mở trong Studio: chỉ có trong luồng đang chạy */
  studioDesigns?: AssistantStudioDesignEntry[];
  /** Tệp đính kèm của tin người dùng */
  attachments?: AssistantAttachment[];
  /** Mã tin trả lời trên máy chủ, dùng để chấm đúng/sai */
  messageId?: number;
  feedback?: AssistantFeedback | null;
  /** Tin mở lại từ lịch sử từng có bảng số liệu */
  hasTable?: boolean;
  /** Chỉ có ở tin trả lời được gửi trong phiên này: dùng để thử lại đúng tin đó */
  retry?: {
    content: string;
    clientMessageId: string;
    attachments: AssistantAttachment[];
    projectId?: number;
    pendingDrawing?: AssistantPendingDrawing;
    continueDraftId?: string;
  };
  finishReason?: AssistantFinishReason;
  errorMessage?: string;
  runningTool?: string | null;
}

export interface AssistantAttendanceItem {
  /** `YYYY-MM-DD` */
  workDate: string;
  shiftName: string | null;
  /** `HH:MM:SS` */
  checkIn: string | null;
  checkOut: string | null;
  status: string;
  lateMinutes: number;
  earlyLeaveMinutes: number;
  totalHours: number;
}

/** Bản ghi trong thẻ (mã tiếng Anh, ngày `YYYY-MM-DD`); đính kèm tay cũng dựng thẻ từ đúng các trường này */
export interface AssistantLeaveRecord {
  id: number | string;
  /** null: đơn của người khác, không tiết lộ loại nghỉ */
  leaveType: string | null;
  startDate: string;
  endDate: string;
  totalDays: number | null;
  status: string;
  employeeName?: string;
}

export interface AssistantComplaintRecord {
  id: number | string;
  requestType: string;
  workDate: string;
  status: string;
  employeeName?: string;
}

export interface AssistantDocumentRecord {
  id: number | string;
  title: string;
  code: string | null;
}

export interface AssistantCustomerRecord {
  id: number | string;
  name: string;
  phone: string | null;
  address: string | null;
  type: string;
}

/** Thẻ đính kèm do máy chủ dựng từ dữ liệu công cụ (model không soạn): người gọi xem trước rồi mới gửi */
export type AssistantCard =
  | { id: string; kind: 'project'; project: { id: number; code: string; name: string; status: string } }
  | {
      id: string;
      kind: 'attendance_list';
      employeeName: string;
      fromDate: string;
      toDate: string;
      /** Tổng số bản ghi; lớn hơn `items.length` khi máy chủ đã cắt bớt */
      total: number;
      items: AssistantAttendanceItem[];
    }
  | { id: string; kind: 'leave'; leave: AssistantLeaveRecord }
  | { id: string; kind: 'complaint'; complaint: AssistantComplaintRecord }
  | { id: string; kind: 'document'; document: AssistantDocumentRecord }
  | { id: string; kind: 'customer'; customer: AssistantCustomerRecord };
