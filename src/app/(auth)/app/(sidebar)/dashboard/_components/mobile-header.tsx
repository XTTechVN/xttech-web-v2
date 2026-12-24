'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BriefcaseBusiness, Check, RotateCw } from 'lucide-react';
import { useCan, useTodayPunch } from '@/hooks';
import { useAuthStore } from '@/stores';
import type { MyAttendanceToday } from '@/types';
import { cn, getFileUrl, lateText } from '@/utils';
import { getUser } from '@/actions/user';
import { REFRESH_DONE_VISIBLE_MS, REFRESH_MIN_SPIN_MS } from '../_constants/mobile-header.constants';

interface MobileHeaderProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
  attendance?: MyAttendanceToday;
}

type RefreshStatus = 'idle' | 'busy' | 'done';

export const MobileHeader: React.FC<MobileHeaderProps> = ({ onRefresh, isRefreshing, attendance }) => {
  const { can } = useCan();
  // Cùng nguồn với nút chấm công ở cụm lối tắt dưới đáy
  const { record, isCheckedIn, isCheckedOut } = useTodayPunch(attendance);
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

  const todayStr = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' }).format(new Date());
  // Chỉ hiện khung giờ khi có ca cố định
  const shiftTime =
    attendance?.workShiftStart && attendance?.workShiftEnd ? `${attendance.workShiftStart.slice(0, 5)} - ${attendance.workShiftEnd.slice(0, 5)}` : null;
  const late = record ? lateText(record) : null;

  const displayName = user?.fullName || user?.username || 'Bạn';
  const avatarUrl = user?.avatar
    ? `${getFileUrl(user.avatar)}${user.updatedAt ? `?v=${encodeURIComponent(user.updatedAt)}` : ''}`
    : null;
  const roleName = user?.positions?.[0]?.name || user?.roles?.[0]?.name || 'Nhân sự';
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

  const times = (
    <>
      <span className="flex flex-col gap-0.5">
        <span className="text-[11px] font-medium tracking-wider text-white/70 uppercase">Giờ vào</span>
        {isCheckedIn ? (
          <span className="font-mono text-lg leading-6 font-medium text-white tabular-nums">{record?.checkIn?.slice(0, 5)}</span>
        ) : (
          <span className="flex items-center gap-1.5 text-sm leading-6 font-medium text-amber-200">
            <span aria-hidden className="size-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgb(252_211_77/0.9)]" />
            Chưa vào ca
          </span>
        )}
        {late && <span className="text-xs text-amber-200">{late}</span>}
      </span>
      <span className="flex flex-col gap-0.5 border-l border-white/10 pl-4">
        <span className="text-[11px] font-medium tracking-wider text-white/70 uppercase">Giờ ra</span>
        <span className="font-mono text-lg leading-6 font-medium text-white tabular-nums">{isCheckedOut ? record?.checkOut?.slice(0, 5) : '--:--'}</span>
      </span>
    </>
  );
  const timesClass = 'grid grid-cols-2 gap-3 border-t border-white/10 pt-3';

  return (
    <div className="relative overflow-hidden rounded-2xl bg-[radial-gradient(120%_140%_at_100%_0%,#1f9a9c_0%,#0e7a82_45%,#08626d_100%)] p-4 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(4_88_99/0.2),0_12px_24px_-12px_rgb(4_88_99/0.45)] ring-1 ring-black/5 animate-rm-rise">
      {/* Vân vòng tròn đồng tâm rất mờ ở góc, chỉ để trang trí */}
      <svg aria-hidden viewBox="0 0 200 200" className="pointer-events-none absolute -top-24 -right-20 size-64 fill-none stroke-white/[0.07]">
        <circle cx="100" cy="100" r="40" />
        <circle cx="100" cy="100" r="60" />
        <circle cx="100" cy="100" r="80" />
        <circle cx="100" cy="100" r="99" />
      </svg>

      <div className="relative flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {/* Avatar bo góc (squircle): ô chữ cái chuyển sắc teal có lớp sáng bóng phía trên, bóng đổ ngả màu teal;
                chấm "đang hoạt động" nhỏ trong viền trắng, nhấp nháy nhẹ */}
            <div className="relative shrink-0">
              <div className="relative flex size-12 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 shadow-[0_8px_18px_-6px_rgb(0_0_0/0.45)] ring-1 ring-white/30">
                {showAvatarImage && avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={displayName}
                    fill
                    sizes="48px"
                    className="object-cover"
                    onError={() => setFailedAvatar(avatarUrl)}
                  />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-teal-500 via-teal-700 to-primary text-lg font-bold text-white ring-1 ring-white/25 ring-inset">
                    <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-white/25 to-transparent" />
                    <span className="relative">{displayName.charAt(0).toUpperCase()}</span>
                  </span>
                )}
              </div>
              {/* Tâm chấm đặt đúng trên cung bo góc (45°) của avatar nên vòng trắng cắt đều hai phía; không dùng nền trắng riêng (chìm trên nền sáng, lệch) */}
              <span className="absolute -right-1 -bottom-1 size-3 rounded-full bg-emerald-400 ring-2 ring-[#0e7a82]">
                <span className="absolute inset-0 rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-0.5">
              <h1 className="line-clamp-1 text-[17px] leading-tight font-semibold tracking-tight text-white">{displayName}</h1>
              <span className="inline-flex max-w-full items-center gap-1 self-start rounded-full border border-white/15 bg-white/[0.07] px-2 py-0.5 text-[11px] font-medium tracking-wide text-white/90">
                <BriefcaseBusiness size={11} className="shrink-0" />
                <span className="truncate">{roleName}</span>
              </span>
              <span className="truncate text-xs text-white/75 first-letter:uppercase">
                {todayStr}
                {shiftTime && ` · Ca ${shiftTime}`}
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
              'relative flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl ring-1 backdrop-blur-sm transition-[background-color,color,box-shadow,transform] duration-200 after:absolute after:-inset-0.5 after:content-[""] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95 disabled:cursor-default',
              showDone
                ? 'bg-white text-emerald-600 ring-white'
                : 'bg-white/[0.07] text-white/90 ring-white/15 md:hover:bg-white/15',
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

        {can('attendance:read') ? (
          <Link href="/app/attendances" aria-label="Xem bảng công hôm nay" className={cn(timesClass, 'active:opacity-70')}>
            {times}
          </Link>
        ) : (
          <div className={timesClass}>{times}</div>
        )}
      </div>
    </div>
  );
};

export default MobileHeader;
