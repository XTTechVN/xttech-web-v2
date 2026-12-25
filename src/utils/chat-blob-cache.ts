/**
 * Tệp chat đã giải mã, giữ trong bộ nhớ để không tải và giải mã lại (ảnh vừa gửi, cuộn qua lại, đổi cuộc trò chuyện).
 * Quá trần thì bỏ tệp lâu chưa dùng nhất. Phải xóa khi khóa chat hoặc đăng xuất.
 */
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;
const MAX_ITEM_BYTES = 20 * 1024 * 1024;

const blobs = new Map<number, Blob>();
let total = 0;

const drop = (attachmentId: number) => {
  total -= blobs.get(attachmentId)?.size ?? 0;
  blobs.delete(attachmentId);
};

export const getCachedAttachment = (attachmentId: number): Blob | undefined => {
  const blob = blobs.get(attachmentId);
  if (!blob) return undefined;
  // Đưa về cuối: Map giữ thứ tự thêm, phần tử đầu là tệp lâu chưa dùng nhất
  blobs.delete(attachmentId);
  blobs.set(attachmentId, blob);
  return blob;
};

export const cacheAttachment = (attachmentId: number, blob: Blob): void => {
  drop(attachmentId);
  if (blob.size > MAX_ITEM_BYTES) return;
  blobs.set(attachmentId, blob);
  total += blob.size;
  for (const id of blobs.keys()) {
    if (total <= MAX_TOTAL_BYTES) break;
    drop(id);
  }
};

export const clearAttachmentCache = (): void => {
  blobs.clear();
  total = 0;
};
