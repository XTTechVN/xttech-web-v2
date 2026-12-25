// APEX: bản đồ mã tiếng Anh của backend sang nhãn tiếng Việt.
// Phần riêng của từng module nằm ở tệp cùng tên module; thêm module thì thêm tệp rồi ghép ở đây (thiếu mã, TypeScript báo lỗi).
import type {
  AssistantCapabilityKey,
  AssistantCapabilityLabels,
  AssistantDraftKind,
  AssistantDraftKindLabels,
  AssistantDraftLabels,
  AssistantDraftStatus,
  AssistantDraftWarningCode,
  AssistantEnumDomain,
  AssistantFeedbackReason,
  AssistantFinishReason,
  AssistantMessageStatus,
  AssistantTableKind,
  ChatApexStatus,
} from '@/types';
import type { TagTone } from '@/components-remake';
import { attendanceCapabilities, attendanceDrafts, attendanceEnums, attendanceFields } from './attendance';
import { catalogCapabilities, catalogEnums, catalogFields, catalogTables } from './catalog';
import { contractCapabilities, contractDrafts, contractEnums, contractFields, contractTables } from './contracts';
import { customerCapabilities, customerDrafts, customerEnums, customerFields, customerTables } from './customers';
import { doorDesignCapabilities } from './door-design';
import { documentCapabilities, documentDrafts, documentEnums, documentFields, documentTables } from './documents';
import { financeCapabilities, financeDrafts, financeEnums, financeFields, financeFieldsByKind, financeFieldsByTable, financeTables, financeWarnings } from './finance';
import { leaveCapabilities, leaveDrafts, leaveEnums, leaveFields } from './leave';
import { overviewCapabilities } from './overview';
import { peopleCapabilities, peopleFields, peopleTables } from './people';
import { productionCapabilities, productionDrafts, productionEnums, productionFields } from './production';
import { projectCapabilities, projectDrafts, projectEnums, projectFields, projectTables } from './projects';
import { quotationCapabilities, quotationDrafts, quotationEnums, quotationFields, quotationTables } from './quotations';
import { subscriptionCapabilities, subscriptionEnums, subscriptionFields, subscriptionTables } from './subscription';
import { suggestionCapabilities, suggestionDrafts, suggestionEnums, suggestionFields } from './suggestions';
import { taskCapabilities, taskDrafts, taskEnums, taskFields } from './tasks';
import { warehouseCapabilities, warehouseDrafts, warehouseEnums, warehouseFields, warehouseTables } from './warehouse';
import { warrantyCapabilities, warrantyDrafts, warrantyEnums, warrantyFields } from './warranty';

export { ASSISTANT_FIELD_LABEL_BY_REQUEST_TYPE } from './attendance';
export * from './door-design';
export { CHANGE_ARROW_LABEL, CHANGE_EMPTY_LABEL, CHANGE_REMOVED_LABEL, DANGER_WARNING_CODES, LINE_CHANGE_LABEL, NEEDS_CHECK_LABEL, VOUCHER_LINE_FIELD_LABEL, VOUCHER_LINE_TITLE, VOUCHER_REASON_KINDS } from './finance';

export { ASSISTANT_THINKING_DEFAULT_NOTE, ASSISTANT_THINKING_LEVEL_MAP, ASSISTANT_THINKING_STORAGE_KEY } from './thinking';

export const ASSISTANT_NAME = 'APEX';

export const ASSISTANT_CAPABILITY_MAP: Record<AssistantCapabilityKey, NonNullable<AssistantCapabilityLabels[AssistantCapabilityKey]>> = {
  ...peopleCapabilities,
  ...attendanceCapabilities,
  ...leaveCapabilities,
  ...taskCapabilities,
  ...suggestionCapabilities,
  ...overviewCapabilities,
  ...customerCapabilities,
  ...projectCapabilities,
  ...quotationCapabilities,
  ...contractCapabilities,
  ...productionCapabilities,
  ...warrantyCapabilities,
  ...warehouseCapabilities,
  ...catalogCapabilities,
  ...financeCapabilities,
  ...documentCapabilities,
  ...subscriptionCapabilities,
  ...doorDesignCapabilities,
};

