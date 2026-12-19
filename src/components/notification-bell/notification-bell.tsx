'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { getUnreadNotificationCount, markAllNotificationsRead } from '@/actions/notification';
import { Button, Drawer, DrawerBody, DrawerHeader, IconAction } from '@/components-remake';
import { closeLayerThenGo } from '@/components-remake/layers';
import { useMediaQuery } from '@/hooks';
import { useAuthStore } from '@/stores';
import type { AppNotification } from '@/types';
import { showErrorToast } from '@/utils/error';
import { NOTIFICATION_KEYS, readNotification, refreshNotifications, toAppPath } from '@/utils/notification';
import { NotificationList } from './notification-list';

const TITLE = 'Thông báo';

// Chuông trên thanh đầu: số chưa đọc; desktop mở hộp thả xuống, điện thoại mở drawer
export function NotificationBell() {
  const userId = useAuthStore((s) => s.user?.id) ?? '';
  const router = useRouter();
  const isMobile = useMediaQuery({ breakpoint: '767px' });
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Hỏi mỗi 60 giây và khi quay lại app; push tới lúc đang mở app thì use-push-notifications làm mới ngay
  const { data: unread = 0 } = useQuery({
    queryKey: NOTIFICATION_KEYS.unread(userId),
    queryFn: getUnreadNotificationCount,
    enabled: !!userId,
    staleTime: 0,
    refetchInterval: 60_000,
    refetchOnWindowFocus: 'always',
  });

  const readAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: refreshNotifications,
    onError: (e) => showErrorToast(e, 'Không đánh dấu được thông báo'),
  });

  // Hộp thả xuống: đóng khi bấm ra ngoài hoặc nhấn Esc (drawer trên điện thoại tự lo)
  useEffect(() => {
    if (!open || isMobile) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    // Đưa focus vào hộp để đi tiếp bằng bàn phím; Esc trả focus về nút chuông
    panelRef.current?.focus();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, isMobile]);

  const openNotification = (n: AppNotification) => {
    if (!n.readAt) readNotification(n.id);
    const path = toAppPath(n.url);
    if (!path) return setOpen(false);
    // Chỉ drawer trên điện thoại mới giữ một mục lịch sử (`xtLayer`); hộp thả xuống trên desktop không dùng `pushLayer`,
    // nên nếu `history.state` còn dấu `xtLayer` cũ mà chờ `popstate` sẽ kẹt và không chuyển trang.
    if (isMobile) closeLayerThenGo(() => setOpen(false), () => router.push(path));
    else {
      setOpen(false);
      router.push(path);
    }
  };

  const toggle = () => {
    if (!open) refreshNotifications();
    setOpen((v) => !v);
  };

  const readAllAction = (
    <IconAction
      label="Đánh dấu đã đọc tất cả"
      disabled={unread === 0 || readAll.isPending}
      className="disabled:cursor-default disabled:opacity-40"
      onClick={() => readAll.mutate()}
    >
      <CheckCheck size={18} />
    </IconAction>
  );

  return (
    <div ref={ref} className="relative flex-none">
      <button
        ref={buttonRef}
        type="button"
        aria-label={unread > 0 ? `${TITLE}, ${unread} chưa đọc` : TITLE}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={TITLE}
        onClick={toggle}
        className="relative flex size-9 cursor-pointer items-center justify-center rounded-control text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white tabular-nums ring-2 ring-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && !isMobile && (
        <div ref={panelRef} tabIndex={-1} role="dialog" aria-label={TITLE} className="outline-none absolute right-0 top-full z-50 mt-2 w-100 overflow-hidden rounded-block border border-slate-200/80 bg-white shadow-xl shadow-slate-900/10">
          <div className="flex min-h-12 items-center gap-2 border-b border-slate-100 py-1.5 pl-4 pr-2">
            <p className="font-heading text-[15px] font-semibold text-slate-900">{TITLE}</p>
            {unread > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary">{unread} mới</span>
            )}
            {unread > 0 && (
              <Button variant="ghost" icon={<CheckCheck size={16} />} className="ml-auto text-primary" loading={readAll.isPending} onClick={() => readAll.mutate()}>
                Đọc tất cả
              </Button>
            )}
          </div>
          <div className="max-h-[min(70vh,34rem)] overflow-y-auto overscroll-contain [scrollbar-width:thin]">
            <NotificationList userId={userId} onOpen={openNotification} />
          </div>
        </div>
      )}

      <Drawer isOpen={open && !!isMobile} onClose={() => setOpen(false)} label={TITLE}>
        <DrawerHeader compact title={TITLE} onClose={() => setOpen(false)} actions={readAllAction} />
        <DrawerBody>
          <div className="-mx-4">
            <NotificationList userId={userId} onOpen={openNotification} />
          </div>
        </DrawerBody>
      </Drawer>
    </div>
  );
}
