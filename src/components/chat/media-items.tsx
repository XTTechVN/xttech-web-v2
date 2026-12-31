'use client';

import { createContext, useContext, useState } from 'react';
import { Image as AntdImage } from 'antd';
import { Download, FileText, Link2 } from 'lucide-react';
import { getChatAttachment } from '@/actions/chat';
import { formatFileSize } from '@/utils/chat-file';
import { saveBlobToDevice } from '@/utils/save-file';
import type { ChatMessageView } from '@/types';
import { openAttachment, useAttachmentUrl } from './use-attachment-url';
import { INFO_BODY, INFO_META } from './info-type';

// Ảnh quá lớn không giải mã để làm hình nhỏ (tải về được ở tin nhắn)
const THUMB_MAX_BYTES = 8 * 1024 * 1024;

export type Media = ChatMessageView & { attachmentId: number; file: NonNullable<ChatMessageView['file']> };
export interface SharedLink {
  url: string;
  id: number;
  senderId: string;
  createdAt: string;
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/** Cách tải bản mã của tệp: mặc định cho nhân viên, trang khách đổi sang API của khách */
export const MediaLoader = createContext(getChatAttachment);

export function Thumb({ message }: { message: Media }) {
  const load = useContext(MediaLoader);
  const big = message.file.size > THUMB_MAX_BYTES;
  const { url, failed } = useAttachmentUrl({ attachmentId: message.attachmentId, file: message.file, load }, !big);
  if (big || failed)
    return <div className="flex aspect-square items-center justify-center rounded-control bg-slate-100 text-[11px] text-slate-500">Ảnh lớn</div>;
  return url ? (
    <AntdImage
      src={url}
      alt={message.file.name}
      rootClassName="!block aspect-square"
      className="!aspect-square !h-full !w-full !rounded-control !object-cover"
    />
  ) : (
    <div role="status" aria-label="Đang tải ảnh" className="aspect-square animate-pulse rounded-control bg-slate-200/70" />
  );
}

export function FileRow({ message }: { message: Media }) {
  const load = useContext(MediaLoader);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const download = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await saveBlobToDevice(
        await openAttachment({ attachmentId: message.attachmentId, file: message.file, load }),
        message.file.name,
        message.file.mime || 'application/octet-stream',
      );
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <li>
      <button
        type="button"
        onClick={download}
        aria-label={`Tải ${message.file.name}`}
        className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-control py-1.5 text-left active:bg-slate-50 md:hover:bg-slate-50"
      >
        <span className="flex size-10 flex-none items-center justify-center rounded-control bg-slate-100 text-primary">
          <FileText size={18} strokeWidth={1.5} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-slate-900 ${INFO_BODY}`}>{message.file.name}</span>
          <span className={`block ${INFO_META} ${failed ? 'text-red-600' : 'tabular-nums text-slate-500'}`}>
            {failed ? 'Không tải được, bấm để thử lại' : formatFileSize(message.file.size)}
          </span>
        </span>
        <Download size={16} strokeWidth={1.5} aria-hidden className={busy ? 'flex-none animate-pulse text-slate-400' : 'flex-none text-slate-400'} />
      </button>
    </li>
  );
}

const shortDate = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export function LinkRow({ url, createdAt }: { url: string; createdAt: string }) {
  return (
    <li>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-14 items-center gap-3 rounded-control py-1.5 active:bg-slate-50 md:hover:bg-slate-50"
      >
        <span className="flex size-10 flex-none items-center justify-center rounded-control bg-slate-100 text-slate-500">
          <Link2 size={18} strokeWidth={1.5} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-slate-900 ${INFO_BODY}`}>{url}</span>
          <span className={`flex items-center justify-between gap-2 ${INFO_META}`}>
            <span className="truncate text-primary">{hostOf(url)}</span>
            <span className="flex-none tabular-nums text-slate-400">{shortDate(createdAt)}</span>
          </span>
        </span>
      </a>
    </li>
  );
}
