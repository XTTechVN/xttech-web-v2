import { formatAccessoryUnit, type AccessoryComboItem } from '@/types';
import { formatCurrency } from '@/utils';

const money = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const qty = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 });

const priceOf = (it: AccessoryComboItem) => it.unitPrice ?? 0;
const amountOf = (it: AccessoryComboItem) => priceOf(it) * it.quantity;
export const sumItems = (items: AccessoryComboItem[]) => items.reduce((sum, it) => sum + amountOf(it), 0);

const TH = 'py-2 text-xs font-medium text-slate-500';
const NoPrice = () => <span className="text-xs text-amber-700">Chưa có giá</span>;

function ItemName({ item: it }: { item: AccessoryComboItem }) {
  return (
    <>
      <p className="text-sm font-medium text-slate-900 [overflow-wrap:anywhere]">{it.accessoryName || '–'}</p>
      <p className="mt-0.5 text-xs text-slate-500 [overflow-wrap:anywhere]">
        {[it.accessoryCode, it.category, it.brandName].filter(Boolean).join(' · ')}
      </p>
      {it.note && <p className="mt-0.5 text-xs text-slate-600 [overflow-wrap:anywhere]">Vị trí lắp: {it.note}</p>}
    </>
  );
}

// Các món trong gói: bảng từ 768px, danh sách gọn trên điện thoại
export function ComboItemsTable({ items }: { items: AccessoryComboItem[] }) {
  if (items.length === 0) return <p className="text-sm text-slate-500">Chưa có món nào.</p>;
  const total = sumItems(items);

  return (
    <>
      <table className="hidden w-full md:table">
        <caption className="sr-only">Các món trong gói: đơn vị tính, số lượng, đơn giá nhập và thành tiền (VND)</caption>
        <thead>
          <tr className="border-b border-slate-200">
            <th scope="col" className={`${TH} w-8 text-left`}>STT</th>
            <th scope="col" className={`${TH} px-3 text-left`}>Phụ kiện</th>
            <th scope="col" className={`${TH} w-20 text-left`}>ĐVT</th>
            <th scope="col" className={`${TH} w-10 text-right`}>SL</th>
            <th scope="col" className={`${TH} w-26 text-right`}>Đơn giá nhập</th>
            <th scope="col" className={`${TH} w-28 text-right`}>Thành tiền</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((it, i) => (
            <tr key={i} className="align-top text-sm text-slate-700">
              <td className="py-2.5 tabular-nums text-slate-400">{i + 1}</td>
              <td className="px-3 py-2.5">
                <ItemName item={it} />
              </td>
              <td className="py-2.5">{formatAccessoryUnit(it.unit) || '–'}</td>
              <td className="py-2.5 text-right font-medium tabular-nums text-slate-900">{qty.format(it.quantity)}</td>
              <td className="py-2.5 text-right tabular-nums">{priceOf(it) ? money.format(priceOf(it)) : <NoPrice />}</td>
              <td className="py-2.5 text-right font-medium tabular-nums text-slate-900">{priceOf(it) ? money.format(amountOf(it)) : '–'}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-slate-200 text-sm font-semibold text-slate-900">
            <th scope="row" colSpan={5} className="py-3 text-left font-semibold">
              Cộng các món
            </th>
            <td className="py-3 text-right tabular-nums">{money.format(total)}</td>
          </tr>
        </tfoot>
      </table>

      <div className="md:hidden">
        <ul className="divide-y divide-slate-100">
          {items.map((it, i) => (
            <li key={i} className="py-3 first:pt-0">
              <ItemName item={it} />
              <p className="mt-1.5 flex items-baseline justify-between gap-3 text-sm tabular-nums text-slate-700">
                <span>
                  {qty.format(it.quantity)} {formatAccessoryUnit(it.unit)}
                  {priceOf(it) > 0 && ` × ${money.format(priceOf(it))}`}
                </span>
                {priceOf(it) ? <span className="font-medium text-slate-900">{money.format(amountOf(it))}</span> : <NoPrice />}
              </p>
            </li>
          ))}
        </ul>
        <p className="flex items-baseline justify-between gap-3 border-t border-slate-200 pt-3 text-sm font-semibold text-slate-900">
          <span>Cộng các món</span>
          <span className="tabular-nums">{formatCurrency(total)}</span>
        </p>
      </div>
    </>
  );
}