/** Gợi ý hỏi cách dùng, luôn hiện bất kể quyền */
export const ASSISTANT_GUIDE_SUGGESTION = 'Trợ lý giúp được gì cho tôi?';

export const ASSISTANT_DRAFT_KIND_MAP: Record<AssistantDraftKind, NonNullable<AssistantDraftKindLabels[AssistantDraftKind]>> = {
  ...attendanceDrafts,
  ...leaveDrafts,
  ...taskDrafts,
  ...suggestionDrafts,
  ...customerDrafts,
  ...projectDrafts,
  ...quotationDrafts,
  ...contractDrafts,
  ...productionDrafts,
  ...warrantyDrafts,
  ...warehouseDrafts,
  ...financeDrafts,
  ...documentDrafts,
};

export const ASSISTANT_TABLE_MAP: Record<AssistantTableKind, string> = {
  ...quotationTables,
  ...contractTables,
  ...warehouseTables,
  ...catalogTables,
  ...financeTables,
  ...documentTables,
  ...subscriptionTables,
  ...peopleTables,
  ...customerTables,
  ...projectTables,
};

export const ASSISTANT_TABLE_FALLBACK = 'Bảng số liệu';
export const ASSISTANT_TABLE_GONE = 'Bảng và thẻ đính kèm không được lưu, hãy hỏi lại.';

/** Loại phiếu mà bản giao diện này chưa biết (backend mới hơn): vẫn hiện được thẻ để xem và xác nhận */
export const ASSISTANT_DRAFT_FALLBACK: AssistantDraftLabels = {
  title: 'Phiếu chờ xác nhận',
  confirmLabel: 'Xác nhận',
  done: 'Đã thực hiện.',
  linkLabel: 'Mở trang liên quan',
  listPath: '',
};

export const ASSISTANT_REJECT_LABEL = 'Xác nhận từ chối';

export const ASSISTANT_DRAFT_STATUS_MAP: Record<AssistantDraftStatus, { label: string; tone: TagTone; note: string | null }> = {
  pending: { label: 'Chờ bạn xác nhận', tone: 'amber', note: null },
  // Nhãn chung cho cả thẻ gửi, duyệt, trả lại, hoàn thành: câu cụ thể từng loại nằm ở `done`
  executing: { label: 'Đang thực hiện', tone: 'blue', note: 'Thao tác đang được thực hiện, vui lòng chờ.' },
  confirmed: { label: 'Đã thực hiện', tone: 'green', note: null },
  cancelled: { label: 'Đã hủy', tone: 'slate', note: 'Bản nháp đã bị hủy.' },
  expired: { label: 'Hết hạn', tone: 'slate', note: 'Bản nháp đã hết hạn, hãy nhờ trợ lý soạn lại.' },
  superseded: { label: 'Đã thay thế', tone: 'slate', note: 'Đã có bản nháp mới hơn thay thế.' },
  failed: { label: 'Không thành công', tone: 'red', note: 'Thao tác không thành công, hãy nhờ trợ lý soạn lại.' },
  unknown: { label: 'Chưa rõ kết quả', tone: 'orange', note: 'Chưa rõ thao tác đã thực hiện hay chưa, hãy kiểm tra ở danh sách trước khi làm lại.' },
};

