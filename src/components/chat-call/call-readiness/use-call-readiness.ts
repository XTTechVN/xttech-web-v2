'use client';

import { useCallback, useEffect, useState } from 'react';
import type { CallReadiness } from '@/types';
import { NativeCall } from '@/utils/native-call';
import { PROMPTED_KEY, READINESS_ITEMS } from './call-readiness.constants';

const alreadyPrompted = (): boolean => {
  try {
    return localStorage.getItem(PROMPTED_KEY) === '1';
  } catch {
    return false;
  }
};

const rememberPrompted = () => {
  try {
    localStorage.setItem(PROMPTED_KEY, '1');
  } catch {
    // Không lưu được: chỉ có thể nhắc lại lần sau
  }
};

/**
 * Trạng thái quyền nhận cuộc gọi trên app Android (web, iOS, APK cũ: không có). Đọc lại khi app trở lại phía trước.
 * Thiếu quyền bắt buộc thì tự mở Drawer MỘT lần; `open` là `null` khi không áp dụng.
 */
export function useCallReadiness(enabled: boolean) {
  const [readiness, setReadiness] = useState<CallReadiness | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const refresh = useCallback(async (isActive: () => boolean = () => true) => {
    const next = await NativeCall.getCallReadiness();
    if (!next || !isActive()) return;
    setReadiness(next);
    if (!alreadyPrompted() && READINESS_ITEMS.some((item) => item.required && !next[item.key])) {
      rememberPrompted();
      setIsOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let remove: (() => void) | null = null;
    const sync = () => void refresh(() => active);
    sync();
    void NativeCall.onAppResume(sync).then((unsubscribe) => {
      if (active) remove = unsubscribe;
      else unsubscribe();
    });
    return () => {
      active = false;
      remove?.();
      setIsOpen(false);
    };
  }, [enabled, refresh]);

  const open = useCallback(() => {
    setIsOpen(true);
    void refresh();
  }, [refresh]);
  const close = useCallback(() => setIsOpen(false), []);

  const available = enabled && readiness !== null;

  return {
    readiness: available ? readiness : null,
    isOpen,
    open: available ? open : null,
    close,
  };
}
