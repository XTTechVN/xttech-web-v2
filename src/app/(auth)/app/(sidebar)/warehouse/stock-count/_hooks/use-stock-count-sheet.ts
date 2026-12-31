'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getAllWarehouseItems } from '@/actions';
import {
  MAX_STOCK_COUNT_LINES,
  REASON_MIN_LENGTH,
  buildStockCountPayload,
  evaluateStockCountLine,
  getLineProblem,
  isChangedLine,
  patchStockCountDraft,
  useStockCount,
  type StockCountDraft,
  type StockCountLine,
} from '@/components/warehouse/stock-count';
import { buildCategoryFilterGroup } from '@/components/warehouse/utils/catalog-info';
import { useCan } from '@/hooks';
import type { StockCountResponse, WarehouseItem } from '@/types';
import { includesSearchText } from '@/utils';
import { STOCK_COUNT_NO_BRAND, STOCK_COUNT_PAGE_SIZE, buildStockCountFilterGroups, type StockCountView } from '../_constants/stock-count.constants';
import { downloadStockCountTemplate, parseStockCountFile, type StockCountImportError } from '../_utils/stock-count-excel';

export type StockCountPatch = Parameters<typeof patchStockCountDraft>[2];

const isCounted = (line: StockCountLine) => !!line.draft?.counted.trim();

const belongsTo = (view: StockCountView, line: StockCountLine) => view === 'all' || (view === 'counted' ? isCounted(line) : !!getLineProblem(line));

