'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Drawer } from '@/components-remake';
import { afterLayerBack, closeLayerThenGo } from '@/components-remake/layers';
import { BUSINESS_INFO_TEXT as TEXT, ORG_INFO_SNOOZE_KEY } from '@/config/organization-profile';
import { signOutApp } from '@/hooks/sign-out-app';
import { useCan } from '@/hooks/use-can';
import { useAttendanceGateStore } from '@/stores/useAttendanceGateStore';
import { useMeStore } from '@/stores/useMeStore';
import { useModuleTourStore } from '@/stores/useModuleTourStore';
import { BusinessInfoForm } from './business-info-form';

const readSnooze = (userId: string) => {
  try {
    return localStorage.getItem(`${ORG_INFO_SNOOZE_KEY}:${userId}`);
  } catch {
    return null;
  }
};

const writeSnooze = (userId: string, requiredAt: string) => {
  try {
    localStorage.setItem(`${ORG_INFO_SNOOZE_KEY}:${userId}`, requiredAt);
  } catch {
    /* không lưu được thì còn cờ trong bộ nhớ */
  }
};

/**
 * Mount một lần ở layout khu vực đã đăng nhập. Backend quyết định có nhắc (`remind`) hay bắt buộc (`required`)
 * bổ sung thông tin doanh nghiệp; ở đây chỉ chọn thời điểm mở để không chồng lên chấm công, lớp chào mừng, tour.
 */
export function BusinessInfoGate() {
  const pathname = usePathname();
  const { can, me } = useCan();
  const userId = me?.user.id;
  const prompt = me?.businessInfoPrompt;
  const canUpdate = can('org_profile:update');

  const resolvedKey = useMeStore((s) => s.businessInfoResolvedKey);
  const skippedFor = useMeStore((s) => s.businessInfoSkippedFor);
  const snoozedKey = useMeStore((s) => s.businessInfoSnoozedKey);
  const welcomeDismissedFor = useMeStore((s) => s.trialWelcomeDismissedFor);
  const tourUserId = useModuleTourStore((s) => s.userId);
  const manualOpen = useAttendanceGateStore((s) => s.manualOpen);
  const attendance = useAttendanceGateStore((s) => s.attendance);
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const snoozed =
    !!userId &&
    prompt?.stage === 'remind' &&
    (snoozedKey === `${userId}:${prompt.requiredAt}` || readSnooze(userId) === prompt.requiredAt);
  const wanted =
    !!userId && !!prompt && canUpdate && can('org_profile:read') && resolvedKey !== userId && skippedFor !== userId && !snoozed && !leaving;

  // Chấm công, lớp chào mừng và tour chỉ có ở các trang dùng thanh bên (/app/...); /chat không phải đợi
  const inSidebarLayout = pathname.startsWith('/app/');
  const blocked =
    manualOpen ||
    (inSidebarLayout &&
      (attendance !== 'clear' || (!!me?.trialWelcome && welcomeDismissedFor !== userId) || tourUserId === userId));

  // Hết lý do hiện thì quên lần mở trước: lần sau phải đợi lại các lớp khác
  if (!wanted && openedFor !== null) setOpenedFor(null);
  const isOpen = wanted && openedFor === userId;

  useEffect(() => {
    if (!wanted || blocked || isOpen) return;
    let cancelled = false;
    // Lớp vừa đóng còn đang lùi lịch sử: chờ lùi xong mới mở, nếu không popup bị chính lần lùi đó đóng
    const timer = setTimeout(() => {
      afterLayerBack(() => {
        if (!cancelled) setOpenedFor(userId ?? null);
      });
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [wanted, blocked, isOpen, userId]);

  useEffect(() => {
    if (!isOpen) return;
    const { setBusinessGateOpen } = useAttendanceGateStore.getState();
    setBusinessGateOpen(true);
    return () => afterLayerBack(() => setBusinessGateOpen(false));
  }, [isOpen]);

  // Trang mở lâu: hỏi lại /me khi quay lại để lên đúng mức nhắc, không đặt hẹn giờ
  useEffect(() => {
    if (!canUpdate) return;
    const reload = () => {
      if (document.visibilityState === 'visible') void useMeStore.getState().load();
    };
    window.addEventListener('focus', reload);
    document.addEventListener('visibilitychange', reload);
    return () => {
      window.removeEventListener('focus', reload);
      document.removeEventListener('visibilitychange', reload);
    };
  }, [canUpdate]);

  const snooze = useCallback(() => {
    if (!userId || !prompt) return;
    writeSnooze(userId, prompt.requiredAt);
    useMeStore.getState().snoozeBusinessInfo(`${userId}:${prompt.requiredAt}`);
  }, [userId, prompt]);

  // Đóng popup và chờ lịch sử lùi xong rồi mới đăng xuất: lùi sau lệnh chuyển trang sẽ hủy lần chuyển đó
  const signOut = () => closeLayerThenGo(() => setLeaving(true), () => void signOutApp());

  const stage = prompt?.stage ?? 'remind';

  return (
    <Drawer
      isOpen={isOpen}
      onClose={stage === 'remind' ? snooze : () => undefined}
      label={TEXT.title}
      containerClassName="z-[60]"
      trapKeys
    >
      <BusinessInfoForm
        stage={stage}
        onSnooze={snooze}
        onSignOut={signOut}
        onSkip={() => userId && useMeStore.getState().skipBusinessInfo(userId)}
        onSaved={() => userId && useMeStore.getState().resolveBusinessInfo(userId)}
      />
    </Drawer>
  );
}
