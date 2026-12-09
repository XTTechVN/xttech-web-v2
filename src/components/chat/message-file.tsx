'use client';

import { useEffect, useState } from 'react';
import { Image as AntdImage } from 'antd';
import { Download, FileText, Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { decryptFile } from '@/utils/chat-crypto';
import { formatFileSize, isImageMime } from '@/utils/chat-file';
import { downloadOrShareBlob } from '@/utils/file';
import type { ChatFileMeta } from '@/types';

interface Props {
  attachmentId: number;
  file: ChatFileMeta;
  mine: boolean;
  /** Tải bản mã của tệp (thành viên hoặc khách dùng đường khác nhau) */
  load: (attachmentId: number) => Promise<ArrayBuffer>;
}

// Ảnh lớn hơn mức này không tự giải mã để xem trước; vẫn tải về được bằng thẻ tệp
const PREVIEW_MAX_BYTES = 8 * 1024 * 1024;

const openFile = async ({ attachmentId, file, load }: Pick<Props, 'attachmentId' | 'file' | 'load'>): Promise<Blob> => {
  const plain = await decryptFile(await load(attachmentId), file.key, file.iv);
  return new Blob([plain], { type: file.mime || 'application/octet-stream' });
};

/** Tệp trong tin nhắn: ảnh thì giải mã và hiện nhỏ (bấm để xem lớn), tệp khác là thẻ tên + dung lượng, bấm để tải */
export function MessageFile(props: Props) {
  const { file } = props;
  const previewable = isImageMime(file.mime) && file.size <= PREVIEW_MAX_BYTES;
  const [url, setUrl] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    if (!previewable) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    openFile(props)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => !cancelled && setPreviewFailed(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tệp đã gửi không đổi; chỉ tải lại khi đổi tệp
  }, [props.attachmentId, previewable]);

  if (previewable && !previewFailed) {
    return url ? (
      // Bấm mở khung xem ảnh của Antd (phóng to, xoay, lật); ảnh trong cùng `AntdImage.PreviewGroup` bấm chuyển qua lại được
      <AntdImage src={url} alt={file.name} rootClassName="!block" className="!max-h-64 !max-w-full !rounded-block !object-contain" />
    ) : (
      <div role="status" aria-label="Đang tải ảnh" className="h-40 w-56 max-w-full animate-pulse rounded-control bg-slate-200/70" />
    );
  }
  return <FileCard {...props} />;
}

function FileCard({ attachmentId, file, mine, load }: Props) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const download = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await downloadOrShareBlob(await openFile({ attachmentId, file, load }), file.name, file.mime || 'application/octet-stream');
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={download}
      aria-label={`Tải ${file.name}`}
      className={cn(
        'flex min-h-11 w-64 max-w-full items-center gap-2 rounded-control px-2 py-1.5 text-left',
        mine ? 'bg-primary/10 active:bg-primary/15 md:hover:bg-primary/15' : 'bg-slate-200/60 active:bg-slate-200 md:hover:bg-slate-200',
      )}
    >
      <FileText size={20} aria-hidden className="flex-none text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{file.name}</span>
        <span className={cn('block text-xs tabular-nums', failed ? 'text-red-600' : 'text-slate-500')}>
          {failed ? 'Không tải được, bấm để thử lại' : formatFileSize(file.size)}
        </span>
      </span>
      {busy ? <Loader2 size={18} aria-hidden className="flex-none animate-spin" /> : <Download size={18} aria-hidden className="flex-none" />}
    </button>
  );
}
