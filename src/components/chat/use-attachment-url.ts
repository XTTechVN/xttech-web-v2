import { useEffect, useState } from 'react';
import { decryptFile } from '@/utils/chat-crypto';
import { downloadOrShareBlob } from '@/utils/file';
import type { ChatFileMeta } from '@/types';

export interface AttachmentRef {
  attachmentId: number;
  file: ChatFileMeta;
  /** Tải bản mã của tệp (thành viên hoặc khách dùng đường khác nhau) */
  load: (attachmentId: number) => Promise<ArrayBuffer>;
}

/** Tải bản mã, giải mã ở máy và trả về Blob đúng loại */
export const openAttachment = async ({ attachmentId, file, load }: AttachmentRef): Promise<Blob> => {
  const plain = await decryptFile(await load(attachmentId), file.key, file.iv);
  return new Blob([plain], { type: file.mime || 'application/octet-stream' });
};

/** Tải bản mã, giải mã ở máy rồi lưu về thiết bị (điện thoại thì mở khay chia sẻ); ném lỗi nếu tải hoặc giải mã hỏng */
export const downloadAttachment = async (ref: AttachmentRef): Promise<void> =>
  downloadOrShareBlob(await openAttachment(ref), ref.file.name, ref.file.mime || 'application/octet-stream');

/** Đường dẫn tạm (object URL) tới tệp đã giải mã; chỉ tải khi `enabled`, thu hồi khi đổi tệp hoặc đóng khung */
export function useAttachmentUrl(ref: AttachmentRef, enabled: boolean): { url: string | null; failed: boolean } {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    openAttachment(ref)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tệp đã gửi không đổi; chỉ tải lại khi đổi tệp
  }, [ref.attachmentId, enabled]);

  return { url, failed };
}
