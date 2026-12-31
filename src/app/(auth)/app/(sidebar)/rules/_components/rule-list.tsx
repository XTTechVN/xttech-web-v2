'use client';

import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { DataTable, Tag, type Column, type TagTone } from '@/components-remake';
import type { DocumentItem } from '@/types';
import { DOCUMENT_STATUS_MAP, DOCUMENT_TYPE_MAP, SHARE_SCOPE_MAP } from '@/types';
import { EXPIRING_SOON_DAYS } from '../_utils/rules-constants';
import { formatRuleDate, getDaysUntilExpiry } from './rule-badges';

const STATUS_TONE: Record<string, TagTone> = {
  draft: 'slate',
  pending: 'amber',
  approved: 'green',
  published: 'teal',
  archived: 'red',
  expired: 'red',
  superseded: 'slate',
  suspended: 'amber',
};

export const TypeTag = ({ type }: { type: string }) => <Tag tone="violet">{DOCUMENT_TYPE_MAP[type]?.label || type}</Tag>;
export const StatusTag = ({ status }: { status: string }) => <Tag tone={STATUS_TONE[status] ?? 'slate'}>{DOCUMENT_STATUS_MAP[status]?.label || status}</Tag>;

// Văn bản đang hiệu lực sắp hết hạn: nhắc số ngày còn lại
const ExpiryNote = ({ d }: { d: DocumentItem }) => {
  const left = getDaysUntilExpiry(d);
  if (left === null || left < 0 || left > EXPIRING_SOON_DAYS) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
      <AlertTriangle size={12} aria-hidden="true" />
      {left === 0 ? 'Hết hiệu lực hôm nay' : `Còn ${left} ngày hết hiệu lực`}
    </span>
  );
};

// Phạm vi áp dụng: toàn công ty, tên phòng ban (rút gọn) hoặc số cá nhân
const scopeText = (d: DocumentItem) => {
  const label = SHARE_SCOPE_MAP[d.shareScope] || d.shareScope || 'Toàn công ty';
  if (d.shareScope === 'department' && d.recipientDepartments?.length) {
    const names = d.recipientDepartments.map((x) => x.name);
    return names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
  }
  if (d.shareScope === 'user' && d.recipients?.length) return `${d.recipients.length} cá nhân`;
  return label;
};

// Tiến độ đọc của văn bản đã ban hành; người nhận thì hiện trạng thái xác nhận "đã đọc và hiểu"
const Tracking = ({ d }: { d: DocumentItem }) => {
  if (!['published', 'suspended', 'superseded', 'expired'].includes(d.status)) return <span className="text-xs text-slate-500">Chưa ban hành</span>;
  if (d.recipientStats) {
    return (
      <span className="whitespace-nowrap text-xs text-slate-600">
        Đã đọc <strong className="tabular-nums">{d.recipientStats.readCount}</strong>/{d.recipientStats.totalRecipients}
      </span>
    );
  }
  if (d.requiresAcknowledgement && d.isAcknowledged !== null && d.isAcknowledged !== undefined) {
    return (
      <span className={`inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium ${d.isAcknowledged ? 'text-green-700' : 'text-amber-700'}`}>
        <ShieldCheck size={12} aria-hidden="true" />
        {d.isAcknowledged ? 'Đã xác nhận' : 'Cần xác nhận'}
      </span>
    );
  }
  return <span className="text-xs text-slate-500">–</span>;
};

const NewTag = ({ d }: { d: DocumentItem }) => (d.isRead === false ? <Tag tone="blue">Mới</Tag> : null);

const COLUMNS: Column<DocumentItem>[] = [
  {
    key: 'title',
    header: 'Văn bản',
    className: 'max-w-0',
    render: (d) => (
      <div className="flex items-center gap-2">
        <span className={`min-w-0 truncate text-sm text-slate-900 ${d.isRead === false ? 'font-semibold' : 'font-medium'}`} title={d.title}>
          {d.title}
        </span>
        <NewTag d={d} />
      </div>
    ),
  },
  { key: 'code', header: 'Mã', className: 'w-40 whitespace-nowrap', render: (d) => <Tag tone="blue">{d.code || '–'}</Tag> },
  { key: 'type', header: 'Loại', className: 'w-36', render: (d) => <TypeTag type={d.documentType} /> },
  {
    key: 'status',
    header: 'Trạng thái',
    className: 'w-48',
    render: (d) => (
      <div className="flex flex-col items-start gap-1">
        <StatusTag status={d.status} />
        <ExpiryNote d={d} />
      </div>
    ),
  },
  { key: 'scope', header: 'Phạm vi', className: 'w-44 max-w-44 truncate', wide: true, render: scopeText },
  { key: 'track', header: 'Theo dõi', className: 'w-32', wide: true, render: (d) => <Tracking d={d} /> },
  { key: 'by', header: 'Người soạn', className: 'w-44 max-w-44 truncate', wide: true, render: (d) => d.createdBy?.fullName ?? '–' },
  {
    key: 'at',
    header: 'Hiệu lực',
    className: 'w-44 whitespace-nowrap',
    wide: true,
    render: (d) => (
      <>
        {formatRuleDate(d.effectiveDate)}
        {d.expirationDate && <span className="text-slate-500"> → {formatRuleDate(d.expirationDate)}</span>}
      </>
    ),
  },
];

interface Props {
  rows: DocumentItem[];
  onOpen: (d: DocumentItem) => void;
}

export function RuleList({ rows, onOpen }: Props) {
  return (
    <DataTable
      caption="Danh sách văn bản ban hành. Bấm vào một dòng để xem chi tiết."
      rows={rows}
      rowKey={(d) => d.id}
      columns={COLUMNS}
      onOpen={onOpen}
      card={(d) => (
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <p className={`min-w-0 truncate text-sm text-slate-900 ${d.isRead === false ? 'font-semibold' : 'font-medium'}`}>{d.title}</p>
            <NewTag d={d} />
          </div>
          <p className="flex flex-wrap items-center gap-1.5">
            <Tag tone="blue">{d.code || '–'}</Tag>
            <TypeTag type={d.documentType} />
            <StatusTag status={d.status} />
          </p>
          <ExpiryNote d={d} />
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
            <span>{scopeText(d)}</span>
            <Tracking d={d} />
          </p>
          {d.createdBy?.fullName && <p className="truncate text-xs text-slate-500">{d.createdBy.fullName}</p>}
        </div>
      )}
    />
  );
}
