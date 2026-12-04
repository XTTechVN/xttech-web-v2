// Ảnh PNG xem trước cửa CAD: FE vẽ, BE lưu để Excel báo giá có hình

export type PositionPreviewReason = 'missing' | 'stale';

export interface PositionPreviewTask {
  positionId: number;
  positionCode: string;
  /** sha256 hex 64 ký tự của cấu hình vẽ; gửi lại khi upload để BE chống ảnh cũ */
  expectedHash: string;
  reason: PositionPreviewReason;
  /** BE trả null khi cửa không vẽ được (không có rootCell) */
  renderConfig: Record<string, unknown> | null;
}

export interface PositionPreviewPendingParams {
  limit?: number;
  /** Con trỏ: chỉ lấy cửa có id lớn hơn giá trị này */
  afterPositionId?: number;
  positionIds?: number[];
}

export interface PositionPreviewPendingResponse {
  items: PositionPreviewTask[];
  meta: { total: number; next: boolean };
}

export interface PositionPreviewUploadResult {
  positionId: number;
  previewImagePath: string;
  previewImageHash: string;
  replaced: boolean;
}
