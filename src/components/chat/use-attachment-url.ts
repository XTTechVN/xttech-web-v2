import { useLayoutEffect, useState } from 'react';
import { attachmentCacheGeneration, cacheAttachment, getCachedAttachment } from '@/utils/chat-blob-cache';
import { decryptFile } from '@/utils/chat-crypto';
import { saveBlobToDevice } from '@/utils/save-file';
import type { ChatFileMeta } from '@/types';

export interface AttachmentRef {
  attachmentId: number;
  file: ChatFileMeta;
  /** Tải bản mã của tệp (thành viên hoặc khách dùng đường khác nhau) */
  load: (attachmentId: number) => Promise<ArrayBuffer>;
}

/** Tải bản mã, giải mã ở máy và trả về Blob đúng loại; tệp vừa gửi hoặc đã mở thì lấy từ bộ nhớ */
export const openAttachment = async ({ attachmentId, file, load }: AttachmentRef): Promise<Blob> => {
  const cached = getCachedAttachment(attachmentId);
  if (cached) return cached;
  const startedAt = attachmentCacheGeneration();
  const plain = await decryptFile(await load(attachmentId), file.key, file.iv);
  const blob = new Blob([plain], { type: file.mime || 'application/octet-stream' });
  cacheAttachment(attachmentId, blob, startedAt);
  return blob;
};

/** Tải bản mã, giải mã ở máy rồi lưu về thiết bị (điện thoại thì mở khay chia sẻ); ném lỗi nếu tải hoặc giải mã hỏng */
export const downloadAttachment = async (ref: AttachmentRef): Promise<void> =>
  saveBlobToDevice(await openAttachment(ref), ref.file.name, ref.file.mime || 'application/octet-stream');

/** Đường dẫn tạm (object URL) tới tệp đã giải mã; chỉ tải khi `enabled`, thu hồi khi đổi tệp hoặc đóng khung */
export function useAttachmentUrl(ref: AttachmentRef, enabled: boolean): { url: string | null; failed: boolean } {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  // Layout effect: tệp có sẵn trong bộ nhớ thì hiện ngay khung hình đầu, không chớp ô xám
  useLayoutEffect(() => {
    if (!enabled) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    const show = (blob: Blob) => {
      if (cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    };
    const cached = getCachedAttachment(ref.attachmentId);
    if (cached) show(cached);
    else openAttachment(ref).then(show, () => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tệp đã gửi không đổi; chỉ tải lại khi đổi tệp
  }, [ref.attachmentId, enabled]);

  return { url, failed };
}
