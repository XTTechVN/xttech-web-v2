import { useState } from 'react';
import type { Door } from '@/types';

/**
 * Studio có thay đổi chưa lưu hay không. Lúc mới mở, Studio còn tự chuẩn hóa/điền mặc định,
 * nên mốc so sánh chỉ được chụp ở lần người dùng chạm vào đầu tiên (trước khi thao tác đó đổi state).
 * Đổi `door` giữa phiên (áp mẫu cửa khác) cũng là thay đổi chưa lưu.
 */
export function useStudioDirty(isOpen: boolean, door: Door | null | undefined, design: unknown) {
  const [session, setSession] = useState<{ door: Door; baseline: string | null } | null>(null);

  if (!isOpen && session) setSession(null);
  else if (isOpen && door && !session) setSession({ door, baseline: null });

  const signature = JSON.stringify(design);
  const isDirty = Boolean(
    session && (door !== session.door || (session.baseline !== null && session.baseline !== signature)),
  );
  const markInteraction = () => {
    if (session && session.baseline === null) setSession({ ...session, baseline: signature });
  };

  return { isDirty, markInteraction };
}
