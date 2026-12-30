// Chuyển con trỏ giữa các ô nhập. Bảng và thẻ mobile cùng nằm trong DOM (một cái ẩn bằng CSS) nên chỉ lấy ô đang hiển thị.
const shownInputs = (selector: string) =>
  Array.from(document.querySelectorAll<HTMLInputElement>(selector)).filter((el) => !el.disabled && el.getClientRects().length > 0);

export function focusInput(input: HTMLInputElement | undefined) {
  if (!input) return;
  input.focus({ preventScroll: true });
  input.select();
  // Cuộn riêng để `scroll-margin` chừa chỗ cho thanh ghim đỉnh và đáy
  input.scrollIntoView({ block: 'nearest' });
}

export function focusSiblingCount(current: HTMLInputElement, step: 1 | -1) {
  const inputs = shownInputs('input[data-count-input]');
  focusInput(inputs[inputs.indexOf(current) + step]);
}

export const focusFirstProblem = () => focusInput(shownInputs('input[data-problem]')[0]);
