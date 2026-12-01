'use client';

import { useCallback } from 'react';
import { useSearchParams } from 'next/navigation';

const VIEW_PARAM = 'view';

/**
 * Tab con của trang tài chính nằm trên URL (`?view=`): link tới được tab con, F5 giữ nguyên.
 * Giá trị lạ về mặc định; chọn tab mặc định thì bỏ param.
 */
export function useFinanceSubTab<K extends string>(
  keys: readonly K[],
  fallback: K,
): [K, (next: K) => void] {
  const raw = useSearchParams().get(VIEW_PARAM);
  const subTab = keys.find((key) => key === raw) ?? fallback;

  const setSubTab = useCallback(
    (next: K) => {
      const url = new URL(window.location.href);
      if (next === fallback) url.searchParams.delete(VIEW_PARAM);
      else url.searchParams.set(VIEW_PARAM, next);
      // State phải là null: truyền `history.state` thì Next không đồng bộ `useSearchParams`
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    },
    [fallback],
  );

  return [subTab, setSubTab];
}
