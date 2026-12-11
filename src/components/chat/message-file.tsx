'use client';

import { useEffect, useState } from 'react';
import { Image as AntdImage } from 'antd';
import { Download, Eye, FileText, Loader2, Play } from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/chat-call';
import { formatFileSize, isImageMime, isVideoMime, previewKindOf } from '@/utils/chat-file';
import { downloadOrShareBlob } from '@/utils/file';
import { FilePreviewDrawer } from './file-preview-drawer';
import { openAttachment, useAttachmentUrl, type AttachmentRef } from './use-attachment-url';

interface Props extends AttachmentRef {
  mine: boolean;
}

// Ảnh lớn hơn mức này không tự giải mã để xem trước; vẫn tải về được bằng thẻ tệp
const PREVIEW_MAX_BYTES = 8 * 1024 * 1024;

/** Tệp trong tin nhắn: ảnh thì giải mã và hiện nhỏ (bấm để xem lớn), tệp khác là thẻ tên + dung lượng, bấm để tải */
export function MessageFile(props: Props) {
  return isVideoMime(props.file.mime) ? <VideoCard {...props} /> : <MediaOrFile {...props} />;
}

function MediaOrFile(props: Props) {
  const { file } = props;
  const previewable = isImageMime(file.mime) && file.size <= PREVIEW_MAX_BYTES;
  const { url, failed: previewFailed } = useAttachmentUrl(props, previewable);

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
  const [previewing, setPreviewing] = useState(false);
  const canPreview = previewKindOf(file.name, file.mime) !== null;
  const [failed, setFailed] = useState(false);

  const download = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await downloadOrShareBlob(await openAttachment({ attachmentId, file, load }), file.name, file.mime || 'application/octet-stream');
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const tone = mine ? 'bg-primary/10 active:bg-primary/15 md:hover:bg-primary/15' : 'bg-slate-200/60 active:bg-slate-200 md:hover:bg-slate-200';
  const info = (
    <>
      <FileText size={20} aria-hidden className="flex-none text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{file.name}</span>
        <span className={cn('block text-xs tabular-nums', failed ? 'text-red-600' : 'text-slate-500')}>
          {failed ? 'Không tải được, bấm để thử lại' : `${formatFileSize(file.size)}${canPreview ? ' · Bấm để xem trước' : ''}`}
        </span>
      </span>
    </>
  );
  const downloadIcon = busy ? <Loader2 size={18} aria-hidden className="flex-none animate-spin" /> : <Download size={18} aria-hidden className="flex-none" />;

  // Word, Excel, PDF: bấm thẻ để xem trước ngay, nút tải riêng bên phải. Tệp khác: cả thẻ là nút tải
  if (!canPreview) {
    return (
      <button type="button" onClick={download} aria-label={`Tải ${file.name}`} className={cn('flex min-h-11 w-64 max-w-full items-center gap-2 rounded-control px-2 py-1.5 text-left', tone)}>
        {info}
        {downloadIcon}
      </button>
    );
  }
  return (
    <div className={cn('flex min-h-11 w-64 max-w-full items-center rounded-control', tone)}>
      <button type="button" onClick={() => setPreviewing(true)} aria-label={`Xem trước ${file.name}`} className="flex min-w-0 flex-1 items-center gap-2 rounded-control py-1.5 pl-2 text-left">
        {info}
        <Eye size={16} aria-hidden className="flex-none text-slate-500" />
      </button>
      <button type="button" onClick={download} aria-label={`Tải ${file.name}`} title="Tải về" className="flex size-10 flex-none items-center justify-center rounded-control">
        {downloadIcon}
      </button>
      <FilePreviewDrawer attachmentId={attachmentId} file={file} load={load} isOpen={previewing} onClose={() => setPreviewing(false)} />
    </div>
  );
}

/**
 * Video trong tin: hiện ảnh bìa (chụp ở máy người gửi) với nút phát, thời lượng và dung lượng. Bấm thì tải và giải mã ở máy rồi phát ngay
 * bằng bộ điều khiển của trình duyệt (phát/dừng, thanh tua theo thời gian, âm lượng, toàn màn hình). Video không tải trước để tiết kiệm băng thông.
 */
function VideoCard({ attachmentId, file, load }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // Thu hồi đường dẫn tạm khi gỡ khỏi khung chat
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);

  const open = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      setUrl(URL.createObjectURL(await openAttachment({ attachmentId, file, load })));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (url) {
    return <video src={url} poster={file.poster} controls autoPlay playsInline preload="auto" aria-label={file.name} className="max-h-72 w-64 max-w-full rounded-block bg-black object-contain md:w-80" />;
  }
  return (
    <button
      type="button"
      onClick={open}
      aria-label={`Phát video ${file.name}`}
      className="relative flex aspect-video w-64 max-w-full items-center justify-center overflow-hidden rounded-block bg-slate-800 md:w-80"
    >
      {file.poster && <img src={file.poster} alt="" className="absolute inset-0 size-full object-cover" />}
      <span className="absolute inset-0 bg-slate-900/25" aria-hidden />
      <span className="relative flex size-12 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg">
        {busy ? <Loader2 size={22} aria-hidden className="animate-spin" /> : <Play size={22} aria-hidden className="ml-0.5 fill-slate-900" />}
      </span>
      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-slate-900/70 px-2 py-0.5 text-xs tabular-nums text-white">
        {file.duration ? `${formatDuration(file.duration)} · ` : ''}
        {formatFileSize(file.size)}
      </span>
      {failed && <span role="alert" className="absolute bottom-1.5 right-1.5 rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">Không tải được, bấm để thử lại</span>}
    </button>
  );
}
