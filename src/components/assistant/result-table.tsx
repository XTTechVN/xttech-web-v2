import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ASSISTANT_FIELD_LABEL_BY_TABLE, ASSISTANT_TABLE_FALLBACK, ASSISTANT_TABLE_MAP } from '@/config/assistant';
import { safeAppPath } from '@/utils/assistant';
import type { AssistantTable } from '@/types';
import { DraftFieldRow } from './draft-field';

/** Bảng số liệu server dựng. Khung chat hẹp nên mỗi dòng là một khối nhãn và giá trị. */
export function ResultTable({ table, onNavigate }: { table: AssistantTable; onNavigate: () => void }) {
  const title = ASSISTANT_TABLE_MAP[table.kind] ?? ASSISTANT_TABLE_FALLBACK;
  const path = safeAppPath(table.path);
  const kindLabels = ASSISTANT_FIELD_LABEL_BY_TABLE[table.kind];

  return (
    <section className="rounded-block border border-slate-200/80 bg-white p-3" aria-label={title}>
      <header className="mb-2">
        <h3 className="font-heading text-sm font-semibold text-slate-900">{title}</h3>
        {table.subtitle && <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">{table.subtitle}</p>}
      </header>

      {table.summary.length > 0 && (
        <dl className="mb-1 flex flex-col gap-2 rounded-control bg-slate-50 p-2">
          {table.summary.map((field) => (
            <DraftFieldRow key={field.key} field={field} kindLabels={kindLabels} />
          ))}
        </dl>
      )}

      <ul className="divide-y divide-slate-100">
        {table.rows.map((row, rowIndex) => (
          <li key={rowIndex} className="py-2.5">
            <dl className="flex flex-col gap-1.5">
              {table.columns.map((column, index) => (
                <DraftFieldRow key={column.key} field={{ ...column, value: row[index] ?? null, values: null }} kindLabels={kindLabels} />
              ))}
            </dl>
          </li>
        ))}
      </ul>

      {table.total > table.rows.length && (
        <p className="text-xs tabular-nums text-slate-500">
          Đang hiện {table.rows.length}/{table.total} dòng.
        </p>
      )}
      {path && (
        <Link href={path} onClick={onNavigate} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          Xem đầy đủ
          <ArrowRight size={14} aria-hidden />
        </Link>
      )}
    </section>
  );
}
