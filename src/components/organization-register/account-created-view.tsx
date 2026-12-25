'use client';

import { CheckCircle2 } from 'lucide-react';
import { CurtainLink } from '@/components/slide-curtain';
import type { CreatedAccount } from '@/types';
import { saveLastOrg } from '@/utils/last-org';
import { AccountCredentials } from './account-credentials';

interface AccountCreatedViewProps {
  account: CreatedAccount;
  /** Nút phụ để đóng màn này (vd quay về trang chính). */
  onClose?: () => void;
}

/** Màn đăng ký thành công của các form CTA (nền sáng). */
export function AccountCreatedView({ account, onClose }: AccountCreatedViewProps) {
  return (
    <div className="space-y-4 py-4 text-center text-slate-800">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <CheckCircle2 className="h-8 w-8" />
      </div>
      <div className="space-y-1">
        <h4 className="text-xl font-black tracking-tight text-slate-900">Đăng ký tài khoản thành công!</h4>
        <p className="text-xs leading-relaxed text-slate-600">
          Hãy lưu lại thông tin dưới đây để đăng nhập. Mật khẩu chỉ hiện ở màn hình này.
        </p>
      </div>

      <AccountCredentials account={account} />

      <div className="flex flex-col gap-2.5">
        <CurtainLink
          href="/signin"
          onClick={() => saveLastOrg(account.code)}
          className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary/90"
        >
          Đăng nhập
        </CurtainLink>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition-colors hover:border-primary/40 hover:text-primary"
          >
            Quay về trang chính
          </button>
        )}
      </div>
    </div>
  );
}
