'use client';

import { useState } from 'react';
import { Copy, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import type { CreatedAccount } from '@/types';
import { cn } from '@/utils/cn';
import { copyText } from '@/utils/copy-text';

interface AccountCredentialsProps {
  account: CreatedAccount;
  /** `glass`: đặt trên thẻ kính tối của trang tài khoản. */
  tone?: 'light' | 'glass';
}

const ICON_BUTTON = 'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg opacity-70 hover:opacity-100';

/** Mã doanh nghiệp, tên đăng nhập, mật khẩu kèm nút sao chép. */
export function AccountCredentials({ account, tone = 'light' }: AccountCredentialsProps) {
  const [showPassword, setShowPassword] = useState(false);
  const rows = [
    { key: 'code', label: 'Mã doanh nghiệp', value: account.code },
    { key: 'username', label: 'Tên đăng nhập', value: account.username },
    { key: 'password', label: 'Mật khẩu', value: account.password },
  ];

  const handleCopy = async (label: string, value: string) => {
    if (await copyText(value)) toast.success(`Đã sao chép ${label.toLowerCase()}`);
    else toast.error('Không sao chép được, hãy chép tay');
  };

  return (
    <dl
      className={cn(
        'divide-y rounded-xl border px-3 text-left',
        tone === 'glass'
          ? 'divide-white/15 border-white/25 bg-white/10 text-white'
          : 'divide-slate-200 border-slate-200 bg-slate-50 text-slate-900',
      )}
    >
      {rows.map((row) => (
        <div key={row.key} className="flex items-center gap-1 py-1">
          <div className="min-w-0 flex-1">
            <dt className="text-xs opacity-70">{row.label}</dt>
            <dd className="break-all font-mono text-sm font-bold">
              {row.key === 'password' && !showPassword ? '••••••••' : row.value}
            </dd>
          </div>
          {row.key === 'password' && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className={ICON_BUTTON}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => handleCopy(row.label, row.value)}
            aria-label={`Sao chép ${row.label.toLowerCase()}`}
            className={ICON_BUTTON}
          >
            <Copy className="h-4 w-4" />
          </button>
        </div>
      ))}
    </dl>
  );
}
