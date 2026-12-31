'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Image as AntdImage } from 'antd';
import { Select, Tabs } from '@/components-remake';
import { InfoSubPanel } from './info-subpanel';
import { FileRow, LinkRow, Thumb, type Media, type SharedLink } from './media-items';
import { INFO_HEADING, INFO_META } from './info-type';

export type ArchiveTab = 'images' | 'files' | 'links';

const TABS: { value: ArchiveTab; label: string }[] = [
  { value: 'images', label: 'Ảnh' },
  { value: 'files', label: 'Tệp' },
  { value: 'links', label: 'Liên kết' },
];
export const DATE_RANGES = [
  { value: '7', label: '7 ngày qua' },
  { value: '30', label: '30 ngày qua' },
  { value: '90', label: '90 ngày qua' },
];
const EMPTY: Record<ArchiveTab, string> = { images: 'Không có ảnh nào.', files: 'Không có tệp nào.', links: 'Không có liên kết nào.' };

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const year = d.getFullYear() === new Date().getFullYear() ? '' : ` Năm ${d.getFullYear()}`;
  return `Ngày ${d.getDate()} Tháng ${d.getMonth() + 1}${year}`;
};

/** Gom theo ngày gửi, giữ nguyên thứ tự mới nhất trước */
function byDay<T extends { createdAt: string }>(items: T[]) {
  const days = new Map<string, T[]>();
  for (const item of items) {
    const day = dayLabel(item.createdAt);
    days.set(day, [...(days.get(day) ?? []), item]);
  }
  return [...days];
}

function Days<T extends { createdAt: string }>({ items, children }: { items: T[]; children: (items: T[]) => ReactNode }) {
  return byDay(items).map(([day, list]) => (
    <section key={day} className="pt-3">
      <h3 className={`mb-2 text-slate-900 ${INFO_HEADING}`}>{day}</h3>
      {children(list)}
    </section>
  ));
}

interface Props {
  /** Người gửi để lọc */
  senders: { value: string; label: string }[];
  open: boolean;
  onClose: () => void;
  tab: ArchiveTab;
  onTab: (tab: ArchiveTab) => void;
  images: Media[];
  files: Media[];
  links: SharedLink[];
  /** Máy chủ còn trang ảnh, tệp cũ hơn */
  hasMore: boolean;
  loadingMore: boolean;
  onMore: () => unknown;
  /** Liên kết chỉ lấy từ các tin đã tải, còn tin cũ hơn chưa tải */
  linksPartial: boolean;
}

/** Màn "Kho lưu trữ" (kiểu Zalo): tab Ảnh, Tệp, Liên kết; lọc theo người gửi và ngày gửi; nhóm theo ngày */
export function MediaArchive({ senders, open, onClose, tab, onTab, images, files, links, hasMore, loadingMore, onMore, linksPartial }: Props) {
  const [sender, setSender] = useState('');
  // Mốc thời gian tính lúc chọn, không tính trong lúc render
  const [range, setRange] = useState({ days: '', since: 0 });

  const keep = <T extends { senderId: string; createdAt: string }>(items: T[]) =>
    items.filter((m) => (!sender || m.senderId === sender) && (!range.since || Date.parse(m.createdAt) >= range.since));
  const shown = { images: keep(images), files: keep(files), links: keep(links) };

  // Cuộn gần cuối thì tải trang cũ hơn
  const [end, setEnd] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!end || !hasMore || loadingMore) return;
    const io = new IntersectionObserver((entries) => entries[0]?.isIntersecting && void onMore(), { rootMargin: '240px' });
    io.observe(end);
    return () => io.disconnect();
  }, [end, hasMore, loadingMore, onMore]);

  return (
    <InfoSubPanel
      open={open}
      onClose={onClose}
      title="Kho lưu trữ"
      toolbar={
        <div className="flex-none">
          {/* Không tự cuộn tới tab đang chọn: cuộn giữa lúc đang trượt làm lệch cả cột */}
          <Tabs
            tabs={TABS}
            value={tab}
            onChange={onTab}
            label="Loại nội dung"
            autoScroll={false}
            className="[&>button]:flex-1 [&>button]:justify-center"
          />
          <div className="grid grid-cols-2 gap-2 px-4 pt-3">
            <Select
              label="Người gửi"
              labelClassName="sr-only"
              placeholder="Người gửi"
              clearLabel="Tất cả"
              value={sender}
              options={senders}
              onChange={setSender}
            />
            <Select
              label="Ngày gửi"
              labelClassName="sr-only"
              placeholder="Ngày gửi"
              clearLabel="Tất cả"
              value={range.days}
              options={DATE_RANGES}
              onChange={(days) => setRange({ days, since: days ? Date.now() - Number(days) * 86_400_000 : 0 })}
            />
          </div>
        </div>
      }
    >
      {shown[tab].length === 0 && !(tab !== 'links' && hasMore) && <p className={`pt-4 text-center text-slate-500 ${INFO_META}`}>{EMPTY[tab]}</p>}
      {tab === 'images' && (
        <AntdImage.PreviewGroup>
          <Days items={shown.images}>
            {(list) => (
              <div className="grid grid-cols-3 gap-1.5">
                {list.map((m) => (
                  <Thumb key={m.id} message={m} />
                ))}
              </div>
            )}
          </Days>
        </AntdImage.PreviewGroup>
      )}
      {tab === 'files' && (
        <Days items={shown.files}>
          {(list) => (
            <ul className="flex flex-col">
              {list.map((m) => (
                <FileRow key={m.id} message={m} />
              ))}
            </ul>
          )}
        </Days>
      )}
      {tab === 'links' && (
        <>
          <Days items={shown.links}>
            {(list) => (
              <ul className="flex flex-col">
                {list.map((l) => (
                  <LinkRow key={l.url} url={l.url} createdAt={l.createdAt} />
                ))}
              </ul>
            )}
          </Days>
          {linksPartial && <p className={`pt-3 text-center text-slate-500 ${INFO_META}`}>Chỉ gồm liên kết trong các tin đã tải ở khung chat.</p>}
        </>
      )}
      {tab !== 'links' && hasMore && (
        <div ref={setEnd} role="status" aria-label="Đang tải thêm" className="mt-3 h-10 animate-pulse rounded-control bg-slate-200/70" />
      )}
    </InfoSubPanel>
  );
}
