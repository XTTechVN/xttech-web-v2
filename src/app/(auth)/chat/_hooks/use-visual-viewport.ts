import { useEffect, useState } from 'react';

type Box = { height: number; top: number } | null;

/**
 * Khung nhìn thật sự đang thấy được (đã trừ bàn phím ảo). Trên iOS bàn phím không co trang mà đẩy trang lên,
 * nên phải đo `visualViewport` rồi tự co khung chat lại để thanh tên, tin nhắn và ô nhập đều còn trong tầm nhìn.
 * Trả null khi trình duyệt không hỗ trợ (dùng 100dvh như cũ).
 */
export function useVisualViewport(): Box {
  const [box, setBox] = useState<Box>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      // iOS cuộn trang khi bật bàn phím; kéo về đầu để khung cố định không lệch
      if (window.scrollY !== 0) window.scrollTo(0, 0);
      setBox({ height: Math.round(vv.height), top: Math.round(vv.offsetTop) });
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  return box;
}
