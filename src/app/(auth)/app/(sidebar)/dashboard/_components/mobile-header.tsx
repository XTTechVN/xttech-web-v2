'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { BriefcaseBusiness, CalendarDays, Check, RotateCw } from 'lucide-react';
import { useAuthStore } from '@/stores';
import { cn, getFileUrl } from '@/utils';
import { getUser } from '@/actions/user';
import {
  GREETING_PERIODS,
  REFRESH_DONE_VISIBLE_MS,
  REFRESH_MIN_SPIN_MS,
  type GreetingPeriodKey,
} from '../_constants/mobile-header.constants';

interface MobileHeaderProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

type RefreshStatus = 'idle' | 'busy' | 'done';

const getPeriodKey = (hour: number): GreetingPeriodKey => {
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
};

export const MobileHeader: React.FC<MobileHeaderProps> = ({ onRefresh, isRefreshing }) => {
  const user = useAuthStore((state) => state.user);
  // Ảnh lỗi (tệp mất, mạng chập chờn) thì rơi về chữ cái đầu thay vì hiện khung ảnh vỡ
  const [failedAvatar, setFailedAvatar] = useState<string | null>(null);
  const [status, setStatus] = useState<RefreshStatus>('idle');
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
    },
    [],
  );

  const now = new Date();
  const period = GREETING_PERIODS[getPeriodKey(now.getHours())];
  const PeriodIcon = period.icon;

  // Định dạng ngày hiện tại tiếng Việt
  const todayStr = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).format(now);

  const displayName = user?.fullName || user?.username || 'Bạn';
  const roleName = user?.positions?.[0]?.name || user?.roles?.[0]?.name || 'Nhân sự';
  const avatarUrl = user?.avatar
    ? `${getFileUrl(user.avatar)}${user.updatedAt ? `?v=${encodeURIComponent(user.updatedAt)}` : ''}`
    : null;
  const showAvatarImage = Boolean(avatarUrl) && failedAvatar !== avatarUrl;

  const spinning = status === 'busy' || Boolean(isRefreshing);
  const showDone = status === 'done' && !spinning;

  const handleRefresh = async () => {
    if (spinning) return;
    if (doneTimer.current) clearTimeout(doneTimer.current);
    setStatus('busy');
    // Quay tối thiểu một nhịp để người dùng thấy phản hồi dù mạng nhanh
    const minSpin = new Promise((resolve) => setTimeout(resolve, REFRESH_MIN_SPIN_MS));
    if (user?.id) {
      try {
        const latestUser = await getUser(user.id);
        if (latestUser) {
          // Chỉ làm mới hồ sơ hiển thị. Không ghi đè roles/positions: kiểu từ API (`string[]`) khác kiểu trong store (`Position[]`).
          // API trả avatar `null` khi chưa có ảnh, store chỉ nhận `undefined`.
          useAuthStore.getState().updateUser({
            fullName: latestUser.fullName,
            phoneNumber: latestUser.phoneNumber,
            avatar: latestUser.avatar ?? undefined,
            gender: latestUser.gender,
            birthday: latestUser.birthday,
            address: latestUser.address,
            updatedAt: latestUser.updatedAt,
          });
        }
      } catch {
        // Bỏ qua lỗi nền nếu có
      }
    }
    onRefresh?.();
    await minSpin;
    setStatus('done');
    doneTimer.current = setTimeout(() => setStatus('idle'), REFRESH_DONE_VISIBLE_MS);
  };

  return (
    <div className="relative overflow-hidden rounded-block border border-slate-200/70 bg-white p-4 shadow-xs animate-rm-rise">
      {/* Nền: hai quầng sáng gradient teal → lục ở góc, chỉ để trang trí */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 -right-16 size-60 rounded-full bg-linear-to-br from-primary/30 via-emerald-300/25 to-transparent blur-2xl" />
        <div className="absolute -bottom-24 -left-12 size-52 rounded-full bg-emerald-200/30 blur-3xl" />
      </div>

      <div className="relative flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-4">
            {/* Avatar bo góc (squircle): ô chữ cái chuyển sắc teal có lớp sáng bóng phía trên, bóng đổ ngả màu teal;
                chấm "đang hoạt động" nhỏ trong viền trắng, nhấp nháy nhẹ */}
            <div className="relative shrink-0">
              <div className="relative flex size-14 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 shadow-[0_8px_18px_-6px_rgba(4,88,99,0.55)] ring-1 ring-primary/10">
                {showAvatarImage && avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={displayName}
                    fill
                    sizes="56px"
                    className="object-cover"
                    onError={() => setFailedAvatar(avatarUrl)}
                  />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-teal-500 via-teal-700 to-primary text-[22px] font-bold text-white ring-1 ring-white/25 ring-inset">
                    <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-white/25 to-transparent" />
                    <span className="relative">{displayName.charAt(0).toUpperCase()}</span>
                  </span>
                )}
              </div>
              {/* Tâm chấm đặt đúng trên cung bo góc (45°) của avatar nên vòng trắng cắt đều hai phía; không dùng nền trắng riêng (chìm trên nền sáng, lệch) */}
              <span className="absolute -right-1 -bottom-1 size-3 rounded-full bg-emerald-500 ring-3 ring-white">
                <span className="absolute inset-0 rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
              </span>
            </div>

            <div className="flex min-w-0 flex-col items-start gap-1">
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
                  period.chip,
                )}
              >
                <PeriodIcon size={12} strokeWidth={2.25} />
                {period.label}
              </span>
              <h1 className="line-clamp-1 text-[17px] leading-tight font-bold tracking-tight text-slate-900">
                {displayName}
              </h1>
              <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                <BriefcaseBusiness size={11} className="shrink-0" />
                <span className="line-clamp-1">{roleName}</span>
              </span>
            </div>
          </div>

          {/* Nút làm mới: chờ → quay khi đang tải → dấu tích xanh ngắn khi xong */}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={spinning}
            aria-label={spinning ? 'Đang làm mới dữ liệu' : 'Làm mới dữ liệu'}
            aria-busy={spinning}
            className={cn(
              // Nút bo góc kính mờ cùng ngôn ngữ với avatar; vùng chạm mở rộng ra 44px bằng ::after
              'relative flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl ring-1 backdrop-blur-sm transition-[background-color,color,box-shadow,transform] duration-200 after:absolute after:-inset-0.5 after:content-[""] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-95 disabled:cursor-default',
              showDone
                ? 'bg-emerald-50/90 text-emerald-600 ring-emerald-300/60 shadow-[0_2px_10px_-3px_rgba(16,185,129,0.4)]'
                : spinning
                  ? 'bg-white/90 text-primary ring-primary/35 shadow-[0_2px_10px_-3px_rgba(4,88,99,0.35)]'
                  : 'bg-white/70 text-primary ring-primary/15 shadow-[0_2px_10px_-3px_rgba(4,88,99,0.35)] md:hover:bg-white/90 md:hover:ring-primary/30',
            )}
          >
            {showDone ? (
              <Check key="done" size={19} strokeWidth={2.25} className="motion-safe:animate-rm-rise" />
            ) : (
              <RotateCw
                key="sync"
                size={18}
                strokeWidth={1.75}
                className={cn(spinning && 'motion-safe:animate-spin motion-safe:[animation-duration:0.9s]')}
              />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 border-t border-slate-200/70 pt-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <CalendarDays size={14} />
          </span>
          <span className="text-xs font-medium text-slate-600 capitalize">{todayStr}</span>
        </div>
      </div>
    </div>
  );
};

export default MobileHeader;
