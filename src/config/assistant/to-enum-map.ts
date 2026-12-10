export const toEnumMap = (options: { value: string; label: string }[]): Record<string, string> => Object.fromEntries(options.map((o) => [o.value, o.label]));

/** Bản đồ trạng thái dùng chung của ứng dụng (`{ label, ... }`) sang bản đồ nhãn */
export const fromStatusMap = (map: Record<string, { label: string }>): Record<string, string> => Object.fromEntries(Object.entries(map).map(([value, { label }]) => [value, label]));
