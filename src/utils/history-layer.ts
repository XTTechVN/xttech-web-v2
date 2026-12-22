/**
 * Lớp giao diện (đoạn chat đang mở, ngăn thông tin…) thành một bước lịch sử trình duyệt, để nút / cử chỉ quay lại
 * (Android Back, vuốt iOS, nút Back trình duyệt) đóng lớp đó thay vì rời trang.
 *
 * Dùng `window.history.pushState` / `replaceState` gốc: Next.js tích hợp vào router nên `useSearchParams` tự cập nhật,
 * không tải lại trang. Mỗi bước do app thêm được đánh dấu trong `history.state` (`xtLayers`: các tham số đã mở bằng
 * push, theo thứ tự), để khi đóng bằng nút trên giao diện thì lùi đúng số bước (lịch sử không còn bước thừa).
 * Tham số không do app thêm (vd `?c=` từ link thông báo đẩy) thì đóng bằng cách xóa khỏi URL tại chỗ.
 */

const LAYERS_KEY = 'xtLayers';

type LayerState = { [LAYERS_KEY]?: unknown } | null;

const currentLayers = (): string[] => {
  const layers = (window.history.state as LayerState)?.[LAYERS_KEY];
  return Array.isArray(layers) ? layers.filter((key): key is string => typeof key === 'string') : [];
};

const urlWith = (changes: Record<string, string | null>): string => {
  const params = new URLSearchParams(window.location.search);
  Object.entries(changes).forEach(([key, value]) => (value === null ? params.delete(key) : params.set(key, value)));
  const query = params.toString();
  return `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
};

const stripKeys = (keys: string[]) => {
  const remaining = currentLayers().filter((key) => !keys.includes(key));
  // Giữ dấu lớp khác (vd `xtLayer` của Drawer) trong history.state; bỏ cờ nội bộ của Next để Next cập nhật useSearchParams
  const state: Record<string, unknown> = { ...(window.history.state as Record<string, unknown> | null) };
  delete state.__NA;
  delete state._N;
  delete state.__PRIVATE_NEXTJS_INTERNALS_TREE;
  state[LAYERS_KEY] = remaining;
  window.history.replaceState(state, '', urlWith(Object.fromEntries(keys.map((key) => [key, null]))));
};

/**
 * Mở lớp `key=value`. Mặc định thêm một bước lịch sử (quay lại sẽ đóng lớp);
 * `replace`: đổi giá trị tại chỗ (vd chuyển sang đoạn chat khác khi đang mở sẵn một đoạn), không chồng thêm bước.
 */
export const openHistoryLayer = (key: string, value: string, options: { replace?: boolean } = {}) => {
  if (options.replace) {
    window.history.replaceState({ [LAYERS_KEY]: currentLayers() }, '', urlWith({ [key]: value }));
    return;
  }
  window.history.pushState({ [LAYERS_KEY]: [...currentLayers(), key] }, '', urlWith({ [key]: value }));
};

/**
 * Đóng các lớp `keys` (truyền mọi lớp cần đóng cùng lúc, vd `'info', 'c'`). Các bước trên cùng do app thêm thì lùi lịch sử;
 * tham số còn lại (không do app thêm) thì xóa khỏi URL sau khi lùi xong. Không có lớp nào đang mở: không làm gì.
 * Trả về true khi có lùi lịch sử: việc lùi chạy trễ, muốn mở lớp khác ngay sau đó thì chờ `popstate` trước,
 * nếu không lớp mới coi lần lùi này là người dùng bấm Back và tự đóng.
 */
export const closeHistoryLayers = (...keys: string[]): boolean => {
  const present = keys.filter((key) => new URLSearchParams(window.location.search).has(key));
  if (present.length === 0) return false;

  const layers = currentLayers();
  let steps = 0;
  while (steps < layers.length && present.includes(layers[layers.length - 1 - steps])) steps += 1;
  if (steps === 0) {
    stripKeys(present);
    return false;
  }

  const poppedKeys = layers.slice(layers.length - steps);
  const leftover = present.filter((key) => !poppedKeys.includes(key));
  if (leftover.length > 0) {
    // Lùi xong (popstate) mới xóa phần còn lại, để không ghi đè bước đang rời đi
    window.addEventListener('popstate', () => stripKeys(leftover), { once: true });
  }
  window.history.go(-steps);
  return true;
};
