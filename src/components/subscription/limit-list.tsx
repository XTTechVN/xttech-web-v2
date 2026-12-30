import type { OrgSubscription, PlanLimitItem } from '@/types';

const GB = 1024 ** 3;
const num = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

// Khoá hạn mức có số liệu đang dùng; khoá khác chỉ có hạn mức
export const usedOf = (key: string, u: NonNullable<OrgSubscription['usage']>): number | null => {
  if (key === 'hr') return u.users;
  if (key === 'project') return u.projects;
  if (key === 'customer') return u.customers;
  if (key === 'task') return u.tasks;
  if (key === 'accounting') return u.vouchers;
  if (key === 'doc') return u.storageBytes / GB;
  return null;
};

export type Limit = PlanLimitItem & { baseValue?: number | null };

function Row({ name, limit, used }: { name: string; limit: Limit | undefined; used: number | null }) {
  const cap = limit?.limitValue ?? null;
  const bonus = limit?.baseValue != null && cap !== null ? cap - limit.baseValue : 0;
  const unit = limit?.unit === 'GB' ? ' GB' : '';
  const ratio = used !== null && cap !== null ? (cap === 0 ? 1 : used / cap) : null;
  const tone = ratio === null ? '' : ratio >= 1 ? 'bg-red-500' : ratio >= 0.8 ? 'bg-amber-500' : 'bg-primary';

  // Chỉ số ngắn: bỏ đơn vị (tên dòng đã nói rõ), chỉ giữ GB vì số trần dễ nhầm
  let text: string;
  if (cap === null) text = used !== null ? `${num(used)} / ∞` : /^Theo/.test(limit?.label ?? '') ? 'Theo nhân sự' : 'Không giới hạn';
  else if (used !== null) text = `${num(used)} / ${num(cap)}${unit}`;
  else text = `${num(cap)}${limit?.perMonth ? ' / tháng' : ''}`;

  return (
    <li className="px-4 py-2 text-sm">
      <div className="flex min-h-7 items-center justify-between gap-3">
        <span className="min-w-0 truncate text-slate-600">
          {name}
          {limit?.perMonth && used !== null && <span className="text-xs text-slate-400"> · kỳ này</span>}
        </span>
        <span className={`flex-none text-right tabular-nums ${ratio !== null && ratio >= 1 ? 'font-medium text-red-700' : 'text-slate-900'}`}>
          {text}
          {bonus > 0 && (
            <span className="ml-1 text-xs text-slate-500" title="Phần cộng thêm ngoài gói">
              (+{num(bonus)})
            </span>
          )}
        </span>
      </div>
      {ratio !== null && (
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
        </div>
      )}
    </li>
  );
}

// Danh sách hạn mức thực dùng (gói + mục mua thêm) so với mức đang dùng; dùng chung cho trang quản trị nền tảng và trang của doanh nghiệp
export function LimitList({
  items,
  limits,
  usage,
  grid,
}: {
  items: { key: string; name: string }[];
  limits: Limit[] | undefined;
  usage: OrgSubscription['usage'];
  /** Xếp ô 2–3 cột thay cho danh sách dọc */
  grid?: boolean;
}) {
  return (
    <ul className={grid ? 'grid grid-cols-2 items-start border-t border-slate-100 py-1 lg:grid-cols-3' : 'divide-y divide-slate-100 border-t border-slate-100'}>
      {items.map((m) => (
        <Row key={m.key} name={m.name} limit={limits?.find((l) => l.limitKey === m.key)} used={usage ? usedOf(m.key, usage) : null} />
      ))}
    </ul>
  );
}
