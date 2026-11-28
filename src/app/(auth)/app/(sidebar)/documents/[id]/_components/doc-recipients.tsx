import { Tag } from '@/components-remake';
import type { DocumentItem } from '@/types';
import { dayTime } from './doc-info';

// Người nhận: số đọc / chưa đọc, phòng ban nhận, từng người kèm phòng ban và giờ đọc
export function DocRecipients({ d }: { d: DocumentItem }) {
  const stats = d.recipientStats;
  if (!stats) return null;
  const depts = d.recipientDepartments ?? [];
  const list = d.recipients ?? [];
  return (
    <section aria-label="Người nhận">
      <h2 className="mb-2 text-sm font-semibold">Người nhận</h2>
      <p className="rounded-block border border-slate-200/80 bg-white p-3 text-sm">
        Đã đọc <strong className="text-green-600">{stats.readCount}</strong>/{stats.totalRecipients} · Chưa đọc{' '}
        <strong className="text-amber-700">{stats.unreadCount}</strong>
      </p>
      {depts.length > 0 && (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
          <span className="text-slate-500">Phòng ban nhận:</span>
          {depts.map((x) => (
            <Tag key={x.id} tone="blue">
              {x.name}
            </Tag>
          ))}
        </p>
      )}
      {list.length > 0 && (
        <ul className="mt-2 divide-y divide-slate-200 rounded-block border border-slate-200/80 bg-white">
          {list.map((r, i) => (
            <li key={r.id ?? i} className="flex min-h-12 items-center gap-3 px-3 py-1.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{r.user?.fullName || r.fullName || 'Nhân viên'}</span>
                {r.departmentName && <span className="block truncate text-xs text-slate-500">{r.departmentName}</span>}
              </span>
              <span className="flex flex-none flex-col items-end gap-0.5">
                <Tag tone={r.isRead ? 'green' : 'slate'}>{r.isRead ? 'Đã đọc' : 'Chưa đọc'}</Tag>
                {r.isRead && r.readAt && <span className="text-xs tabular-nums text-slate-500">{dayTime(r.readAt)}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
