'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/input';
import type { OrganizationRegisterErrors, OrganizationRegisterValues } from '@/types';

interface AccountFieldsProps {
  values: OrganizationRegisterValues;
  errors: OrganizationRegisterErrors;
  onChange: (field: keyof OrganizationRegisterValues, value: string) => void;
  onCodeBlur: () => void;
  inputClassName?: string;
}

/** Ba ô tài khoản của form CTA: mã doanh nghiệp, tên đăng nhập, mật khẩu. */
export function AccountFields({ values, errors, onChange, onCodeBlur, inputClassName }: AccountFieldsProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-2.5">
      <Input
        label="Mã doanh nghiệp (dùng để đăng nhập) *"
        placeholder="VD: nhom_kinh_thinh_phat"
        value={values.code}
        onChange={(e) => onChange('code', e.target.value)}
        onBlur={onCodeBlur}
        error={errors.code}
        maxLength={50}
        autoCapitalize="none"
        autoCorrect="off"
        fullWidth
        className={inputClassName}
      />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Input
          label="Tên đăng nhập *"
          placeholder="Tối thiểu 3 ký tự"
          value={values.adminUsername}
          onChange={(e) => onChange('adminUsername', e.target.value)}
          error={errors.adminUsername}
          maxLength={50}
          autoCapitalize="none"
          autoComplete="username"
          fullWidth
          className={inputClassName}
        />
        <div className="relative">
          <Input
            label="Mật khẩu *"
            type={showPassword ? 'text' : 'password'}
            placeholder="Tối thiểu 8 ký tự"
            value={values.adminPassword}
            onChange={(e) => onChange('adminPassword', e.target.value)}
            error={errors.adminPassword}
            autoComplete="new-password"
            fullWidth
            className={`pr-10 ${inputClassName ?? ''}`}
          />
          {/* top = chiều cao nhãn, để nút nằm giữa ô nhập kể cả khi có dòng lỗi */}
          <button
            type="button"
            data-password-toggle
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="absolute right-0 top-[22px] flex h-9 w-10 cursor-pointer items-center justify-center text-slate-500"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
