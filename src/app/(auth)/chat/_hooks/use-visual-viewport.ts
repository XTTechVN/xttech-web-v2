import { useEffect, useState } from 'react';
import { NativeKeyboard } from '@/utils/native-keyboard';

type Box = { height: number; top: number } | null;

/**
 * Khung nhìn thật sự đang thấy được (đã trừ bàn phím ảo). Trên iOS bàn phím không co trang mà đẩy trang lên,
 * nên phải đo `visualViewport` rồi tự co khung chat lại để thanh tên, tin nhắn và ô nhập đều còn trong tầm nhìn.
 * Trả null khi không có bàn phím (hoặc trình duyệt không hỗ trợ) để khung quay về 100dvh, tránh kẹt kích thước cũ
 * sau khi tắt bàn phím.
 * App iPhone có plugin bàn phím thì không đo ở đây (xem `useNativeKeyboard`).
 */
export function useVisualViewport(): Box {
  const [box, setBox] = useState<Box>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv || NativeKeyboard.isSupported()) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const keyboardOpen = window.innerHeight - vv.height > 80;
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
      vv.removeEventListener('resize', schedule);
      vv.removeEventListener('scroll', schedule);
      window.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  return box;
}
