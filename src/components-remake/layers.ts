// Ngăn xếp lớp nổi (drawer, menu thả xuống): Esc chỉ đóng lớp trên cùng
const stack: symbol[] = [];

// Back (nút Android, vuốt back iOS, Back trình duyệt) đóng lớp trên cùng thay vì đổi trang.
// Lớp truyền `dismiss` sẽ thêm 1 mục vào lịch sử khi mở (không đổi URL); Back lùi đúng mục đó nên trang giữ nguyên.
// Lớp không truyền `dismiss` (menu thả xuống) không đụng tới lịch sử.
const HISTORY_MARK = 'xtLayer';

interface HistoryEntry {
  /** Yêu cầu đóng lớp; lớp có thể không đóng (đang lưu, hỏi "bỏ thay đổi?") */
  dismiss: () => void;
  alive: boolean;
}

const entries = new Map<symbol, HistoryEntry>();
let ownBacks = 0; // số lần history.back() do chính ta gọi khi đóng bằng nút X/scrim/Esc: popstate tương ứng phải bỏ qua
let listening = false;

const pushEntry = () => window.history.pushState({ [HISTORY_MARK]: true }, '');

const waiting: Array<() => void> = [];

/** Chạy khi các lần lùi lịch sử do đóng lớp đã về (ngay nếu không có): chuyển trang sớm hơn sẽ bị chính lần lùi đó hủy */
export function afterLayerBack(run: () => void) {
  if (ownBacks === 0) run();
  else waiting.push(run);
}

/**
 * Đóng lớp rồi chuyển trang (bấm link trong drawer). Lớp đang giữ mục lịch sử thì việc đóng sẽ lùi một bước,
 * nên phải chờ lùi xong mới chuyển: chuyển sớm hơn bị chính lần lùi đó kéo ngược về trang cũ.
 */
export function closeLayerThenGo(close: () => void, go: () => void) {
  const held = !!(window.history.state as Record<string, unknown> | null)?.[HISTORY_MARK];
  if (held) window.addEventListener('popstate', () => setTimeout(go, 0), { once: true });
  close();
  if (!held) go();
}

function onPopState() {
  if (ownBacks > 0) {
    ownBacks--;
    // Hoãn một nhịp để mọi trình nghe `popstate` khác (bộ định tuyến) xử lý xong trước
    if (ownBacks === 0) waiting.splice(0).forEach((run) => setTimeout(run, 0));
    return;
  }
  for (let i = stack.length - 1; i >= 0; i--) {
    const entry = entries.get(stack[i]);
    if (!entry?.alive) continue;
    // Back vừa lùi mất mục của lớp. Thêm lại ngay: nếu lớp đóng thật thì popLayer sẽ gỡ mục này,
    // nếu lớp không đóng (đang lưu, hỏi "bỏ thay đổi?") thì lần Back sau vẫn còn mục để đóng.
    pushEntry();
    entry.dismiss();
    return;
  }
}

export function pushLayer(dismiss?: () => void): symbol {
  const id = Symbol('layer');
  stack.push(id);
  if (dismiss) {
    entries.set(id, { dismiss, alive: true });
    if (!listening) {
      window.addEventListener('popstate', onPopState);
      listening = true;
    }
    pushEntry();
  }
  return id;
}

export function popLayer(id: symbol) {
  const i = stack.indexOf(id);
  if (i >= 0) stack.splice(i, 1);
  const entry = entries.get(id);
  entries.delete(id);
  // Đóng bằng nút X/scrim/Esc thì bỏ mục lịch sử của lớp. Chỉ lùi khi mục hiện tại vẫn là của ta:
  // nếu trang đã chuyển đi (vd bấm link trong drawer) mà lùi nữa sẽ kéo người dùng về trang cũ.
  const state = window.history.state as Record<string, unknown> | null;
  if (entry?.alive && state?.[HISTORY_MARK]) {
    ownBacks++;
    window.history.back();
  }
}

export const isTopLayer = (id: symbol) => stack[stack.length - 1] === id;

// Khóa cuộn nền đếm theo số lớp đang mở: chỉ trả lại khi lớp cuối cùng đóng
let locks = 0;
let saved = { overflow: '', paddingRight: '' };

export function lockScroll() {
  if (locks++ > 0) return;
  const { style } = document.body;
  saved = { overflow: style.overflow, paddingRight: style.paddingRight };
  const gap = window.innerWidth - document.documentElement.clientWidth;
  style.overflow = 'hidden';
  if (gap > 0) style.paddingRight = `${gap}px`;
}

export function unlockScroll() {
  if (--locks > 0) return;
  locks = 0;
  document.body.style.overflow = saved.overflow;
  document.body.style.paddingRight = saved.paddingRight;
}