export const ASSISTANT_WARNING_MAP: Record<AssistantDraftWarningCode, string> = {
  overlap_pending: 'Trùng ngày với một đơn nghỉ đã có, hệ thống có thể từ chối khi gửi.',
  for_other_employee: 'Phiếu này của người khác, không phải của bạn.',
  past_date: 'Ngày trong phiếu đã qua, hãy kiểm tra lại.',
  possible_duplicate: 'Có thể trùng với một phiếu đã có, hãy kiểm tra trước khi gửi.',
  updates_attendance: 'Duyệt đơn này sẽ ghi giờ vào bảng chấm công.',
  late_completion: 'Việc đã quá hạn, hoàn thành lúc này sẽ tính là trễ hạn.',
  anonymous_post: 'Đề xuất gửi ẩn danh: người xem và người duyệt không thấy tên bạn.',
  same_phone: 'Đã có khách dùng số điện thoại này, hãy kiểm tra trước khi tạo.',
  same_name: 'Đã có khách trùng tên, hãy kiểm tra trước khi tạo.',
  sets_inactive: 'Đánh giá "Không có nhu cầu" sẽ chuyển khách sang Ngưng hoạt động.',
  no_evidence_photo: 'Báo qua trợ lý không kèm ảnh và không bổ sung ảnh sau được. Cần ảnh thì cập nhật trên màn dự án.',
  closes_production_order: 'Đây là cửa cuối của lệnh sản xuất: xác nhận sẽ đóng lệnh, và nhôm dư đạt chuẩn của lệnh đã xuất kho tự nhập lại kho.',
  out_of_warranty: 'Ngày hẹn đã quá hạn bảo hành: lượt này được ghi là sửa chữa có tính phí.',
  warranty_not_started: 'Dự án chưa kích hoạt bảo hành: lượt này được ghi là trong phạm vi bảo hành.',
  cannot_undo: 'Xác nhận xong thì không có nút hoàn tác.',
  glass_design_changed: 'Có cửa đã đổi thiết kế sau khi đặt kính: hãy đối chiếu kích thước trước khi nhận.',
  open_file_first: 'Trợ lý không đọc nội dung tệp: hãy mở tài liệu xem trước khi duyệt.',
  not_designated_approver: 'Bạn không phải người được chỉ định duyệt tài liệu này.',
  no_attachment: 'Tài liệu này không có tệp đính kèm.',
  private_draft_document: 'Tài liệu được lưu riêng cho bạn, chưa gửi duyệt và chưa chia sẻ cho ai.',
  replaces_current_file: 'Tệp này trở thành phiên bản hiện hành; các bản cũ vẫn xem được trong lịch sử phiên bản.',
  image_shrunk: 'Ảnh gửi trong chat đã được thu nhỏ nên tài liệu lưu bản thu nhỏ, không phải ảnh gốc.',
  reserves_stock: 'Lập phiếu xuất sẽ giữ chỗ vật tư ngay (chưa trừ tồn). Chưa duyệt phiếu thì vật tư vẫn bị giữ.',
  changes_stock: 'Duyệt xong, tồn kho đổi thật và phiếu không huỷ được; sai thì phải lập phiếu điều chỉnh trên màn Kho.',
  low_stock_after: 'Sau khi xuất, có vật tư chạm mức tồn tối thiểu.',
  same_project_name: 'Khách này đã có dự án trùng tên, hãy kiểm tra trước khi tạo.',
  default_pricing: 'Giá tính theo cấu hình mặc định của màn Báo giá (nhân công, chi phí quản lý, lãi, VAT). Muốn chỉnh giá hãy mở màn Báo giá sau khi lập.',
  sets_customer_active: 'Tạo dự án sẽ chuyển khách này sang trạng thái Đang hợp tác.',
  locks_project_info: 'Mỗi lần lập hoặc cập nhật báo giá được tính 1 lần lưu. Sau khi lập báo giá sẽ không sửa được tên dự án, khách hàng và địa chỉ của dự án.',
  ...financeWarnings,
};

export const ASSISTANT_WARNING_FALLBACK = 'Phiếu có cảnh báo, hãy kiểm tra kỹ trước khi xác nhận.';

export const ASSISTANT_FIELD_LABEL: Record<string, string> = {
  employee: 'Nhân viên',
  decision: 'Quyết định',
  startDate: 'Từ ngày',
  endDate: 'Đến ngày',
  reason: 'Lý do',
  reviewNote: 'Ghi chú duyệt',
  ...attendanceFields,
  ...leaveFields,
  ...taskFields,
  ...suggestionFields,
  ...customerFields,
  ...quotationFields,
  ...contractFields,
  ...productionFields,
  ...warrantyFields,
  ...warehouseFields,
  ...catalogFields,
  ...financeFields,
  ...documentFields,
  ...subscriptionFields,
  ...peopleFields,
  ...projectFields,
};

/** Nhãn riêng theo loại thẻ, thắng nhãn chung `ASSISTANT_FIELD_LABEL` */
export const ASSISTANT_FIELD_LABEL_BY_KIND: Partial<Record<AssistantDraftKind, Record<string, string>>> = {
  ...financeFieldsByKind,
  // `customer`: khách có sẵn; `newCustomer`: khách sẽ được tạo cùng dự án
  'project.create': {
    customer: 'Khách đã có',
    newCustomer: 'Khách mới (sẽ tạo)',
    customerAddress: 'Địa chỉ khách',
    doorCount: 'Số cửa tạo tiếp',
  },
};

