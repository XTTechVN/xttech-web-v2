import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { DoorHistoryEvent, DoorPositionHistoryItem } from '@/types';
import {
  formatHistoryTime,
  formatHistoryValue,
  historyActorName,
  historyChangeLabel,
  historyChangeSummary,
  historyHeadline,
} from './format';

/** Sự kiện mà tiêu đề đã lưu có thêm thông tin (mã nguồn, mã phương án) */
const SHOWS_TITLE: ReadonlySet<DoorHistoryEvent> = new Set(['duplicated', 'option_changed', 'detached']);

/** Một mục trên dòng thời gian: ai, lúc nào, làm gì, giá trị trước và sau */
export function PositionHistoryEntry({ item }: { item: DoorPositionHistoryItem }) {
  const showsTitle = SHOWS_TITLE.has(item.eventType) || !item.hasDetail;

  return (
    <li className="relative">
      <span className="absolute top-4 -left-[15px] h-2 w-2 rounded-full bg-primary ring-4 ring-white" />
      <article className="rounded-block border border-slate-200/80 bg-white p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <h3 className="text-sm font-semibold text-slate-900">{historyHeadline(item)}</h3>
          <time dateTime={item.createdAt} className="text-xs tabular-nums text-slate-500">
            {formatHistoryTime(item.createdAt)}
          </time>
        </div>
        <p className="text-xs text-slate-600">
          <span className="font-medium text-slate-800">{historyActorName(item)}</span>
          {item.syncedFromCode && ` · lan từ cửa ${item.syncedFromCode}`}
        </p>

        {showsTitle && <p className="mt-1 text-xs text-slate-600 [overflow-wrap:anywhere]">{item.title}</p>}
        {!item.hasDetail && (
          <p className="mt-1 text-xs text-slate-400">Không còn dữ liệu chi tiết của thao tác này.</p>
        )}

        {item.changes.length > 0 && (
          <dl className="mt-2 flex flex-col gap-1.5 border-t border-slate-100 pt-2">
            {item.changes.map((change, index) => {
              const summary = historyChangeSummary(change);
              return (
                <div
                  key={`${change.field}-${change.scope ?? ''}-${index}`}
                  className="grid gap-x-3 text-xs sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]"
                >
                  <dt className="text-slate-500 [overflow-wrap:anywhere]">{historyChangeLabel(change)}</dt>
                  <dd className="min-w-0 text-slate-900 [overflow-wrap:anywhere]">
                    {summary ?? (
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        <span className="text-slate-500">{formatHistoryValue(change.field, change.before)}</span>
                        <ArrowRight size={12} className="flex-none text-slate-400" aria-label="thành" />
                        <span className="font-medium">{formatHistoryValue(change.field, change.after)}</span>
                      </span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}

        {item.note && (
          <p className="mt-2 text-xs text-slate-600 [overflow-wrap:anywhere]">
            <span className="font-medium text-slate-700">Ghi chú:</span> {item.note}
          </p>
        )}
        {item.evidenceCount > 0 && (
          <p className="mt-1 text-xs text-slate-500">{item.evidenceCount} ảnh/video minh chứng</p>
        )}
      </article>
    </li>
  );
}
