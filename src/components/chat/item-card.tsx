import Link from 'next/link';
import { ArrowUpRight, FolderKanban, Paperclip, type LucideIcon } from 'lucide-react';
import { Avatar, Badge } from '@/components';
import { getFileUrl } from '@/utils/string';
import { MapPreview } from './map-preview';
import { PROJECT_STATUS_MAP } from '@/config/project';
import { CHAT_ITEM_KINDS } from '@/utils/chat-items';
import { cn } from '@/utils/cn';
import type { ChatItemRef, ChatProjectRef, ProjectStatus } from '@/types';

type BadgeTone = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

// Trạng thái chỉ lưu dạng nhãn tiếng Việt lúc gửi, nên chọn màu theo từ khóa trong nhãn
const toneOfStatus = (label: string): BadgeTone => {
  const t = label.toLowerCase();
  if (/từ chối|hủy|vắng|không xác định/.test(t)) return 'danger';
  if (/chờ|muộn|sớm|thiếu|nửa/.test(t)) return 'warning';
  if (/đã duyệt|đúng|ban hành|đủ|tăng ca/.test(t)) return 'success';
  return 'default';
};

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

interface CardProps {
  noun: string;
  icon: LucideIcon;
  /** Màu ô icon và nhãn đầu thẻ */
  tile: string;
  label: string;
  title: string;
  person?: string;
  lines: string[];
  status?: { label: string; tone: BadgeTone };
  source: string;
  /** Có thì thẻ bấm mở được (người xem có quyền) */
  href?: string;
  /** Mở ở tab mới (liên kết ra ngoài) */
  external?: boolean;
  /** Khối nhìn nằm giữa đầu thẻ và thân (bản đồ); có thì bỏ ô icon */
  media?: React.ReactNode;
  /** Ảnh đại diện (đường dẫn) thay cho ô icon khi có `media` */
  avatar?: string;
}

// Khung chung của mọi thẻ đính kèm: đầu thẻ, thân (icon + nội dung), chân thẻ (trạng thái, nguồn, "Xem chi tiết")
function AttachCard({ noun, icon: Icon, tile, label, title, person, lines, status, source, href, external, media, avatar }: CardProps) {
  const body = (
    <>
      <span className="flex items-center gap-1.5 px-3 pt-2.5">
        <Paperclip size={12} aria-hidden className={label} />
        <span className={cn('min-w-0 flex-1 truncate text-xs font-semibold', label)}>Đính kèm · {noun}</span>
        {href && <ArrowUpRight size={14} aria-hidden className="flex-none text-slate-400" />}
      </span>
      {media && <span className="mt-2 block">{media}</span>}
      <span className={cn('flex items-start gap-3 px-3 pb-3', media ? 'pt-2.5' : 'pt-2')}>
        {media ? (
          <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={title} size="lg" />
        ) : (
          <span className={cn('flex size-11 flex-none items-center justify-center rounded-control', tile)}>
            <Icon size={22} aria-hidden />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-sm font-semibold leading-snug text-slate-900 [overflow-wrap:anywhere]">{title}</span>
          {person && !media && (
            <span className="mt-1 flex items-center gap-1.5">
              <span aria-hidden className="flex size-5 flex-none items-center justify-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-700">
                {initialsOf(person)}
              </span>
              <span className="min-w-0 truncate text-xs text-slate-700">{person}</span>
            </span>
          )}
          {lines.map((line, i) => (
            <span key={i} className="mt-0.5 block truncate text-xs text-slate-600">
              {line}
            </span>
          ))}
        </span>
      </span>
      <span className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-2">
        {status && (
          <Badge variant={status.tone} size="sm">
            {status.label}
          </Badge>
        )}
        <span className="min-w-0 flex-1 truncate text-xs text-slate-500">{source}</span>
        {href && <span className="flex-none text-xs font-semibold text-primary">{external ? 'Mở bản đồ' : 'Xem chi tiết'}</span>}
      </span>
    </>
  );
  const cls = 'block w-72 max-w-full overflow-hidden rounded-block border border-slate-200 bg-white text-left shadow-sm';
  return href ? (
    <Link href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} aria-label={`Mở ${noun} ${title}`} className={cn(cls, 'transition active:bg-slate-50 md:hover:border-slate-300')}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Thẻ bản ghi đính kèm (nghỉ phép, khiếu nại, chấm công, tài liệu, khách hàng): ảnh chụp lúc gửi, không phải dữ liệu sống */
export function ItemCard({ item, canOpen }: { item: ChatItemRef; canOpen: boolean }) {
  const info = CHAT_ITEM_KINDS[item.kind];
  // Vị trí là ảnh chụp người gửi chủ động chia sẻ: ai xem tin cũng mở được bản đồ ngoài; các loại khác theo quyền
  const place = item.kind === 'location' && typeof item.lat === 'number' && typeof item.lng === 'number' ? { lat: item.lat, lng: item.lng } : null;
  return (
    <AttachCard
      media={place ? <MapPreview lat={place.lat} lng={place.lng} label={`Bản đồ ${item.title}`} /> : undefined}
      external={!!place}
      avatar={item.avatar}
      noun={info.noun}
      icon={info.icon}
      tile={info.tile}
      label={info.label}
      title={item.title}
      person={item.person}
      lines={item.detail.split('\n').filter(Boolean)}
      status={item.status ? { label: item.status, tone: toneOfStatus(item.status) } : undefined}
      source={info.source}
      href={place ? `https://www.google.com/maps?q=${place.lat},${place.lng}` : canOpen ? info.href(item.id) : undefined}
    />
  );
}

/** Thẻ dự án đính kèm (mã, tên, trạng thái lúc gửi). Chỉ bấm mở được khi người xem có quyền xem dự án */
export function ProjectCard({ project, canOpen }: { project: ChatProjectRef; canOpen: boolean }) {
  const status = PROJECT_STATUS_MAP[project.status as ProjectStatus];
  return (
    <AttachCard
      noun="dự án"
      icon={FolderKanban}
      tile="bg-indigo-50 text-indigo-600"
      label="text-indigo-700"
      title={project.name}
      lines={[`Mã: ${project.code}`]}
      status={status ? { label: status.label, tone: status.variant } : undefined}
      source="Quản lý dự án"
      href={canOpen ? `/app/projects/${project.id}` : undefined}
    />
  );
}