/** Nhãn riêng theo loại bảng số liệu, thắng nhãn chung `ASSISTANT_FIELD_LABEL` */
export const ASSISTANT_FIELD_LABEL_BY_TABLE: Partial<Record<AssistantTableKind, Record<string, string>>> = {
  ...financeFieldsByTable,
};

export const ASSISTANT_ENUM_MAPS: Record<AssistantEnumDomain, Record<string, string>> = {
  ...attendanceEnums,
  ...leaveEnums,
  ...taskEnums,
  ...suggestionEnums,
  ...customerEnums,
  ...projectEnums,
  ...quotationEnums,
  ...contractEnums,
  ...productionEnums,
  ...warrantyEnums,
  ...warehouseEnums,
  ...catalogEnums,
  ...financeEnums,
  ...documentEnums,
  ...subscriptionEnums,
  reviewDecision: { approved: 'Duyệt', rejected: 'Từ chối' },
};

export const ASSISTANT_MESSAGE_STATUS_NOTE: Partial<Record<AssistantMessageStatus, string>> = {
  error: 'Trợ lý chưa trả lời được tin này.',
  cancelled: 'Đã dừng trả lời.',
  blocked: 'Nội dung này bị chặn.',
  streaming: 'Câu trả lời chưa hoàn tất, mở lại cuộc trò chuyện sau ít phút.',
};

export const ASSISTANT_FINISH_NOTE: Partial<Record<AssistantFinishReason, string>> = {
  max_tokens: 'Câu trả lời bị cắt do quá dài.',
  safety: 'Trợ lý không trả lời được đầy đủ nội dung này.',
  tool_limit: 'Đã đạt giới hạn tra cứu trong một lượt, bạn hãy hỏi tách nhỏ.',
};

