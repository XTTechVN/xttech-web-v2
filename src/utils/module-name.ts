// Tên ngắn của phân hệ gói dịch vụ, dùng cho bảng và khối gọn; khoá lạ thì dùng tên đầy đủ từ API
export const MODULE_SHORT_NAMES: Record<string, string> = {
  hr: 'Nhân sự',
  project: 'Dự án',
  task: 'Công việc',
  customer: 'Khách hàng',
  doc: 'Tài liệu',
  attendance: 'Chấm công',
  map: 'Bản đồ',
  news: 'Tin tức',
  chat: 'Nhắn tin',
  accounting: 'Kế toán',
  quotation_save: 'Lần lưu báo giá',
};

export const moduleShortName = (key: string, fallback = key) => MODULE_SHORT_NAMES[key] ?? fallback;

/**
 * Chia phân hệ thành mục bán lẻ và mục tặng. Phân hệ không có giá nhưng phải mua kèm một phân hệ đang bán
 * (Chấm công, Bản đồ đi theo Nhân sự) được gộp vào tên mục đó.
 */
export function retailGroups(
  modules: { key: string; name: string; requiresModuleKey: string | null }[],
  prices: { moduleKey: string; price: number | null }[],
) {
  const sold = new Set(prices.filter((p) => p.price !== null).map((p) => p.moduleKey));
  const bundled = (m: (typeof modules)[number]) => !sold.has(m.key) && !!m.requiresModuleKey && sold.has(m.requiresModuleKey);
  return {
    sold: modules
      .filter((m) => sold.has(m.key))
      .map((m) => {
        const extra = modules.filter((x) => bundled(x) && x.requiresModuleKey === m.key);
        return { key: m.key, name: extra.length ? [m, ...extra].map((x) => moduleShortName(x.key, x.name)).join(' + ') : m.name };
      }),
    gifts: modules.filter((m) => !sold.has(m.key) && !bundled(m)).map((m) => moduleShortName(m.key, m.name)),
  };
}
