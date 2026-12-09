import type { WarehouseItem } from '@/types';
import { num } from '../utils/format';
import { needsLibraryColor, type FormRow } from './receipt-rows';

interface Props {
  row: FormRow;
  items: WarehouseItem[];
}

// Dòng nhập tay trùng mã vật tư trong kho thì máy chủ nhập vào đúng vật tư đó, nên hiện tồn của nó
const findStock = (row: FormRow, items: WarehouseItem[]) => {
  if (row.itemId) return items.find((i) => i.id === row.itemId);
  if (row.library) return undefined;
  const code = row.itemCode.trim().toUpperCase();
  return code ? items.find((i) => i.itemCode.toUpperCase() === code) : undefined;
};

// Tồn kho hiện tại của vật tư trên dòng; có giữ chỗ thì kèm số còn xuất được
export function ReceiptStockCell({ row, items }: Props) {
  const stock = findStock(row, items);
  // Chưa chọn màu thì chưa biết là vật tư nào
  if (!stock && (!row.itemCode.trim() || needsLibraryColor(row))) return <span className="text-sm text-slate-400">—</span>;

  return (
    <>
      <span className="block text-sm font-semibold tabular-nums text-slate-900">{num(stock?.currentStock ?? 0)}</span>
      {!stock && <span className="block text-xs text-slate-500">Chưa có</span>}
      {!!stock && stock.reservedQty > 0 && (
        <span className="block text-xs tabular-nums text-amber-700">Khả dụng {num(stock.availableStock)}</span>
      )}
    </>
  );
}
