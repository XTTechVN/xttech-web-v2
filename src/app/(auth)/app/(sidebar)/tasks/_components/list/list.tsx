'use client';

import { ChevronRight, Phone, Wrench } from 'lucide-react';
import { Tag } from '@/components-remake';
import type { StaffTask } from '@/types';
import { categoryLabel, deadlineOf, fmtDateTime, isOpenTask, isUrgent, priorityOf, remaining } from './format';

const TH = 'px-4 py-3 text-left text-xs font-medium text-slate-500';

function Badges({ row }: { row: StaffTask }) {
  const d = deadlineOf(row);
  const p = priorityOf(row);
  return (
    <span className="flex flex-wrap items-center gap-1">
      <Tag tone={d.tone}>{d.label}</Tag>
      {isUrgent(row) && <Tag tone={p.tone}>{p.label}</Tag>}
    </span>
  );
}

const titleClass = (t: StaffTask) => (t.status === 'completed' ? 'text-slate-500 line-through' : 'text-slate-900');
const projectLine = (t: StaffTask) => (t.projectCode ? `${t.projectCode} · ${t.projectName ?? ''}` : '');

const BOX = 'size-4 flex-none cursor-pointer accent-primary';

/** Mã phiếu bảo hành và SĐT khách (bấm để gọi) của việc từ lịch bảo hành */
function Contact({ row }: { row: StaffTask }) {
  if (!row.warrantyVisitCode && !row.requesterPhone) return null;
  return (
    <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
      {row.warrantyVisitCode && (
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Wrench size={12} aria-hidden />
          {row.warrantyVisitCode}
        </span>
      )}
      {row.requesterPhone && (
        <a
          href={`tel:${row.requesterPhone}`}
          onClick={(e) => e.stopPropagation()}
          className="-my-2 inline-flex min-h-11 items-center gap-1 font-medium tabular-nums text-primary md:min-h-8"
        >
          <Phone size={12} aria-hidden />
          {row.requesterName ? `${row.requesterName} · ` : ''}
          {row.requesterPhone}
        </a>
      )}
    </span>
  );
}

interface Props {
  rows: StaffTask[];
  /** Chế độ quản lý: hiện nhân sự thực hiện; "Việc của tôi" thì ẩn */
  showUser: boolean;
  onOpen: (t: StaffTask) => void;
  /** Việc được chọn để hoàn thành hàng loạt (đang mở và được phép thao tác) */
  selectable: (t: StaffTask) => boolean;
  selected: number[];
  onToggle: (id: number) => void;
  onToggleAll: (checked: boolean) => void;
}

// Từ 1024px: bảng thật, cả dòng bấm được; dưới đó: thẻ gọn. Phân loại và nhân sự từ 1280px.
export function TaskList({ rows, showUser, onOpen, selectable, selected, onToggle, onToggleAll }: Props) {
  const pickable = rows.filter(selectable);
  const allPicked = pickable.length > 0 && pickable.every((t) => selected.includes(t.id));
  return (
    <div className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
      <table className="hidden w-full lg:table">
        <caption className="sr-only">Danh sách công việc. Bấm vào một dòng để xem chi tiết.</caption>
        <thead className="border-b border-slate-200/80 bg-slate-50">
          <tr>
            <th scope="col" className="w-10 pl-4">
              {pickable.length > 0 && (
                <input type="checkbox" className={BOX} checked={allPicked} onChange={(e) => onToggleAll(e.target.checked)} aria-label="Chọn tất cả việc chưa hoàn thành" />
              )}
            </th>
            <th scope="col" className={TH}>
              Công việc
            </th>
            <th scope="col" className={`${TH} hidden w-44 xl:table-cell`}>
              Phân loại
            </th>
            {showUser && (
              <th scope="col" className={`${TH} hidden w-44 xl:table-cell`}>
                Nhân sự
              </th>
            )}
            <th scope="col" className={`${TH} w-40`}>
              Hạn hoàn thành
            </th>
            <th scope="col" className={`${TH} w-44`}>
              Trạng thái
            </th>
            <th scope="col" className="w-10">
              <span className="sr-only">Chi tiết</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((t) => (
            <tr key={t.id} onClick={() => onOpen(t)} className={`cursor-pointer hover:bg-slate-50/60 ${selected.includes(t.id) ? 'bg-primary/5' : ''}`}>
              <td className="w-10 pl-4" onClick={(e) => e.stopPropagation()}>
                {selectable(t) && (
                  <input type="checkbox" className={BOX} checked={selected.includes(t.id)} onChange={() => onToggle(t.id)} aria-label={`Chọn ${t.code}`} />
                )}
              </td>
              <td className="max-w-0 px-4 py-3">
                <button
                  type="button"
                  className="block w-full cursor-pointer text-left outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span className={`block truncate text-sm font-semibold ${titleClass(t)}`} title={t.title}>
                    {t.title}
                  </span>
                </button>
                <span className="block truncate text-xs text-slate-500">{[t.code, projectLine(t)].filter(Boolean).join(' · ')}</span>
                <Contact row={t} />
              </td>
              <td className="hidden max-w-0 px-4 py-3 text-sm text-slate-600 xl:table-cell">
                <span className="block truncate">{categoryLabel(t)}</span>
              </td>
              {showUser && (
                <td className="hidden max-w-0 px-4 py-3 text-sm text-slate-600 xl:table-cell">
                  <span className="block truncate">{t.assigneeName || '–'}</span>
                  {t.departmentName && <span className="block truncate text-xs text-slate-500">{t.departmentName}</span>}
                </td>
              )}
              <td className="px-4 py-3 text-sm tabular-nums text-slate-600">
                <span className="block whitespace-nowrap">{fmtDateTime(t.dueAt)}</span>
                {isOpenTask(t) && <span className="block text-xs text-slate-500">{remaining(t.dueAt)}</span>}
              </td>
              <td className="px-4 py-3">
                <Badges row={t} />
              </td>
              <td className="pr-3 text-slate-400">
                <ChevronRight size={16} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-slate-100 lg:hidden">
        {rows.map((t) => (
          <li key={t.id} className={`flex items-start ${selected.includes(t.id) ? 'bg-primary/5' : ''}`}>
            {selectable(t) && (
              <label className="flex min-h-11 w-11 flex-none cursor-pointer items-center justify-center">
                <input type="checkbox" className={BOX} checked={selected.includes(t.id)} onChange={() => onToggle(t.id)} aria-label={`Chọn ${t.code}`} />
              </label>
            )}
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onOpen(t)}
                className={`flex w-full cursor-pointer flex-col gap-1.5 py-3 pr-3 text-left active:bg-slate-50 ${selectable(t) ? '' : 'pl-3'}`}
              >
                <p className={`line-clamp-2 text-sm font-semibold [overflow-wrap:anywhere] ${titleClass(t)}`}>{t.title}</p>
                <Badges row={t} />
                <p className="truncate text-xs text-slate-500">{[t.code, showUser ? t.assigneeName : '', t.projectCode, t.warrantyVisitCode].filter(Boolean).join(' · ')}</p>
                <p className="text-xs tabular-nums text-slate-600">
                  Hạn {fmtDateTime(t.dueAt)}
                  {isOpenTask(t) && ` · ${remaining(t.dueAt)}`}
                </p>
              </button>
              {t.requesterPhone && (
                <a href={`tel:${t.requesterPhone}`} className={`mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium tabular-nums text-primary ${selectable(t) ? '' : 'pl-3'}`}>
                  <Phone size={14} aria-hidden />
                  {t.requesterName ? `${t.requesterName} · ` : ''}
                  {t.requesterPhone}
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