/** Dùng khi server không gửi kèm thông điệp */
export const ASSISTANT_ERROR_MAP: Record<string, string> = {
  PERMISSION_DENIED: 'Bạn không có quyền dùng trợ lý.',
  ASSISTANT_DISABLED: 'Trợ lý chưa được bật cho doanh nghiệp.',
  ASSISTANT_BUSY: 'Trợ lý đang trả lời câu trước của bạn.',
  ASSISTANT_RATE_LIMITED: 'Bạn gửi quá nhanh, thử lại sau ít giây.',
  ASSISTANT_QUOTA_EXCEEDED: 'Đã hết hạn mức sử dụng trợ lý.',
  ASSISTANT_UNAVAILABLE: 'Trợ lý đang gặp sự cố, bạn thử lại sau ít phút.',
  ATTACHMENT_TOO_LARGE: 'Tệp quá lớn: ảnh tối đa 8 MB, tài liệu tối đa 10 MB.',
  ATTACHMENT_TYPE_NOT_ALLOWED: 'Chỉ nhận ảnh (jpg, png, webp, heic) và tài liệu (pdf, docx, xlsx, csv, txt, xml).',
  ATTACHMENT_UNREADABLE: 'Không đọc được tệp này.',
  ATTACHMENT_LIMIT: 'Bạn đang có quá nhiều tệp chưa gửi, hãy gửi hoặc xóa bớt.',
  ATTACHMENT_NOT_FOUND: 'Tệp đính kèm không còn dùng được, hãy tải lại.',
  ATTACHMENT_EXPIRED: 'Tệp đính kèm đã hết hạn, hãy tải lại.',
  MODEL_NO_VISION: 'Mô hình AI đang dùng chưa đọc được ảnh. Hãy gửi tài liệu chữ hoặc mô tả ảnh bằng lời.',
  ASSISTANT_SELF_REVIEW_BLOCKED: 'Trợ lý không duyệt đơn của chính bạn. Nếu được phép, hãy thao tác ở màn hình danh sách.',
  NO_PERMISSION: 'Bạn không còn quyền thực hiện thao tác này.',
  DRAWING_READ_FAILED: 'APEX không đọc được trang bản vẽ này.',
  INVALID_FILE: 'Ảnh trang bản vẽ không hợp lệ.',
  FILE_TOO_LARGE: 'Ảnh trang bản vẽ quá lớn.',
  APEX_BATCH_NOT_FOUND: 'Loạt cửa này không còn cửa nào chờ kiểm (đã hoàn tác hoặc đã kiểm).',
  NOT_OWNER: 'Bạn chỉ thao tác được trên dữ liệu của mình.',
  NOT_IN_DEPT: 'Bạn chỉ thao tác được trong phòng ban của mình.',
  WRONG_STATE: 'Trạng thái hiện tại không cho phép thao tác này.',
  LOCKED: 'Dữ liệu đã bị khóa.',
  SELF_APPROVE: 'Bạn không được tự duyệt đơn của mình.',
  QUOTA_EXCEEDED: 'Đã vượt hạn mức của gói dịch vụ.',
  QUOTATION_ASSISTANT_BY_BRAND_UNSUPPORTED: 'Báo giá đang tính theo từng hãng nhôm, trợ lý chưa sửa được. Hãy chỉnh ở tab Cấu thành giá.',
  QUOTATION_OUTDATED: 'Báo giá đã cũ so với cửa hiện tại, hãy đồng bộ rồi trình lại.',
  QUOTATION_INVALID_STATUS: 'Trạng thái báo giá không cho phép thao tác này.',
  DRAFT_EXPIRED: 'Bản nháp đã hết hạn, hãy nhờ trợ lý soạn lại.',
  DRAFT_CANCELLED: 'Bản nháp đã bị hủy.',
  DRAFT_SUPERSEDED: 'Đã có bản nháp mới hơn thay thế.',
  DRAFT_IN_PROGRESS: 'Phiếu đang được gửi, vui lòng chờ.',
  DRAFT_STALE: 'Dữ liệu đã thay đổi, hãy nhờ trợ lý soạn lại.',
  DRAFT_FAILED: 'Bản nháp này đã gửi không thành công, hãy nhờ trợ lý soạn lại.',
  DRAFT_CONFIRMED: 'Phiếu đã được gửi, không hủy được ở đây.',
  DRAFT_OUTCOME_UNKNOWN: 'Chưa rõ thao tác đã thực hiện hay chưa, hãy kiểm tra ở danh sách.',
  // Gọi @APEX trong Tin nhắn
  APEX_CALL_INVALID: 'Tin này không gọi được APEX (tin kèm tệp, đã thu hồi, của người khác hoặc ở phòng khách).',
  APEX_CALL_EXPIRED: 'Tin gọi APEX đã quá 2 phút, hãy gõ @APEX lại.',
  APEX_CONTEXT_INVALID: 'Tin nhắn gửi kèm cho APEX không hợp lệ, hãy tải lại cuộc trò chuyện rồi gọi lại.',
  APEX_CALL_USED: 'Tin này đã gọi APEX rồi.',
  APEX_CLIENT_ID_REUSED: 'Lượt gọi APEX bị trùng, hãy gõ @APEX lại.',
  CHAT_REKEY_REQUIRED: 'Khóa của cuộc trò chuyện đã đổi, hãy tải lại trang rồi gọi lại APEX.',
  APEX_REPLY_INVALID: 'Không đăng được câu trả lời của APEX vào cuộc trò chuyện.',
  APEX_REPLY_NOT_READY: 'APEX chưa trả lời xong, hãy chờ thêm.',
  APEX_REPLY_POSTED: 'Câu trả lời của APEX đã được đăng.',
  APEX_CALL_CLOSED: 'Lượt gọi APEX đã kết thúc, hãy gọi lại.',
  APEX_FILE_INVALID: 'Tệp gửi kèm cho APEX không hợp lệ, hãy tải lại cuộc trò chuyện rồi gọi lại.',
  APEX_FILES_TOO_LARGE: 'Tổng dung lượng tệp gửi cho APEX tối đa 10 MB.',
};

export const ASSISTANT_FALLBACK_ERROR = 'Không gửi được tin. Kiểm tra mạng rồi thử lại.';

export const ASSISTANT_FEEDBACK_REASON_MAP: Record<AssistantFeedbackReason, string> = {
  wrong_data: 'Số liệu sai',
  misunderstood: 'Hiểu sai ý',
  cannot_do: 'Không làm được',
  other: 'Khác',
};

