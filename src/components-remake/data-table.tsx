'use client';

import { ArrowDown, ArrowUp, ChevronRight, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface Column<T> {
  key: string;
  header: string;
  /** Độ rộng / căn lề của cột (class Tailwind) */
  className?: string;
  /** Độ rộng cột cho thẻ `<col>` (vd `w-[12%]`). Chỉ cần khai ở một cột là bảng chuyển sang bố cục cố định
   *  (`table-fixed`): cột không khai nhận phần còn lại, ô tự cắt gọn, khung cuộn ngang khi hẹp hơn `tableClassName` */
  colClassName?: string;
  /** Chỉ hiện từ 1280px */
  wide?: boolean;
  /** Bấm tên cột để sắp xếp (cần truyền `sort` và `onSort` cho bảng) */
  sortable?: boolean;
  render: (row: T) => React.ReactNode;
}

/** Chế độ chọn nhiều dòng (xóa hàng loạt): thêm cột checkbox, bấm dòng = chọn thay vì mở chi tiết */
export interface RowSelection<T> {
  isSelected: (row: T) => boolean;
  /** Dòng không chọn được (vd bản ghi hệ thống) hiện checkbox mờ */
  isSelectable?: (row: T) => boolean;
  onToggle: (row: T) => void;
  allSelected: boolean;
  partial: boolean;
  onToggleAll: () => void;
}

interface Props<T> {
  caption: string;
  rows: T[];
  rowKey: (row: T) => string | number;
  /** Khóa để `?highlight=` tìm ra dòng (xem `utils/highlight-row`); không truyền = bảng không nhận bôi dòng */
  highlightId?: (row: T) => string | number;
  columns: Column<T>[];
  /** Thẻ gọn dưới 1024px */
  card: (row: T) => React.ReactNode;
  /** Không truyền = dòng không bấm được */
  onOpen?: (row: T) => void;
  selection?: RowSelection<T>;
  /** Bấm chuột phải lên một dòng (menu thao tác) */
  onContextMenu?: (row: T, e: React.MouseEvent) => void;
  /** Dòng tổng: `cells` đặt theo `column.key` ở bảng desktop, `card` hiện dưới danh sách thẻ */
  footer?: { cells: Partial<Record<string, React.ReactNode>>; card: React.ReactNode };
  /** Nút thao tác dưới thẻ mobile, nằm ngoài vùng bấm mở chi tiết (ẩn khi đang chọn nhiều).
   *  Ô thao tác ở bảng desktop phải tự `stopPropagation`. */
  cardActions?: (row: T) => React.ReactNode;
  /** Trạng thái sắp xếp hiện tại; `onSort(key)` do trang xử lý (đổi chiều, đổi cột) */
  sort?: { key: string; dir: 'asc' | 'desc' } | null;
  onSort?: (key: string) => void;
  /** Lớp thêm cho `table` (vd `min-w-[64rem]` để cuộn ngang thay vì ép cột); chỉ dùng cùng `colClassName` */
  tableClassName?: string;
  /** Tiêu đề cột ghim khi cuộn trang, cách đỉnh `--table-head-top` (mặc định 0). Khi bật, bảng không cuộn ngang */
  stickyHead?: boolean;
}

function Check({
  checked,
  partial,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  partial?: boolean;
  disabled?: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      ref={(el) => {
        if (el) el.indeterminate = !!partial && !checked;
      }}
      onClick={(e) => e.stopPropagation()}
      onChange={onChange}
      className="size-4 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-40"
    />
  );
}

const TH = 'px-4 py-3 text-left text-xs font-medium text-slate-500';
const STICKY_TH = 'sticky top-[var(--table-head-top,0px)] z-[5] bg-slate-50 shadow-[inset_0_-1px_0_#e2e8f0]';

// Từ 1024px: bảng thật (cột phụ từ 1280px); dưới đó: thẻ gọn. Dùng chung cho các tab kho.
export function DataTable<T>({
  caption,
  rows,
  rowKey,
  highlightId,
  columns,
  card,
  onOpen: openRow,
  selection,
  onContextMenu,
  footer,
  cardActions,
  tableClassName,
  sort,
  onSort,
  stickyHead,
}: Props<T>) {
  // Có khai `colClassName`: bố cục cố định theo <colgroup>; không thì giữ bố cục tự co như cũ
  const fixed = columns.some((c) => c.colClassName);
  const cellFit = fixed && 'overflow-hidden';
  const selectable = (r: T) => selection?.isSelectable?.(r) ?? true;
  const actionsOf = (r: T) => {
    const node = selection ? null : cardActions?.(r);
    return node ? <div className="flex flex-wrap items-center justify-end gap-2 px-3 pb-3">{node}</div> : null;
  };
  // Đang chọn nhiều: bấm dòng chỉ đổi lựa chọn
  const onOpen = selection ? undefined : openRow;
  const onRowClick = (r: T) => (selection ? selectable(r) && selection.onToggle(r) : openRow?.(r));
  const clickable = !!selection || !!openRow;
  return (
    // `overflow-auto/hidden` tạo vùng cuộn riêng làm hỏng `sticky`; `overflow-clip` thì không
    <div
      className={cn(
        'rounded-block border border-slate-200/80 bg-white',
        stickyHead ? 'overflow-clip' : fixed ? 'overflow-x-auto' : 'overflow-hidden',
      )}
    >
      <table className={cn('hidden w-full lg:table', fixed && 'table-fixed', fixed && tableClassName)}>
        <caption className="sr-only">{caption}</caption>
        {fixed && (
          <colgroup>
            {selection && <col className="w-10" />}
            {columns.map((c) => (
              <col key={c.key} className={cn(c.colClassName, c.wide && 'hidden xl:table-column')} />
            ))}
            {onOpen && <col className="w-10" />}
          </colgroup>
        )}
        <thead className="border-b border-slate-200/80 bg-slate-50">
          <tr>
            {selection && (
              <th scope="col" className={cn('w-10 pl-4', stickyHead && STICKY_TH)}>
                <Check checked={selection.allSelected} partial={selection.partial} label="Chọn tất cả" onChange={selection.onToggleAll} />
              </th>
            )}
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                aria-sort={sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                className={cn(TH, c.wide && 'hidden xl:table-cell', c.className, stickyHead && STICKY_TH)}
              >
                {c.sortable && onSort ? (
                  <button
                    type="button"
                    onClick={() => onSort(c.key)}
                    className={cn(
                      '-mx-1 inline-flex cursor-pointer items-center gap-1 rounded-control px-1 hover:text-slate-900',
                      sort?.key === c.key && 'text-slate-900',
                    )}
                  >
                    {c.header}
                    {sort?.key === c.key ? (
                      sort.dir === 'asc' ? (
                        <ArrowUp size={14} aria-hidden="true" />
                      ) : (
                        <ArrowDown size={14} aria-hidden="true" />
                      )
                    ) : (
                      <ChevronsUpDown size={14} className="text-slate-400" aria-hidden="true" />
                    )}
                  </button>
                ) : (
                  c.header
                )}
              </th>
            ))}
            {onOpen && (
              <th scope="col" className={cn('w-10', stickyHead && STICKY_TH)}>
                <span className="sr-only">Chi tiết</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r) => (
            <tr
              key={rowKey(r)}
              data-highlight-id={highlightId?.(r)}
              onClick={clickable ? () => onRowClick(r) : undefined}
              onContextMenu={onContextMenu ? (e) => onContextMenu(r, e) : undefined}
              className={cn(
                clickable && (selectable(r) || !selection) && 'cursor-pointer hover:bg-slate-50/60',
                selection?.isSelected(r) && 'bg-primary/5',
              )}
            >
              {selection && (
                <td className="pl-4">
                  <Check checked={selection.isSelected(r)} disabled={!selectable(r)} label="Chọn dòng" onChange={() => selection.onToggle(r)} />
                </td>
              )}
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 text-sm text-slate-600', cellFit, c.wide && 'hidden xl:table-cell', c.className)}>
                  {c.render(r)}
                </td>
              ))}
              {onOpen && (
                <td className="pr-3 text-slate-400">
                  <ChevronRight size={16} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
        {footer && (
          <tfoot className="border-t border-primary/20 bg-primary/5">
            <tr>
              {selection && <td />}
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={cn('px-4 py-3 text-sm font-semibold text-primary', cellFit, c.wide && 'hidden xl:table-cell', c.className)}
                >
                  {footer.cells[c.key]}
                </td>
              ))}
              {onOpen && <td />}
            </tr>
          </tfoot>
        )}
      </table>

      <ul className="divide-y divide-slate-100 lg:hidden">
        {rows.map((r) => (
          <li
            key={rowKey(r)}
            data-highlight-id={highlightId?.(r)}
            onContextMenu={onContextMenu ? (e) => onContextMenu(r, e) : undefined}
            className={cn(selection?.isSelected(r) && 'bg-primary/5')}
          >
            {selection ? (
              <div className="flex items-start gap-3 px-3 py-3">
                <span className="pt-1">
                  <Check checked={selection.isSelected(r)} disabled={!selectable(r)} label="Chọn dòng" onChange={() => selection.onToggle(r)} />
                </span>
                <div className="min-w-0 flex-1">{card(r)}</div>
              </div>
            ) : onOpen ? (
              <button type="button" onClick={() => onOpen(r)} className="block w-full cursor-pointer px-3 py-3 text-left active:bg-slate-50">
                {card(r)}
              </button>
            ) : (
              <div className="px-3 py-3">{card(r)}</div>
            )}
            {actionsOf(r)}
          </li>
        ))}
      </ul>
      {footer && <div className="border-t border-primary/20 bg-primary/5 px-3 py-3 text-sm font-semibold text-primary lg:hidden">{footer.card}</div>}
    </div>
  );
}
