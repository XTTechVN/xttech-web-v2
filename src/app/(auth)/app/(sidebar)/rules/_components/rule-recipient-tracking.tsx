'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { DrawerSection, SearchField, Tag } from '@/components-remake';
import type { DocumentItem, DocumentRecipient } from '@/types';
import { SHARE_SCOPE_MAP } from '@/types';
import { includesSearchText } from '@/utils';
import { cn } from '@/utils/cn';
import { formatRuleDateTime } from './rule-badges';

const MUTED = 'text-sm text-slate-600';

// Văn bản áp dụng cho ai: toàn công ty, phòng ban hoặc cá nhân
export function RuleScopeSection({ doc }: { doc: DocumentItem }) {
  const scopeLabel = SHARE_SCOPE_MAP[doc.shareScope] || doc.shareScope || 'Toàn công ty';
  const depts = doc.recipientDepartments ?? [];
  const people = doc.recipients ?? [];

  return (
    <DrawerSection title="Phạm vi áp dụng">
      <div className="flex flex-wrap items-center gap-1.5">
        {doc.shareScope === 'all' ? (
          <span className="text-sm text-slate-900">{scopeLabel}: toàn thể cán bộ nhân viên trong công ty</span>
        ) : (
          <Tag tone="blue">{scopeLabel}</Tag>
        )}
        {doc.shareScope === 'department' &&
          (depts.length > 0 ? depts.map((d) => <Tag key={d.id} tone="violet">{d.name}</Tag>) : <span className={MUTED}>Chưa chọn phòng ban</span>)}
        {doc.shareScope === 'user' &&
          (people.length > 0 ? (
            people.map((r, i) => (
              <Tag key={r.id || i} tone="green">
                {r.user?.fullName || r.fullName || 'Nhân viên'}
              </Tag>
            ))
          ) : (
            <span className={MUTED}>Chưa chỉ định cá nhân</span>
          ))}
      </div>
    </DrawerSection>
  );
}

type ReadFilter = 'unread' | 'read';

// Danh sách dài mới cần ô tìm tên
const SEARCH_MIN = 8;

const recipientName = (r: DocumentRecipient) => r.user?.fullName || r.fullName || 'Nhân viên';

// Ai đã đọc, ai chưa đọc: hai ô số làm bộ lọc, bên dưới là danh sách từng người kèm giờ đọc / xác nhận
export function RuleRecipientTracking({ doc }: { doc: DocumentItem }) {
  const [filter, setFilter] = useState<ReadFilter>('unread');
  const [search, setSearch] = useState('');
  const recipients = useMemo(() => [...(doc.recipients ?? [])].sort((a, b) => recipientName(a).localeCompare(recipientName(b), 'vi')), [doc.recipients]);
  const stats = doc.recipientStats;
  if (!stats) return null;

  const unread = stats.unreadCount ?? stats.totalRecipients - stats.readCount;
  const needAck = Boolean(doc.requiresAcknowledgement);
  const shown = recipients.filter((r) => (filter === 'read' ? r.isRead : !r.isRead) && (!search || includesSearchText(recipientName(r), search)));
  const counters: { value: ReadFilter; label: string; count: ReactNode; tone: string }[] = [
    { value: 'unread', label: 'Chưa đọc', count: unread, tone: 'text-amber-600' },
    {
      value: 'read',
      label: 'Đã đọc',
      count: (
        <>
          {stats.readCount}
          <span className="text-base font-normal text-slate-600">/{stats.totalRecipients}</span>
        </>
      ),
      tone: 'text-green-700',
    },
  ];

  return (
    <DrawerSection title="Theo dõi người nhận">
      <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2" role="group" aria-label="Lọc người nhận">
        {counters.map((c) => (
          <button
            key={c.value}
            type="button"
            aria-pressed={filter === c.value}
            onClick={() => setFilter(c.value)}
            className={cn(
              'cursor-pointer rounded-control border px-3 py-2 text-left transition',
              filter === c.value ? 'border-primary bg-primary/5' : 'border-slate-200 md:hover:bg-slate-50',
            )}
          >
            <span className={cn('block text-2xl font-medium tabular-nums', c.tone)}>{c.count}</span>
            <span className={MUTED}>{c.label}</span>
          </button>
        ))}
      </div>

      {recipients.length >= SEARCH_MIN && (
        <SearchField value={search} onChange={setSearch} label="Tìm người nhận" placeholder="Tìm theo tên..." className="mt-3 md:max-w-none" />
      )}

      {shown.length > 0 ? (
        <ul className="mt-3 max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-control border border-slate-200">
          {shown.map((r, i) => (
            <li key={r.id ?? r.userId ?? i} className="flex min-h-12 items-center gap-3 px-3 py-1.5">
              <span className="min-w-0 flex-1 truncate text-sm text-slate-900">{recipientName(r)}</span>
              <span className="flex flex-none flex-col items-end gap-0.5">
                {r.isRead ? (
                  <>
                    {needAck && <Tag tone={r.acknowledgedAt ? 'green' : 'amber'}>{r.acknowledgedAt ? 'Đã xác nhận' : 'Chưa xác nhận'}</Tag>}
                    <span className="text-xs tabular-nums text-slate-500">{formatRuleDateTime(r.acknowledgedAt || r.readAt)}</span>
                  </>
                ) : (
                  <Tag tone="slate">Chưa đọc</Tag>
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={cn(MUTED, 'mt-3')}>{search ? 'Không có người nhận khớp tên.' : filter === 'unread' ? 'Tất cả người nhận đã đọc.' : 'Chưa có ai đọc.'}</p>
      )}
    </DrawerSection>
  );
}