// Toàn bộ trạng thái của bảng cân kho hàng loạt: số đã nhập, lý do, lọc và gửi
export function useStockCountSheet() {
  const { can } = useCan();
  const [drafts, setDrafts] = useState<Record<number, StockCountDraft>>({});
  const [reason, setReason] = useState('');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<StockCountView>('all');
  // Dòng của tab chụp lúc chuyển tab: đang gõ cho hết lỗi hoặc xóa số để gõ lại thì dòng không biến mất
  const [pinned, setPinned] = useState<ReadonlySet<number>>(() => new Set<number>());
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [visible, setVisible] = useState(STOCK_COUNT_PAGE_SIZE);
  const [importErrors, setImportErrors] = useState<StockCountImportError[]>([]);
  const [result, setResult] = useState<StockCountResponse | null>(null);

  const query = useQuery({
    queryKey: ['warehouse', 'items'],
    queryFn: getAllWarehouseItems,
    enabled: can('warehouse_item:read'),
  });
  const items = useMemo(() => query.data?.items ?? [], [query.data]);
  const filterGroups = useMemo(
    () =>
      buildStockCountFilterGroups(
        items.map((i) => i.brandName || STOCK_COUNT_NO_BRAND),
        buildCategoryFilterGroup(items),
      ),
    [items],
  );
  const lines = useMemo(() => items.map((item) => evaluateStockCountLine(item, drafts[item.id])), [items, drafts]);

  const changed = useMemo(() => lines.filter(isChangedLine), [lines]);
  const problems = useMemo(() => lines.filter((l) => getLineProblem(l)), [lines]);
  // Đã nhập số nhưng mặt hàng không còn trong danh sách (vừa bị xóa)
  const missingIds = useMemo(() => {
    const ids = new Set(items.map((i) => i.id));
    return Object.keys(drafts)
      .map(Number)
      .filter((id) => drafts[id].counted.trim() && !ids.has(id));
  }, [items, drafts]);

  const kw = search.trim();
  // Mặt hàng khớp ô tìm và bộ lọc: dùng cho cả bảng và file mẫu tải về
  const matched = useMemo(
    () =>
      items.filter(
        (i) =>
          (!filters.type || i.itemType === filters.type) &&
          (!filters.category || String(i.categoryId) === filters.category) &&
          (!filters.brand || (i.brandName || STOCK_COUNT_NO_BRAND) === filters.brand) &&
          (!filters.stock || (filters.stock === 'empty') === (i.currentStock === 0)) &&
          (!filters.ledger || (filters.ledger === 'none') === i.openingBalanceAllowed) &&
          (!kw || includesSearchText(i.itemName, kw) || includesSearchText(i.itemCode, kw)),
      ),
    [items, filters, kw],
  );
  // Lọc chỉ ẩn dòng: số đã nhập ở dòng ẩn vẫn được gửi
  const rows = useMemo(() => {
    const ids = new Set(matched.map((i) => i.id));
    return lines.filter((l) => ids.has(l.item.id) && (pinned.has(l.item.id) || belongsTo(view, l)));
  }, [lines, matched, view, pinned]);

  const count = useStockCount((saved) => {
    setDrafts({});
    setReason('');
    setView('all');
    setPinned(new Set<number>());
    setResult(saved);
  });

  // Lý do chưa gửi được, ngoài các dòng cần sửa (đếm riêng ở `problemCount`)
  const notices: string[] = [];
  if (changed.length === 0) notices.push('Chưa có mặt hàng nào chênh lệch so với tồn hệ thống.');
  if (changed.length > MAX_STOCK_COUNT_LINES)
    notices.push(`Có ${changed.length} dòng chênh lệch, mỗi đợt tối đa ${MAX_STOCK_COUNT_LINES}. Hãy chia thành nhiều đợt.`);
  if (missingIds.length > 0) notices.push(`${missingIds.length} mặt hàng đã nhập số không còn trong danh sách này.`);
  if (reason.trim().length < REASON_MIN_LENGTH) notices.push(`Nhập lý do ít nhất ${REASON_MIN_LENGTH} ký tự.`);
  const canSubmit = notices.length === 0 && problems.length === 0;

  const resetPaging = () => setVisible(STOCK_COUNT_PAGE_SIZE);
  const changeView = (next: StockCountView) => {
    setView(next);
    setPinned(new Set(next === 'all' ? [] : lines.filter((l) => belongsTo(next, l)).map((l) => l.item.id)));
    resetPaging();
  };

  return {
    reason,
    search,
    view,
    filters,
    filterGroups,
    query,
    itemCount: items.length,
    matchedCount: matched.length,
    rows,
    visible,
    changed,
    countedCount: lines.filter(isCounted).length,
    problemCount: problems.length,
    missingIds,
    notices,
    canSubmit,
    importErrors,
    result,
    pending: count.pending,
    errorMessage: count.errorMessage,
    submitLabel: count.submitLabel,
    setReason,
    changeSearch: (value: string) => {
      setSearch(value);
      resetPaging();
    },
    changeFilters: (value: Record<string, string>) => {
      setFilters(value);
      resetPaging();
    },
    changeView,
    // Bỏ tìm và lọc để dòng lỗi nào cũng hiện
    showProblems: () => {
      setSearch('');
      setFilters({});
      changeView('fix');
    },
    showMore: () => setVisible((n) => n + STOCK_COUNT_PAGE_SIZE),
    closeImportErrors: () => setImportErrors([]),
    closeResult: () => setResult(null),
    patch: (item: WarehouseItem, value: StockCountPatch) => {
      setDrafts((all) => ({ ...all, [item.id]: patchStockCountDraft(all[item.id], item, value) }));
      // Dòng đang gõ ở tab "Đã đếm"/"Cần sửa" được giữ lại trong tab
      if (view !== 'all' && !pinned.has(item.id)) setPinned((ids) => new Set(ids).add(item.id));
    },
    discard: (ids: number[]) => {
      setDrafts((all) => Object.fromEntries(Object.entries(all).filter(([id]) => !ids.includes(Number(id)))));
      setPinned((kept) => new Set([...kept].filter((id) => !ids.includes(id))));
    },
    downloadTemplate: () => {
      downloadStockCountTemplate(matched).catch(() => toast.error('Không tạo được file mẫu.'));
    },
    importFile: async (file: File) => {
      setImportErrors([]);
      try {
        const parsed = await parseStockCountFile(file, items);
        if (parsed.errors.length > 0) {
          setImportErrors(parsed.errors);
          return;
        }
        setDrafts((all) => ({ ...all, ...parsed.drafts }));
        setView('counted');
        setPinned(new Set(Object.keys(parsed.drafts).map(Number)));
        resetPaging();
        toast.success(`Đã nạp số đếm của ${Object.keys(parsed.drafts).length} mặt hàng`);
      } catch {
        toast.error('Không đọc được file. Hãy dùng đúng biểu mẫu Excel (.xlsx).');
      }
    },
    submit: () => {
      if (!canSubmit) return;
      setResult(null);
      count.submit(buildStockCountPayload(reason, lines));
    },
  };
}

export type StockCountSheetState = ReturnType<typeof useStockCountSheet>;
