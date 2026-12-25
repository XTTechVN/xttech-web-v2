import dayjs from 'dayjs';
import type { PayablesDueItem } from '@/types';

export interface PayablesDueGroup {
  key: string;
  label: string;
  overdue: boolean;
  total: number;
  items: PayablesDueItem[];
}

const shortDate = (value: dayjs.Dayjs) => value.format('DD/MM');

/** Gom khoản phải trả: quá hạn, đến hạn hôm nay, rồi từng tuần 7 ngày kể từ ngày sau `asOfDate` */
export function groupPayablesDue(items: PayablesDueItem[], asOfDate: string): PayablesDueGroup[] {
  const start = dayjs(asOfDate);
  const groups = new Map<number, PayablesDueGroup>();

  for (const item of items) {
    const diff = dayjs(item.dueDate.slice(0, 10)).diff(start, 'day');
    // -1: quá hạn, 0: hôm nay, từ 1: tuần thứ n
    const order = item.daysOverdue > 0 ? -1 : diff <= 0 ? 0 : Math.floor((diff - 1) / 7) + 1;
    let group = groups.get(order);
    if (!group) {
      const from = start.add((order - 1) * 7 + 1, 'day');
      const label =
        order < 0
          ? 'Đã quá hạn'
          : order === 0
            ? 'Hôm nay'
            : `Tuần ${shortDate(from)} - ${shortDate(from.add(6, 'day'))}`;
      group = { key: String(order), label, overdue: order < 0, total: 0, items: [] };
      groups.set(order, group);
    }
    group.total += item.amount;
    group.items.push(item);
  }

  return [...groups.entries()].sort(([a], [b]) => a - b).map(([, group]) => group);
}
