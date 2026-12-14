'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { HIGHLIGHT_PARAM, pickByHighlightType } from '@/utils/highlight-row';

/**
 * Mỗi khi `?highlight=` đổi (cả lúc đang ở sẵn trang) thì chuyển tới tab chứa loại bản ghi đó; sau đó người dùng
 * đổi tab tự do. Component gọi hook phải nằm trong `<Suspense>` (useSearchParams).
 */
export function useHighlightTab<T>(byType: Record<string, T>, selectTab: (tab: T) => void) {
  const key = useSearchParams().get(HIGHLIGHT_PARAM);
  const [seen, setSeen] = useState<string | null>(null);

  // Cập nhật ngay khi render (không qua effect)
  if (key !== seen) {
    setSeen(key);
    const tab = pickByHighlightType(key, byType);
    if (tab !== undefined) selectTab(tab);
  }
}
