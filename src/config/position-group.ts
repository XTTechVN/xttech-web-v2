// Nhóm cửa cùng thiết kế gộp 1 card (project_door_positions.door_group_id)

export const POSITION_QUANTITY_MIN = 1;
export const POSITION_QUANTITY_MAX = 100;
export const POSITION_CODE_MAX_LENGTH = 50;

/** Ký tự không được xuất hiện trong mã cửa (Backend dùng để nối mã khi hiển thị) */
export const POSITION_CODE_FORBIDDEN_CHARS = /[,;]/;

/** Thông báo lỗi từng ô mã cửa */
export const POSITION_CODE_ERROR_LABELS = {
  empty: 'Chưa nhập mã',
  forbiddenChars: 'Không dùng dấu , hoặc ;',
  tooLong: `Tối đa ${POSITION_CODE_MAX_LENGTH} ký tự`,
  duplicateInList: 'Trùng mã trong danh sách',
  duplicateInProject: 'Mã đã có trong dự án',
} as const;

export type PositionCodeErrorKey = keyof typeof POSITION_CODE_ERROR_LABELS;

export const POSITION_GROUP_LABELS = {
  mixedStatus: 'Nhiều trạng thái',
  mixedCostStatus: 'Nhiều mức giá vốn',
  mixedPrice: 'Giá khác nhau theo cửa',
  groupToggle: 'Gộp thành 1 card',
  groupToggleHint: 'Tắt để tạo các cửa độc lập như trước đây (mỗi cửa một card).',
  autoFillCodes: 'Tự điền các mã tiếp theo',
} as const;