/** `providerLabel` do backend trả (backend cũ không có: dùng chữ chung) */
export function assistantPrivacyPoints(providerLabel?: string): string[] {
  const provider = providerLabel ? `dịch vụ AI của ${providerLabel}` : 'dịch vụ AI';
  return [
    `Nội dung bạn nhắn và dữ liệu trợ lý tra cứu (trừ mục ghi bên dưới) được gửi tới ${provider} để xử lý.`,
    ...ASSISTANT_PRIVACY_POINTS_REST,
  ];
}

const ASSISTANT_PRIVACY_POINTS_REST: string[] = [
  'Không nhập mật khẩu, số căn cước công dân, số thẻ hay số tài khoản ngân hàng.',
  'Ảnh và tài liệu bạn đính kèm (tối đa 4 tệp mỗi tin) cũng được gửi tới dịch vụ AI để đọc. Đừng gửi giấy tờ tuỳ thân, sao kê ngân hàng hay hợp đồng nhạy cảm. Tệp được lưu cùng cuộc trò chuyện và xóa sau 30 ngày hoặc khi bạn xóa cuộc trò chuyện.',
  'Số điện thoại bạn nhập được thay bằng mã trước khi gửi đi.',
  'Số tiền báo giá, hợp đồng, công nợ, giá vật tư, số liệu tài chính và tên tài liệu do trợ lý tra cứu chỉ hiện cho bạn, không gửi tới AI. Nội dung bạn tự gõ thì vẫn được gửi.',
  'Trợ lý chỉ xem được dữ liệu theo đúng quyền của bạn. Mọi phiếu chỉ được gửi sau khi bạn bấm xác nhận.',
  `Riêng cửa trong dự án: khi bạn đang mở một dự án và nhờ tạo cửa, ${ASSISTANT_NAME} ghi cửa thẳng vào dự án đó mà không hỏi xác nhận. Cửa mang nhãn chưa kiểm và có nút hoàn tác. Lúc này, tệp đính kèm gần nhất của cuộc trò chuyện được gửi lại tới dịch vụ AI ở các câu tiếp theo.`,
  'Khi bạn đang mở một dự án và bật "Đọc như bản vẽ cửa", tệp PDF không được tải lên máy chủ: trình duyệt tách ảnh từng trang (tối đa 80 trang) và ảnh cắt từng cửa. Các ảnh này, kể cả khung tên (tên khách, địa chỉ công trình), được gửi tới dịch vụ AI để đọc. Tên tệp và kết quả đọc được lưu trên máy chủ để gửi lại cùng tệp thì không phải đọc lại.',
  'Trợ lý có thể trả lời sai, hãy kiểm tra lại thông tin quan trọng.',
  'Khi bạn gõ @APEX trong Tin nhắn, tối đa 30 tin chữ gần nhất của cuộc trò chuyện (gồm tin của người khác) được giải mã trên máy bạn và gửi tới dịch vụ AI cùng câu hỏi. Nếu tin gọi trả lời một tin có tệp, nội dung tệp đó (tối đa 10 MB, kể cả tệp người khác gửi) cũng được giải mã trên máy bạn và gửi đi. Tệp đó được lưu tạm tối đa 15 phút trên máy chủ để APEX dùng ở các câu hỏi liền sau của bạn, rồi tự xóa. Tin nhắn có tệp trong 30 tin gần nhất chỉ gửi kèm tên tệp, không gửi nội dung tệp. Câu trả lời hiện cho mọi thành viên dưới tên "APEX (do bạn gọi)". Ngoài tệp tạm này, máy chủ không lưu nội dung tin nhắn.',
  'Nội dung trò chuyện trong cửa sổ trợ lý tự xóa sau 30 ngày, bạn cũng có thể tự xóa bất cứ lúc nào.',
  'Đánh giá đúng/sai của bạn được lưu để cải thiện trợ lý; XTTECH không xem nội dung kèm theo.',
];

// Đổi hậu tố khi thay đổi điều khoản: người dùng cũ sẽ được hỏi đồng ý lại (v2: thêm gửi ảnh, tài liệu; v3: gọi @APEX trong Tin nhắn;
// v4: gửi kèm tệp của tin được trả lời khi gọi @APEX; v5: máy chủ lưu tạm tệp đó 15 phút để dùng ở câu hỏi liền sau; v6: APEX tạo được cửa thẳng vào dự án đang mở;
// v7: gửi ảnh trang bản vẽ PDF, kể cả khung tên, cho dịch vụ AI)
export const ASSISTANT_PRIVACY_STORAGE_KEY = 'xt-assistant-consent-v7';

