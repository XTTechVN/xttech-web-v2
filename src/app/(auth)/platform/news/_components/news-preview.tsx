'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { DrawerSection, TabState } from '@/components-remake';
import { getFileUrl, sanitizeNewsHtml } from '@/utils';
import type { NewsArticleSummary } from '@/types';

// Xem trước nội dung bài viết như trang công khai: ảnh bìa, tóm tắt, nội dung và đường dẫn công khai
interface Props {
  article: NewsArticleSummary;
  content?: string;
  canRead: boolean;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export function NewsPreview({ article: a, content, canRead, loading, error, onRetry }: Props) {
  const html = useMemo(() => sanitizeNewsHtml(content || ''), [content]);
  const cover = getFileUrl(a.thumbnailUrl);

  return (
    <>
      <DrawerSection title="Liên kết công khai">
        {a.status === 'published' ? (
          <Link
            href={`/news/${encodeURIComponent(a.slug)}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary active:opacity-70 md:hover:underline"
          >
            <ExternalLink size={14} aria-hidden="true" />
            Mở trên trang công khai
          </Link>
        ) : (
          <p className="text-sm text-amber-700">Bài viết đang ở bản nháp, chưa hiển thị công khai.</p>
        )}
      </DrawerSection>
      {a.summary && (
        <DrawerSection title="Tóm tắt">
          <p className="text-sm text-slate-900 [overflow-wrap:anywhere]">{a.summary}</p>
        </DrawerSection>
      )}
      {cover && (
        <DrawerSection title="Ảnh bìa">
          <img src={cover} alt={a.title} className="max-h-72 w-full rounded-block border border-slate-200/80 bg-slate-50 object-cover" />
        </DrawerSection>
      )}
      <DrawerSection title="Nội dung">
        {canRead ? (
          <TabState loading={loading} error={error} onRetry={onRetry} empty={!html} emptyText="Bài viết chưa có nội dung.">
            <div
              className="news-rich-media text-sm leading-relaxed text-slate-800 [overflow-wrap:anywhere] [&_a]:text-primary [&_a]:underline [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-semibold [&_img]:mx-auto [&_img]:max-w-full [&_img]:rounded-lg [&_iframe]:aspect-video [&_iframe]:w-full [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_video]:mx-auto [&_video]:max-w-full [&_video]:rounded-lg space-y-3"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </TabState>
        ) : (
          <p className="text-sm text-slate-600">Bạn không có quyền xem nội dung bài viết.</p>
        )}
      </DrawerSection>
    </>
  );
}
