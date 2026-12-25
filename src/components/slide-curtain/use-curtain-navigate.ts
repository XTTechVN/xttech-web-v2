'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useMeStore } from '@/stores';
import { useSlideCurtain } from '@/stores/useSlideCurtainStore';

const isWorkspace = (path: string) => /^\/(app|platform)(\/|$)/.test(path);

// Đã rời trang cũ; vào khu làm việc thì chờ thêm quyền từ /me để mở màn không lộ vòng xoay
const hasArrived = (from: string) => {
  const path = window.location.pathname;
  if (path === from) return false;
  return !isWorkspace(path) || ['ready', 'error'].includes(useMeStore.getState().status);
};

/** Chuyển trang nội bộ dưới màn che. `replace`: không lưu trang cũ vào lịch sử trình duyệt. */
export const useCurtainNavigate = () => {
  const router = useRouter();
  const { isTransitioning, triggerTransition } = useSlideCurtain();

  const navigate = useCallback(
    async (href: string, { replace = false } = {}) => {
      // Đang chạy dở (bấm hai lần) thì bỏ qua, không để rơi xuống nhánh tải lại trang bên dưới
      if (isTransitioning) return;
      const from = window.location.pathname;
      await triggerTransition(() => (replace ? router.replace(href) : router.push(href)), () => hasArrived(from));
      // Chuyển trang nội bộ không thành (mất mạng, bản deploy mới): tải lại hẳn
      if (window.location.pathname === from) window.location.assign(href);
    },
    [isTransitioning, router, triggerTransition],
  );

  return { isTransitioning, navigate };
};
