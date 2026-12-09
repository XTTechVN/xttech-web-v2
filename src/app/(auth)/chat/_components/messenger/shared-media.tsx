'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { Image as AntdImage } from 'antd';
import { Download, FileText, Link2 } from 'lucide-react';
import { getChatAttachment } from '@/actions/chat';
import { openAttachment, useAttachmentUrl } from '@/components/chat/use-attachment-url';
import { formatFileSize, isAudioMime, isImageMime } from '@/utils/chat-file';
import { downloadOrShareBlob } from '@/utils/file';
import type { ChatConversationView, ChatMessageView } from '@/types';
import { messagesKey, type MessagePageView } from '../../_utils/chat-cache';

const IMAGE_LIMIT = 6;
const LIST_LIMIT = 3;
const URL_RE = /https?:\/\/[^\s<>"']+/g;
// Ảnh quá lớn không giải mã để làm hình nhỏ (tải về được ở tin nhắn)
const THUMB_MAX_BYTES = 8 * 1024 * 1024;

type Media = ChatMessageView & { attachmentId: number; file: NonNullable<ChatMessageView['file']> };
const hasFile = (m: ChatMessageView): m is Media => !m.recalledAt && !!m.attachmentId && !!m.file;

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

function Thumb({ message }: { message: Media }) {
  const big = message.file.size > THUMB_MAX_BYTES;
  const { url, failed } = useAttachmentUrl({ attachmentId: message.attachmentId, file: message.file, load: getChatAttachment }, !big);
  if (big || failed) return <div className="flex aspect-square items-center justify-center rounded-control bg-slate-100 text-xs text-slate-500">Ảnh lớn</div>;
  return url ? (
    <AntdImage src={url} alt={message.file.name} rootClassName="!block aspect-square" className="!aspect-square !h-full !w-full !rounded-control !object-cover" />
  ) : (
    <div role="status" aria-label="Đang tải ảnh" className="aspect-square animate-pulse rounded-control bg-slate-200/70" />
  );
}

function FileRow({ message }: { message: Media }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const download = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await downloadOrShareBlob(await openAttachment({ attachmentId: message.attachmentId, file: message.file, load: getChatAttachment }), message.file.name, message.file.mime || 'application/octet-stream');
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <li>
      <button type="button" onClick={download} aria-label={`Tải ${message.file.name}`} className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-control py-1.5 text-left active:bg-slate-50 md:hover:bg-slate-50">
        <span className="flex size-10 flex-none items-center justify-center rounded-control bg-slate-100 text-primary">
          <FileText size={18} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900">{message.file.name}</span>
          <span className={failed ? 'block text-xs text-red-600' : 'block text-xs tabular-nums text-slate-500'}>{failed ? 'Không tải được, bấm để thử lại' : formatFileSize(message.file.size)}</span>
        </span>
        <Download size={16} aria-hidden className={busy ? 'flex-none animate-pulse text-slate-400' : 'flex-none text-slate-400'} />
      </button>
    </li>
  );
}

function Section({ title, count, more, expanded, onToggle, children }: { title: string; count: string; more: boolean; expanded: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section className="border-t border-slate-100 pt-4">
      <div className="mb-2 flex items-baseline gap-2">
        <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
        <span className="text-xs tabular-nums text-slate-500">{count}</span>
        {more && (
          <button type="button" onClick={onToggle} className="ml-auto cursor-pointer text-xs font-medium text-primary underline-offset-2 hover:underline">
            {expanded ? 'Thu gọn' : 'Xem tất cả'}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

/** Ảnh, tệp và liên kết đã chia sẻ trong cuộc trò chuyện. Chỉ tính các tin đã tải ở khung chat (đọc chung bộ nhớ đệm, không gọi thêm API) */
export function SharedMedia({ conversation }: { conversation: ChatConversationView }) {
  const [open, setOpen] = useState<{ images: boolean; files: boolean; links: boolean }>({ images: false, files: false, links: false });
  // Chỉ đọc bộ nhớ đệm của khung chat (không đăng ký truy vấn riêng để khỏi tranh `queryFn` với useInfiniteQuery cùng khóa)
  const queryClient = useQueryClient();
  const key = messagesKey(conversation);
  const data = useSyncExternalStore(
    (notify) => queryClient.getQueryCache().subscribe(notify),
    () => queryClient.getQueryData<InfiniteData<MessagePageView>>(key),
    () => undefined,
  );
  const partial = !!data?.pages[data.pages.length - 1]?.hasMore;
  const plus = partial ? '+' : '';

  const { images, files, links } = useMemo(() => {
    const all = (data?.pages ?? []).flatMap((p) => p.items);
    const media = all.filter(hasFile);
    const seen = new Set<string>();
    const found: { url: string; id: number }[] = [];
    for (const m of all) {
      if (m.recalledAt || !m.text || m.file || m.call) continue;
      for (const url of m.text.match(URL_RE) ?? []) {
        const clean = url.replace(/[.,;:!?)]+$/, '');
        if (!seen.has(clean)) {
          seen.add(clean);
          found.push({ url: clean, id: m.id });
        }
      }
    }
    return { images: media.filter((m) => isImageMime(m.file.mime)), files: media.filter((m) => !isImageMime(m.file.mime) && !isAudioMime(m.file.mime)), links: found };
  }, [data]);

  const toggle = (key: keyof typeof open) => setOpen((cur) => ({ ...cur, [key]: !cur[key] }));
  if (images.length + files.length + links.length === 0) {
    return <p className="border-t border-slate-100 pt-4 text-sm text-slate-500">Chưa có ảnh, tệp hay liên kết nào được chia sẻ{partial ? ' trong các tin đã tải' : ''}.</p>;
  }
  return (
    <>
      {images.length > 0 && (
        <Section title="Ảnh" count={`${images.length}${plus}`} more={images.length > IMAGE_LIMIT} expanded={open.images} onToggle={() => toggle('images')}>
          <AntdImage.PreviewGroup>
            <div className="grid grid-cols-3 gap-1.5">
              {(open.images ? images : images.slice(0, IMAGE_LIMIT)).map((m) => (
                <Thumb key={m.id} message={m} />
              ))}
            </div>
          </AntdImage.PreviewGroup>
        </Section>
      )}
      {files.length > 0 && (
        <Section title="Tệp đã chia sẻ" count={`${files.length}${plus}`} more={files.length > LIST_LIMIT} expanded={open.files} onToggle={() => toggle('files')}>
          <ul className="flex flex-col">
            {(open.files ? files : files.slice(0, LIST_LIMIT)).map((m) => (
              <FileRow key={m.id} message={m} />
            ))}
          </ul>
        </Section>
      )}
      {links.length > 0 && (
        <Section title="Liên kết đã chia sẻ" count={`${links.length}${plus}`} more={links.length > LIST_LIMIT} expanded={open.links} onToggle={() => toggle('links')}>
          <ul className="flex flex-col">
            {(open.links ? links : links.slice(0, LIST_LIMIT)).map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center gap-3 rounded-control py-1.5 active:bg-slate-50 md:hover:bg-slate-50">
                  <span className="flex size-10 flex-none items-center justify-center rounded-control bg-slate-100 text-primary">
                    <Link2 size={18} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">{hostOf(l.url)}</span>
                    <span className="block truncate text-xs text-slate-500">{l.url}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
