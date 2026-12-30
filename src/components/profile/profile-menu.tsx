'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Download, FileText, LogOut, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import { Avatar } from '@/components';
import { ConfirmDelete, Tag } from '@/components-remake';
import { signOutApp, useIsIosApp } from '@/hooks';
import type { AuthUser } from '@/types';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils';
import { CARD } from './ui';

const ROOT = '/app/profile';
const ROW = 'flex min-h-12 w-full cursor-pointer items-center gap-3 px-4 text-left text-sm font-medium text-slate-600 active:bg-slate-100 md:hover:bg-slate-50';

function tenure(iso?: string | null) {
  if (!iso) return '—';
  const months = Math.max(0, Math.floor((Date.now() - new Date(`${iso}T00:00:00`).getTime()) / (30.44 * 86400000)));
  return months < 12 ? `${months} tháng` : `${Math.floor(months / 12)} năm`;
}

function RowContent({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <>
      <Icon size={18} strokeWidth={1.75} className="flex-none" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <ChevronRight size={16} className="flex-none opacity-50" aria-hidden="true" />
    </>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 px-1 text-xs font-medium text-slate-500">{title}</p>
      <div className={cn(CARD, 'divide-y divide-slate-100 overflow-hidden')}>{children}</div>
    </div>
  );
}

/** Thẻ người dùng và danh sách mục: cả màn ở điện thoại, cột trái ở máy tính */
export function ProfileMenu({ user }: { user: AuthUser }) {
  const path = usePathname();
  const isIos = useIsIosApp();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const name = user.fullName || user.username;
  const roles = user.roles ?? [];
  const stats = [
    [tenure(user.joinedAt), 'Thâm niên'],
    [String(user.positions?.length ?? 0), 'Chức vụ'],
    [String(roles.length), 'Vai trò'],
  ];

  const item = (href: string, icon: LucideIcon, label: string, also: string[] = []) => {
    const current = path === href || also.includes(path);
    // Ở địa chỉ gốc, máy tính hiện sẵn hồ sơ nên chỉ tô mục đó từ 1024px
    const onRoot = path === ROOT && also.includes(ROOT);
    return (
      <Link href={href} aria-current={current ? 'page' : undefined} className={cn(ROW, onRoot ? 'lg:bg-primary/10 lg:text-primary' : current && 'bg-primary/10 text-primary md:hover:bg-primary/10')}>
        <RowContent icon={icon} label={label} />
      </Link>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className={cn(CARD, 'p-4')}>
        <div className="flex items-center gap-3">
          <Avatar src={user.avatar ? getFileUrl(user.avatar) : undefined} name={name} className="h-14 w-14 flex-none text-lg" />
          <div className="min-w-0">
            <p className="truncate font-heading text-base font-semibold text-slate-900">{name}</p>
            <p className="truncate text-xs text-slate-500">{user.email || user.username}</p>
            {roles.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {roles.map((r) => (
                  <Tag key={r.id} tone="teal">
                    {r.name}
                  </Tag>
                ))}
              </div>
            )}
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-3 text-center">
          {stats.map(([value, label]) => (
            <div key={label} className="flex min-w-0 flex-col-reverse px-1">
              <dt className="truncate text-xs text-slate-500">{label}</dt>
              <dd className="truncate text-sm font-semibold tabular-nums text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <nav aria-label="Cài đặt cá nhân" className="flex flex-col gap-4">
        <Group title="Tài khoản">
          {item(`${ROOT}/info`, UserRound, 'Hồ sơ cá nhân', [ROOT, `${ROOT}/edit`])}
          {item(`${ROOT}/security`, ShieldCheck, 'Mật khẩu & Bảo mật')}
        </Group>
        {!isIos && <Group title="Tùy chọn">{item(`${ROOT}/install`, Download, 'Cài đặt ứng dụng')}</Group>}
        <Group title="Hỗ trợ & Phiên">
          {item('/privacy-policy', FileText, 'Chính sách bảo mật')}
          <button type="button" className={ROW} onClick={() => setConfirmingLogout(true)}>
            <RowContent icon={LogOut} label="Đăng xuất" />
          </button>
        </Group>
      </nav>

      <ConfirmDelete
        isOpen={confirmingLogout}
        title="Đăng xuất"
        confirmLabel="Đăng xuất"
        warning=""
        pending={leaving}
        onClose={() => setConfirmingLogout(false)}
        onConfirm={() => {
          setLeaving(true);
          void signOutApp();
        }}
      >
        Phiên làm việc trên thiết bị này sẽ kết thúc.
      </ConfirmDelete>
    </div>
  );
}