// --- Gọi @APEX trong Tin nhắn ---

/** Số tin chữ gần nhất gửi kèm lượt gọi (khớp `ASSISTANT_CHAT_CONTEXT_MESSAGES` của máy chủ) */
export const APEX_CONTEXT_LIMIT = 30;
/** Bộ nhớ đệm chưa đủ tin thì tải thêm tối đa chừng này trang cũ hơn */
export const APEX_CONTEXT_EXTRA_PAGES = 2;
/** Giới hạn chữ mỗi tin ngữ cảnh và câu hỏi (khớp `MessageContent` của máy chủ) */
export const APEX_TEXT_MAX_CHARS = 2000;
/** Cả gói câu trả lời (JSON) tối đa chừng này byte UTF-8, để bản mã dưới trần 32000 ký tự base64 */
export const APEX_REPLY_MAX_BYTES = 22000;
/** Quá mốc này kể từ lúc tạo dòng gọi mà còn `running`/`ready` thì coi là không trả lời được (hạn 90 giây + 30 giây) */
export const APEX_CALL_STALE_MS = 120_000;
/** Tệp của tin được trả lời gửi kèm lượt gọi: tối đa chừng này byte bản rõ (khớp `ASSISTANT_CHAT_FILES_MAX_BYTES` của máy chủ) */
export const APEX_FILES_MAX_BYTES = 10 * 1024 * 1024;
/** Tải và giải mã tệp gửi kèm tối đa chừng này mili giây, để tin gọi chưa quá 2 phút khi máy chủ nhận lượt */
export const APEX_FILES_TIME_BUDGET_MS = 30_000;
/** Tin gọi quá chừng này kể từ lúc gửi thì máy chủ từ chối `APEX_CALL_EXPIRED` (khớp `ASSISTANT_CHAT_CALL_MAX_AGE_SECONDS`) */
export const APEX_CALL_MAX_AGE_MS = 120_000;

/** Nhãn trạng thái dưới tin gọi ("APEX đang trả lời…"); `answered` không có nhãn nên không hiện dòng nào */
export const APEX_CALL_STATUS_MAP: Record<ChatApexStatus, string | null> = {
  running: 'đang trả lời…',
  ready: 'đang trả lời…',
  answered: null,
  failed: 'không trả lời được',
  cancelled: 'đã dừng',
};

/** Câu hỏi có dữ liệu nhạy cảm đã bị che: chỉ hiện cho người gọi, không đăng vào nhóm */
export const APEX_MASKED_NOTICE = 'Mình đã ẩn dãy số hoặc mật khẩu nhạy cảm trong câu hỏi của bạn trước khi gửi cho trợ lý.';
export const APEX_SUGGEST_HINT = 'Trợ lý AI · đọc 30 tin gần nhất';
export const APEX_FORMER_MEMBER = 'một thành viên cũ';
export const APEX_POST_FAILED = 'Không đăng được câu trả lời vào cuộc trò chuyện.';

/** Máy chủ lưu chữ này khi người dùng chỉ gửi tệp, không gõ gì */
export const ASSISTANT_NO_TEXT = '(Gửi tệp đính kèm)';
export const ASSISTANT_ATTACHMENT_MAX_COUNT = 4;
export const ASSISTANT_ATTACHMENT_MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const ASSISTANT_ATTACHMENT_MAX_DOC_BYTES = 10 * 1024 * 1024;
export const ASSISTANT_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif'];
/** `xml`: hóa đơn điện tử của Tổng cục Thuế, để trợ lý soạn thẻ hóa đơn đầu vào */
export const ASSISTANT_DOC_EXTENSIONS = ['pdf', 'docx', 'xlsx', 'csv', 'txt', 'xml'];
export const ASSISTANT_ATTACHMENT_ACCEPT = [...ASSISTANT_IMAGE_EXTENSIONS, ...ASSISTANT_DOC_EXTENSIONS].map((e) => `.${e}`).join(',');
