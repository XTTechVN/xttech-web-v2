import { useQuery } from '@tanstack/react-query';
import { duplicateSupplierPriceList, getSupplierPriceList, getSupplierPriceLists } from '@/actions';
import type { SupplierPriceListBrief, SupplierPriceListDetail } from '@/types';
import { getApiErrorCode } from '@/utils/supplier-price';
import { DOOR_PRICE_LIST_LIMIT, PRICE_LIST_KEY } from '../../_constants/supplier-price-lists.constants';

/** Bản nháp để ghi giá mới vào, hoặc cách tạo ra nó */
export type WorkingDraftPlan =
  /** Có nháp không cũ hơn bản đang hiệu lực: ghi thẳng vào nháp (nhiều nháp thì người dùng chọn) */
  | { kind: 'reuse'; drafts: SupplierPriceListBrief[] }
  /** Nhân bản từ bản đang hiệu lực (hoặc bản lưu trữ mới nhất khi NCC không có bản hiệu lực) */
  | { kind: 'duplicate'; source: SupplierPriceListBrief; from: 'active' | 'archived' }
  /** NCC chưa có bảng giá nào */
  | { kind: 'create' };

const byNewest = (a: SupplierPriceListBrief, b: SupplierPriceListBrief) => b.createdAt.localeCompare(a.createdAt);

/** Nháp cũ hơn bản hiệu lực: kích hoạt nó sẽ ghi đè bản hiệu lực mới hơn (kích hoạt thay toàn bộ nội dung) */
const isStale = (draft: SupplierPriceListBrief, active: SupplierPriceListBrief) =>
  (draft.code === active.code && draft.version < active.version) || (!!active.activatedAt && draft.createdAt < active.activatedAt);

/** Hàm thuần: chọn nơi ghi theo danh sách bảng giá của một NCC */
export function pickWorkingDraft(lists: SupplierPriceListBrief[]): WorkingDraftPlan {
  const active = lists.find((l) => l.status === 'active');
  const drafts = lists.filter((l) => l.status === 'draft').sort(byNewest);
  if (active) {
    const fresh = drafts.filter((d) => !isStale(d, active));
    return fresh.length > 0 ? { kind: 'reuse', drafts: fresh } : { kind: 'duplicate', source: active, from: 'active' };
  }
  if (drafts.length > 0) return { kind: 'reuse', drafts };
  const archived = lists
    .filter((l) => l.status === 'archived')
    .sort((a, b) => b.version - a.version || byNewest(a, b))[0];
  return archived ? { kind: 'duplicate', source: archived, from: 'archived' } : { kind: 'create' };
}

export const doorDraftListsKey = (supplierId: number | null) => [PRICE_LIST_KEY, 'door-draft', supplierId];

const fetchLists = (supplierId: number) => getSupplierPriceLists({ supplierId, limit: DOOR_PRICE_LIST_LIMIT }).then((r) => r.items);

/** Bản nháp để ghi giá cho một NCC (kế hoạch + danh sách nháp ứng viên) */
export function useWorkingDraft(supplierId: number | null) {
  const query = useQuery({
    queryKey: doorDraftListsKey(supplierId),
    queryFn: () => fetchLists(supplierId as number),
    enabled: supplierId !== null,
    gcTime: 0,
  });
  return { plan: query.data ? pickWorkingDraft(query.data) : null, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch };
}

/**
 * Lấy chi tiết bản nháp sẽ ghi (tái dùng hoặc nhân bản). Hai người cùng nhân bản gặp 409 PRICE_LIST_CODE_VERSION_CONFLICT:
 * tải lại danh sách rồi thử lại đúng một lần.
 */
export async function prepareWorkingDraft(plan: WorkingDraftPlan, supplierId: number, chosenDraftId?: number): Promise<SupplierPriceListDetail> {
  if (plan.kind === 'reuse') return getSupplierPriceList(chosenDraftId ?? plan.drafts[0].id);
  if (plan.kind === 'create') throw new Error('Nhà cung cấp chưa có bảng giá nào');
  try {
    return await duplicateSupplierPriceList(plan.source.id);
  } catch (e) {
    if (getApiErrorCode(e) !== 'PRICE_LIST_CODE_VERSION_CONFLICT') throw e;
    const next = pickWorkingDraft(await fetchLists(supplierId));
    if (next.kind === 'reuse') return getSupplierPriceList(next.drafts[0].id);
    if (next.kind === 'duplicate') return duplicateSupplierPriceList(next.source.id);
    throw e;
  }
}
