import { useEffect, useState } from 'react';

type Box = { height: number; top: number } | null;

/** Thời gian trượt khi bàn phím mở/đóng (ms); layout dùng cùng số này cho CSS transition */
export const KEYBOARD_SLIDE_MS = 260;

/**
 * Khung nhìn thật sự đang thấy được (đã trừ bàn phím ảo). Trên iOS bàn phím không co trang mà đẩy trang lên,
 * nên phải đo `visualViewport` rồi tự co khung chat lại để thanh tên, tin nhắn và ô nhập đều còn trong tầm nhìn.
 * Trả null khi không có bàn phím (hoặc trình duyệt không hỗ trợ) để khung quay về 100dvh, tránh kẹt kích thước cũ
 * sau khi tắt bàn phím.
 */
export function useVisualViewport(): { box: Box; sliding: boolean } {
  const [box, setBox] = useState<Box>(null);
  // Đúng lúc bàn phím mở/đóng thì cho khung trượt êm; các lần đo sau (iOS cuộn theo ngón tay) phải bám ngay, không trễ
  const [sliding, setSliding] = useState(false);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    let frame = 0;
    let wasOpen = false;
    let slideTimer = 0;
    const measure = () => {
      frame = 0;
      const keyboardOpen = window.innerHeight - vv.height > 80;
      if (keyboardOpen !== wasOpen) {
        wasOpen = keyboardOpen;
        setSliding(true);
        window.clearTimeout(slideTimer);
        slideTimer = window.setTimeout(() => setSliding(false), KEYBOARD_SLIDE_MS + 60);
      }
      if (!keyboardOpen) {
        // Bàn phím đã đóng: trả khung về mặc định và đưa trang về đầu nếu iOS để lại độ lệch
        if (window.scrollY !== 0) window.scrollTo(0, 0);
        setBox((prev) => (prev === null ? prev : null));
        return;
      }
      const next = { height: Math.round(vv.height), top: Math.round(vv.offsetTop) };
      setBox((prev) => (prev && prev.height === next.height && prev.top === next.top ? prev : next));
    };
    // Gộp các sự kiện resize/scroll dồn dập của iOS vào một lần đo mỗi khung hình, tránh giật
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    // iOS đôi khi không bắn resize khi bàn phím đóng xong; đo lại sau khi mất focus
    const onFocusOut = () => {
      schedule();
      window.setTimeout(schedule, 150);
      window.setTimeout(schedule, 400);
    };
    measure();
    vv.addEventListener('resize', schedule);
    vv.addEventListener('scroll', schedule);
    window.addEventListener('focusout', onFocusOut);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.clearTimeout(slideTimer);
      vv.removeEventListener('resize', schedule);
      vv.removeEventListener('scroll', schedule);
      window.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  return { box, sliding };
}
