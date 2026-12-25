'use client';

import { useState } from 'react';
import { AtSign, Building2, Hash, Phone, User, UserCog } from 'lucide-react';
import { GlassAlert, GlassDone, GlassField, GlassPasswordField, GlassSubmit } from '@/components/auth-glass';
import { AccountCredentials } from '@/components/organization-register';
import { useOrganizationRegister } from '@/hooks/use-organization-register';
import { getErrorMessage } from '@/utils/error';
import { saveLastOrg } from '@/utils/last-org';

const RegisterForm = () => {
  const { values, errors, isSubmitting, createdAccount, setField, validateField, verifyCode, submit } =
    useOrganizationRegister();
  const [error, setError] = useState('');

  if (createdAccount)
    return (
      <GlassDone onSignin={() => saveLastOrg(createdAccount.code)}>
        <div className="flex flex-col gap-3">
          <p>Đã tạo doanh nghiệp. Hãy lưu lại thông tin đăng nhập, mật khẩu chỉ hiện ở màn hình này.</p>
          <AccountCredentials account={createdAccount} tone="glass" />
        </div>
      </GlassDone>
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await submit();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <GlassField
        label="Tên doanh nghiệp"
        icon={Building2}
        value={values.name}
        onChange={(e) => setField('name', e.target.value)}
        onBlur={verifyCode}
        error={errors.name}
        required
        autoComplete="organization"
      />
      <GlassField
        label="Mã doanh nghiệp (dùng để đăng nhập)"
        icon={Hash}
        value={values.code}
        onChange={(e) => setField('code', e.target.value)}
        onBlur={verifyCode}
        error={errors.code}
        required
        minLength={3}
        autoCapitalize="none"
        autoCorrect="off"
        className="font-mono"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <GlassField
          label="Họ và tên quản trị viên"
          icon={UserCog}
          value={values.adminFullName}
          onChange={(e) => setField('adminFullName', e.target.value)}
          error={errors.adminFullName}
          required
          autoComplete="name"
        />
        <GlassField
          label="Số điện thoại"
          icon={Phone}
          type="tel"
          inputMode="tel"
          value={values.adminPhoneNumber}
          onChange={(e) => setField('adminPhoneNumber', e.target.value)}
          onBlur={() => validateField('adminPhoneNumber')}
          error={errors.adminPhoneNumber}
          placeholder="0912 345 678"
          required
          autoComplete="tel"
        />
      </div>
      <GlassField
        label="Email"
        icon={AtSign}
        type="email"
        inputMode="email"
        value={values.adminEmail}
        onChange={(e) => setField('adminEmail', e.target.value)}
        error={errors.adminEmail}
        required
        autoComplete="email"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <GlassField
          label="Tên đăng nhập"
          icon={User}
          value={values.adminUsername}
          onChange={(e) => setField('adminUsername', e.target.value)}
          error={errors.adminUsername}
          required
          minLength={3}
          autoCapitalize="none"
          autoComplete="username"
        />
        <GlassPasswordField
          label="Mật khẩu (tối thiểu 8 ký tự)"
          value={values.adminPassword}
          onChange={(e) => setField('adminPassword', e.target.value)}
          error={errors.adminPassword}
          required
          minLength={8}
          autoComplete="new-password"
        />
      </div>
      {error && <GlassAlert>{error}</GlassAlert>}
      <GlassSubmit loading={isSubmitting} disabled={!!errors.code}>
        Tạo doanh nghiệp
      </GlassSubmit>
    </form>
  );
};

export default RegisterForm;
