import { cn } from '@/utils/cn';

/** Lớp CSS cho các phần bên trong `LedgerTable`, để mọi sổ sách trong phân hệ tài chính nhìn giống nhau */
export const LEDGER_CLASS = {
  head: 'border-b border-slate-200/80 bg-slate-50 text-xs text-slate-500',
  th: 'px-3 py-2.5 font-medium',
  body: 'divide-y divide-slate-100',
  row: 'hover:bg-slate-50/60',
  td: 'px-3 py-2.5 text-slate-600',
  /** Ô số: ghép thêm vào `th` / `td` */
  num: 'whitespace-nowrap text-right font-mono tabular-nums',
  foot: 'border-t border-primary/20 bg-primary/5 font-semibold text-primary',
} as const;

/** Cột tiền của `DataTable` (đặt vào `className` của cột): số căn phải, không xuống dòng */
export const MONEY_COL = 'whitespace-nowrap px-2 text-right tabular-nums [&:is(td)]:font-mono';

interface LedgerTableProps {
  /** Tên bảng cho trình đọc màn hình */
  caption: string;
  /** `thead`, `tbody`, `tfoot` */
  children: React.ReactNode;
  /** Lớp thêm cho khung bo ngoài */
  className?: string;
  /** Lớp thêm cho `table`, ví dụ `min-w-160` để cuộn ngang ở điện thoại */
  tableClassName?: string;
  /** Độ rộng từng cột theo thứ tự (class cho `<col>`, vd `w-[12%]`; `''` = nhận phần còn lại).
   *  Có khai thì bảng dùng bố cục cố định, ô tự cắt gọn; kèm `min-w-[...]` ở `tableClassName` để cuộn ngang khi hẹp */
  cols?: string[];
}

/** Bảng sổ sách thật: khung bo, cuộn ngang khi hẹp. Dữ liệu dạng danh sách thì dùng `DataTable` */
export function LedgerTable({ caption, children, className, tableClassName, cols }: LedgerTableProps) {
  return (
    <div className={cn('overflow-hidden rounded-block border border-slate-200/80 bg-white', className)}>
      <div className="overflow-x-auto">
        <table className={cn('w-full text-left text-sm', cols && 'table-fixed', tableClassName)}>
          <caption className="sr-only">{caption}</caption>
          {cols && (
            <colgroup>
              {cols.map((c, i) => (
                <col key={i} className={c} />
              ))}
            </colgroup>
          )}
          {children}
        </table>
      </div>
    </div>
  );
}
