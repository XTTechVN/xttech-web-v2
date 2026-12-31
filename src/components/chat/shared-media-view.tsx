'use client';

import { useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';
import { Image as AntdImage } from 'antd';
import { isAudioMime, isImageMime } from '@/utils/chat-file';
import type { ChatMessageView } from '@/types';
import { PanelSection } from './info-parts';
import { MediaArchive, type ArchiveTab } from './media-archive';
import { FileRow, LinkRow, Thumb, type Media, type SharedLink } from './media-items';
import { INFO_BODY, INFO_META } from './info-type';

// Cột hiện sẵn hai hàng ảnh, ba tệp, ba liên kết; phần còn lại ở màn Kho lưu trữ
const IMAGE_LIMIT = 8;
const LIST_LIMIT = 3;
const URL_RE = /https?:\/\/[^\s<>"']+/g;

export const hasFile = (m: ChatMessageView): m is Media => !m.recalledAt && !!m.attachmentId && !!m.file;

export interface AttachmentPage {
  hasMore: boolean;
  cursor: number | undefined;
  items: Media[];
}

/** Ảnh, tệp lấy theo trang từ máy chủ, tải tiếp cho tới khi đủ số ảnh cần hiện ở cột */
export function useAttachmentPages(queryKey: QueryKey, fetchPage: (before?: number) => Promise<AttachmentPage>, enabled = true) {
  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: undefined as number | undefined,
    enabled,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    getNextPageParam: (last) => (last.hasMore ? last.cursor : undefined),
  });
  const loaded = (query.data?.pages ?? []).reduce((n, p) => n + p.items.filter((m) => isImageMime(m.file.mime)).length, 0);
  const { hasNextPage, isFetching, fetchNextPage } = query;
  // Nhiều tệp không phải ảnh xen kẽ thì có thể phải qua vài trang
  useEffect(() => {
    if (loaded < IMAGE_LIMIT && hasNextPage && !isFetching) void fetchNextPage();
  }, [loaded, hasNextPage, isFetching, fetchNextPage]);
  return query;
}

function Section({ title, more, onMore, children }: { title: string; more: boolean; onMore: () => void; children: React.ReactNode }) {
  return (
    <PanelSection title={title}>
      {children}
      {more && (
        <button
          type="button"
          onClick={onMore}
          className={`mt-2 flex min-h-11 w-full cursor-pointer items-center justify-center rounded-control bg-slate-100 text-slate-700 transition active:bg-slate-200 md:min-h-9 md:hover:bg-slate-200 ${INFO_BODY}`}
        >
          Xem tất cả
        </button>
      )}
    </PanelSection>
  );
}

interface Props {
  /** Tin đã tải ở khung chat: nguồn của liên kết và tệp vừa gửi */
  messages: ChatMessageView[];
  attachments: ReturnType<typeof useAttachmentPages>;
  senders: { value: string; label: string }[];
  /** Khung chat còn tin cũ hơn chưa tải */
  partial: boolean;
}

/** Ba mục Ảnh, Tệp, Liên kết và màn Kho lưu trữ, chung cho nhân viên và khách */
export function SharedMediaView({ messages, attachments, senders, partial }: Props) {
  const [tab, setTab] = useState<ArchiveTab>('images');
  const [open, setOpen] = useState(false);

  const { images, files, links } = useMemo(() => {
    const seen = new Set<string>();
    const found: SharedLink[] = [];
    for (const m of messages) {
      if (m.recalledAt || !m.text || m.file || m.call) continue;
      for (const url of m.text.match(URL_RE) ?? []) {
        const clean = url.replace(/[.,;:!?)]+$/, '');
        if (!seen.has(clean)) {
          seen.add(clean);
          found.push({ url: clean, id: m.id, senderId: m.senderId, createdAt: m.createdAt });
        }
      }
    }
    // Gộp tệp đã có trong khung chat (kể cả vừa gửi) với tệp tải theo trang, bỏ trùng, mới nhất trước
    const byId = new Map<number, Media>();
    for (const m of [...messages.filter(hasFile), ...(attachments.data?.pages ?? []).flatMap((p) => p.items)]) byId.set(m.id, m);
    const media = [...byId.values()].sort((a, b) => b.id - a.id);
    return {
      images: media.filter((m) => isImageMime(m.file.mime)),
      files: media.filter((m) => !isImageMime(m.file.mime) && !isAudioMime(m.file.mime)),
      links: found.sort((a, b) => b.id - a.id),
    };
  }, [messages, attachments.data]);

  const show = (next: ArchiveTab) => {
    setTab(next);
    setOpen(true);
  };
  const empty = (text: string) => <p className={`px-6 py-2 text-center text-slate-500 ${INFO_META}`}>{text}</p>;

  return (
    <>
      <Section title="Ảnh" more={images.length > 0} onMore={() => show('images')}>
        {images.length === 0 && empty(attachments.isLoading ? 'Đang tải ảnh…' : 'Chưa có ảnh được chia sẻ.')}
        <AntdImage.PreviewGroup>
          <div className="grid grid-cols-4 gap-1">
            {images.slice(0, IMAGE_LIMIT).map((m) => (
              <Thumb key={m.id} message={m} />
            ))}
          </div>
        </AntdImage.PreviewGroup>
      </Section>
      <Section title="Tệp" more={files.length > 0} onMore={() => show('files')}>
        {files.length === 0 && empty('Chưa có tệp được chia sẻ.')}
        <ul className="flex flex-col">
          {files.slice(0, LIST_LIMIT).map((m) => (
            <FileRow key={m.id} message={m} />
          ))}
        </ul>
      </Section>
      <Section title="Liên kết" more={links.length > 0} onMore={() => show('links')}>
        {links.length === 0 && empty(`Chưa có liên kết được chia sẻ${partial ? ' trong các tin đã tải' : ''}.`)}
        <ul className="flex flex-col">
          {links.slice(0, LIST_LIMIT).map((l) => (
            <LinkRow key={l.url} url={l.url} createdAt={l.createdAt} />
          ))}
        </ul>
      </Section>
      <MediaArchive
        senders={senders}
        open={open}
        onClose={() => setOpen(false)}
        tab={tab}
        onTab={setTab}
        images={images}
        files={files}
        links={links}
        hasMore={!!attachments.hasNextPage}
        loadingMore={attachments.isFetchingNextPage}
        onMore={attachments.fetchNextPage}
        linksPartial={partial}
      />
    </>
  );
}
