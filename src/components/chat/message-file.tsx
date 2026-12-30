'use client';

import { useEffect, useState } from 'react';
import { Image as AntdImage } from 'antd';
import { Copy, Download, Eye, FileText, Loader2, Play } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/utils/cn';
import { VideoPlayer } from '@/components/video-player';
import { formatDuration } from '@/utils/chat-call';
import { canCopyImage, copyImage } from '@/utils/chat-clipboard';
import { formatFileSize, isImageMime, isVideoMime, previewKindOf } from '@/utils/chat-file';
import { saveBlobToDevice } from '@/utils/save-file';
import { FilePreviewDrawer } from './file-preview-drawer';
import { openAttachment, useAttachmentUrl, type AttachmentRef } from './use-attachment-url';
import type { ChatFileMeta } from '@/types';

interface Props extends AttachmentRef {
  mine: boolean;
}

// Ảnh lớn hơn mức này không tự giải mã để xem trước; vẫn tải về được bằng thẻ tệp
const PREVIEW_MAX_BYTES = 8 * 1024 * 1024;

/** Lưu tệp đã giải mã (đường dẫn tạm đang xem) về thiết bị, không tải lại bản mã */
const saveFromUrl = (url: string, file: ChatFileMeta) =>
  fetch(url)
    .then((r) => r.blob())
    .then((blob) => saveBlobToDevice(blob, file.name, file.mime || 'application/octet-stream'))
    .catch(() => void toast.error('Không tải được tệp, thử lại sau'));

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
      <AntdImage
        src={url}
        alt={file.name}
        rootClassName="!block"
        className="!max-h-64 !max-w-full !rounded-block !object-contain"
        preview={{
          actionsRender: (origin) => (
            <div className="flex max-w-[100vw] flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <button type="button" onClick={() => void saveFromUrl(url, file)} aria-label="Tải ảnh về" title="Tải về" className="flex size-6 cursor-pointer items-center justify-center text-white">
                <Download size={18} aria-hidden />
              </button>
              {canCopyImage() && (
                <button type="button" onClick={() => void copyImage(() => openAttachment(props))} aria-label="Sao chép ảnh" title="Sao chép ảnh" className="flex size-6 cursor-pointer items-center justify-center text-white">
                  <Copy size={18} aria-hidden />
                </button>
              )}
              {origin}
            </div>
          ),
        }}
      />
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
      await saveBlobToDevice(await openAttachment({ attachmentId, file, load }), file.name, file.mime || 'application/octet-stream');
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
 * bằng `VideoPlayer` (bộ điều khiển riêng: phát/dừng, thanh tua, tốc độ, tiếng, toàn màn hình). Video không tải trước để tiết kiệm băng thông.
 */
function VideoCard({ attachmentId, file, load }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // Tin mới có sẵn kích thước; tin cũ chưa có thì coi là ngang cho tới khi video đọc được kích thước thật
  const [size, setSize] = useState<{ width: number; height: number } | null>(file.width && file.height ? { width: file.width, height: file.height } : null);
  const portrait = size !== null && size.height > size.width;
  const width = portrait ? 'w-40 md:w-44' : 'w-64 md:w-80';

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
    return <VideoPlayer src={url} poster={file.poster} label={file.name} autoPlay onDownload={() => void saveFromUrl(url, file)} onDimensions={(width, height) => width && height && setSize({ width, height })} className={cn(width, 'max-w-full')} />;
  }
  return (
    <button
      type="button"
      onClick={open}
      aria-label={`Phát video ${file.name}`}
      style={{ aspectRatio: size ? `${size.width} / ${size.height}` : '16 / 9' }}
      className={cn('relative flex max-w-full items-center justify-center overflow-hidden rounded-block bg-slate-800', width)}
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
