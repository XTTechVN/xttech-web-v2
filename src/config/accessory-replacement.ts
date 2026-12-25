import type { ReplacementComboStatus, ReplacementIssueCode, ReplacementOnDuplicate, ReplacementStatus } from '@/types';
import type { TagTone } from '@/components-remake';

export const REPLACEMENT_STATUS_MAP: Record<ReplacementStatus, string> = {
  applied: 'Đã áp dụng',
  reverted: 'Đã hoàn tác',
  partially_reverted: 'Hoàn tác một phần',
};

export const REPLACEMENT_STATUS_TONE: Record<ReplacementStatus, TagTone> = {
  applied: 'green',
  reverted: 'slate',
  partially_reverted: 'amber',
};

export const REPLACEMENT_STATUS_OPTIONS = (Object.keys(REPLACEMENT_STATUS_MAP) as ReplacementStatus[]).map((value) => ({
  value,
  label: REPLACEMENT_STATUS_MAP[value],
}));

export const REPLACEMENT_COMBO_STATUS_MAP: Record<ReplacementComboStatus, string> = {
  ready: 'Sẵn sàng',
  conflict: 'Xung đột',
  skipped: 'Bỏ qua',
  applied: 'Đã đổi',
  reverted: 'Đã hoàn tác',
  skipped_conflict: 'Bỏ qua do xung đột',
};

export const REPLACEMENT_COMBO_STATUS_TONE: Record<ReplacementComboStatus, TagTone> = {
  ready: 'green',
  conflict: 'red',
  skipped: 'slate',
  applied: 'green',
  reverted: 'slate',
  skipped_conflict: 'amber',
};

export const REPLACEMENT_ON_DUPLICATE_MAP: Record<ReplacementOnDuplicate, string> = {
  merge: 'Gộp số lượng vào dòng phụ kiện mới',
  skip: 'Bỏ qua combo đã có phụ kiện mới',
};

export const REPLACEMENT_ON_DUPLICATE_OPTIONS = (Object.keys(REPLACEMENT_ON_DUPLICATE_MAP) as ReplacementOnDuplicate[]).map(
  (value) => ({ value, label: REPLACEMENT_ON_DUPLICATE_MAP[value] }),
);

/** Nhãn ngắn của cảnh báo / chặn; mã lạ thì dùng nguyên câu server trả */
export const REPLACEMENT_ISSUE_MAP: Record<ReplacementIssueCode, string> = {
  DEFAULT_FLAG_LOST: 'Mất cờ mặc định',
  OVERRIDE_ORPHAN_NOT_COUNTED: 'BOM cửa dự án giữ nguyên đến khi Tính lại BOM',
  UNIT_MISMATCH: 'Lệch đơn vị tính',
  DUPLICATE_IN_COMBO: 'Combo đã có phụ kiện mới',
  SYSTEM_COPY_CREATED: 'Tạo bản sao combo của nền tảng',
  PRICING_GROUP_CHANGED: 'Đổi nhóm tính tiền',
  ZERO_COST_PRICE: 'Phụ kiện mới có giá nhập 0',
  NO_COMBO_AFFECTED: 'Không có combo nào cần đổi',
  CATALOG_CODE_CONFLICT: 'Trùng mã combo',
};

/** Cảnh báo cần tick xác nhận riêng trước khi áp dụng */
export const REPLACEMENT_PRICING_NOTICE_CODES: ReplacementIssueCode[] = ['PRICING_GROUP_CHANGED', 'ZERO_COST_PRICE'];

/** Mã lỗi API (`details.code`) có thông báo ngắn riêng; mã khác dùng câu server trả */
export const REPLACEMENT_ERROR_MAP: Record<string, string> = {
  PREVIEW_STALE: 'Dữ liệu combo đã thay đổi sau lần xem trước. Đã xem trước lại, hãy kiểm tra rồi áp dụng lại.',
  ALREADY_REVERTED: 'Lần thay thế này đã được hoàn tác hết.',
  REVERT_NOTHING_TO_DO: 'Không có combo nào hoàn tác được: các combo đã bị sửa tiếp sau khi thay thế.',
};

export const REPLACEMENT_RESULT_NOTICE =
  'BOM cửa dự án đã tính vẫn giữ nguyên cho đến khi bấm Tính lại BOM. Giá combo tự tính theo giá nhập hiện tại của các món.';

/** `me.org.kind` của org nền tảng: ở đó không thay thế được (server trả 403 PLATFORM_REPLACE_NOT_ALLOWED) */
export const PLATFORM_ORG_KIND = 'system';
