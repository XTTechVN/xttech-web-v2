// Bọc driver.js: tô từng bước, tự sang bước khi biểu mẫu mở, tạm dừng khi biểu mẫu đóng.
// Quy ước của kịch bản: bước đầu là nút mở biểu mẫu, bước cuối là nút gửi, mọi bước sau bước đầu nằm trong drawer.
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './guide.css';
import type { GuideBubble, GuideStatus } from '@/stores/useGuideStore';
import type { AssistantTour } from '@/types';

/** Bước đầu còn phải chờ trang tải dữ liệu; các bước sau chỉ chờ drawer và ô hiện ra */
const FIRST_WAIT_MS = 8000;
const STEP_WAIT_MS = 2000;
/** Lâu hơn hiệu ứng trượt vào của drawer: đặt lại vị trí bong bóng sau khi drawer đứng yên */
const SETTLE_MS = 450;

interface GuideHandlers {
  onStep: (step: number) => void;
  onHalt: (status: Exclude<GuideStatus, 'running'>) => void;
  onBubble: (bubble: GuideBubble) => void;
  onExit: () => void;
}

const selectorOf = (target: string) => `[data-guide="${target}"]`;
const isShown = (target: string) => !!document.querySelector(selectorOf(target));
// driver.js chèn tiêu đề và nội dung bằng innerHTML
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Trả hàm dọn dẹp */
export function runGuide({ steps }: AssistantTour, { onStep, onHalt, onBubble, onExit }: GuideHandlers) {
  const last = steps.length - 1;
  /** Nút gửi còn trên trang nghĩa là biểu mẫu đang mở */
  const formOpen = () => isShown(steps[last].target);
  let current = 0;
  let waiting: number | null = null;
  let direction = 1;
  let waitTimer: number | undefined;
  let settleTimer: number | undefined;
  let frame: number | undefined;

  const bubble = driver({
    overlayOpacity: 0,
    overlayClickBehavior: 'none',
    allowPageInteraction: true,
    allowKeyboardControl: false,
    focus: 'none',
    popoverClass: 'apex-guide',
    onPopoverPositioned: ({ wrapper, arrow }) => {
      // Ô ở cột phải: bong bóng bên trái sẽ đè ô cột trái, nên đẩy hẳn ra ngoài drawer (bỏ mũi tên vì không còn sát ô)
      const drawer = document.querySelector(selectorOf(steps[current].target))?.closest('[role="dialog"]');
      const edge = drawer?.getBoundingClientRect().left ?? 0;
      const box = wrapper.getBoundingClientRect();
      const moved = current < last && box.right > edge && edge >= box.width + 16;
      if (moved) wrapper.style.left = `${edge - box.width - 8}px`;
      arrow.style.display = moved ? 'none' : '';
      const { top, bottom, left } = wrapper.getBoundingClientRect();
      onBubble({ top, bottom, left });
    },
  });

  const previousOf = (index: number) => {
    for (let i = index - 1; i >= 1; i--) if (isShown(steps[i].target)) return i;
    return null;
  };

  const show = (index: number) => {
    const step = steps[index];
    const previous = previousOf(index);
    const inForm = index > 0;
    waiting = null;
    current = index;
    window.clearTimeout(waitTimer);
    onStep(index);
    bubble.highlight({
      element: selectorOf(step.target),
      advanceOn: step.advance === 'click' && inForm && index < last ? 'click' : false,
      popover: {
        title: escapeHtml(step.title),
        description: escapeHtml(step.text),
        // Ô trong drawer: bên trái để không đè menu mở bên dưới ô. Nút gửi ở chân drawer: phía trên để không che nút Hủy
        side: !inForm ? 'bottom' : index === last ? 'top' : 'left',
        align: inForm && index < last ? 'start' : 'end',
        showButtons: ['close', ...(previous === null ? [] : ['previous' as const]), ...(step.advance === 'next' && index < last ? ['next' as const] : [])],
        showProgress: true,
        progressText: `Bước ${index + 1}/${steps.length}`,
        nextBtnText: 'Tiếp',
        prevBtnText: 'Trước',
        closeBtnLabel: 'Thoát hướng dẫn',
        onNextClick: () => go(index + 1),
        onPrevClick: () => previous !== null && go(previous, -1),
        onCloseClick: onExit,
      },
    });
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => bubble.refresh(), SETTLE_MS);
  };

  const sync = () => {
    frame = undefined;
    if (waiting !== null) {
      if (waiting > 0 && !formOpen()) return;
      // Biểu mẫu đã hiện đủ mà không có ô tùy chọn này thì bỏ qua
      while (waiting > 0 && waiting < last && steps[waiting].optional && !isShown(steps[waiting].target)) waiting += direction;
      if (isShown(steps[waiting].target)) show(waiting);
    } else if (current === 0) {
      // Biểu mẫu mở (bấm đúng nút được tô hoặc cách khác) thì vào bước đầu trong biểu mẫu
      if (last > 0 && formOpen()) go(1);
    } else if (!formOpen()) {
      onHalt('paused');
    } else if (!isShown(steps[current].target)) {
      go(current); // ô vừa biến mất (đổi loại đơn): tùy chọn thì sang bước sau, còn lại chờ rồi báo thiếu
    }
  };

  function go(index: number, towards = 1) {
    waiting = index;
    direction = towards;
    window.clearTimeout(waitTimer);
    waitTimer = window.setTimeout(
      () => onHalt(index > 0 && !formOpen() ? 'paused' : 'missing'),
      index === 0 ? FIRST_WAIT_MS : STEP_WAIT_MS,
    );
    sync();
  }

  const observer = new MutationObserver(() => {
    frame ??= window.requestAnimationFrame(sync);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  go(0);

  return () => {
    observer.disconnect();
    window.clearTimeout(waitTimer);
    window.clearTimeout(settleTimer);
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    bubble.destroy();
  };
}
