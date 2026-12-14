/**
 * `?highlight=<khóa>`: cuộn tới và bôi vàng một dòng / thẻ (link "Mở trang" của trợ lý).
 * Màn đích chỉ cần gắn `data-highlight-id`; `RowHighlighter` ở layout lo phần còn lại.
 */
export const HIGHLIGHT_PARAM = 'highlight';

const WAREHOUSE_PATH = '/app/warehouse';
const PROJECT_DETAIL_PATH = /^\/app\/projects\/\d+$/;

const LIST_PATHS = new Set([
  '/app/attendances/adjustments',
  '/app/leave-requests',
  '/app/tasks',
  '/app/suggestions',
  '/app/customers',
  '/app/finance/cash',
  '/app/projects',
  '/app/documents',
  WAREHOUSE_PATH,
]);

/** Tab chi tiết dự án chứa từng loại bản ghi; loại không có ở đây (vd chính dự án) thì không bôi */
const PROJECT_TAB_BY_TYPE: Record<string, string> = {
  quotation: 'quotations',
  contract: 'contracts',
  payment_transaction: 'contracts',
  warranty_visit: 'warranty',
  door_position: 'production',
  glass_order: 'production',
};

/** Khóa kèm loại, dùng ở màn có nhiều loại bản ghi (id trùng nhau được): Kho, chi tiết dự án */
export const highlightKey = (resourceType: string, id: string | number) => `${resourceType}-${id}`;

/** Chọn mục ứng với loại bản ghi của một khóa `highlightKey` (vd tab con chứa nó) */
export const pickByHighlightType = <T>(key: string | null, byType: Record<string, T>): T | undefined =>
  key ? byType[key.slice(0, key.indexOf('-'))] : undefined;

/** Gắn `highlight` (và `tab` của chi tiết dự án) vào đường dẫn nội bộ, giữ query sẵn có; màn không hỗ trợ thì trả nguyên */
export function withHighlight(path: string, { resourceType, resourceId }: { resourceType: string; resourceId: string }): string {
  if (!path) return path;
  const url = new URL(path, 'https://app.invalid');
  const isProject = PROJECT_DETAIL_PATH.test(url.pathname);
  const tab = isProject ? PROJECT_TAB_BY_TYPE[resourceType] : undefined;
  if (!tab && !LIST_PATHS.has(url.pathname)) return path;
  if (tab) url.searchParams.set('tab', tab);
  const prefixed = isProject || url.pathname === WAREHOUSE_PATH;
  url.searchParams.set(HIGHLIGHT_PARAM, prefixed ? highlightKey(resourceType, resourceId) : resourceId);
  return `${url.pathname}${url.search}${url.hash}`;
}
