'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft, Send, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Input } from '@/components/input';
import { AccountCreatedView, AccountFields } from '@/components/organization-register';
import { useOrganizationRegister } from '@/hooks/use-organization-register';
import { showErrorToast } from '@/utils/error';
import { RegisterCountdownBanner } from './register-countdown-banner';
import type { RegisterInlineFormProps } from './register-form.types';

export function RegisterInlineForm({
  onBack,
  variant = 'inline',
  onSuccess,
  onLockChange,
}: RegisterInlineFormProps) {
  const { values, errors, isSubmitting, createdAccount, setField, verifyCode, submit } = useOrganizationRegister();
  const [note, setNote] = useState('');

  const isLocked = isSubmitting || createdAccount !== null;
  useEffect(() => {
    if (!isLocked) return;
    onLockChange?.(true);
    return () => onLockChange?.(false);
  }, [isLocked, onLockChange]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await submit({ leadSource: 'hero_software_register', note: note.trim() || undefined });
      if (!created) return;
      onSuccess?.();
      toast.success('Đã tạo tài khoản doanh nghiệp thành công!');
    } catch (err) {
      showErrorToast(err);
    }
  };

  const isCompact = variant === 'compact';

  return (
    <div
      className={
        variant === 'inline'
          ? 'relative overflow-hidden rounded-2xl bg-white p-5 sm:p-7 shadow-2xl shadow-black/40 border border-white/50 text-slate-800'
          : 'relative text-slate-800'
      }
    >
      {variant === 'inline' && (
        <div className="relative z-30 flex items-center justify-between border-b border-slate-100 pb-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 py-2 pr-3 text-xs font-bold text-slate-600 hover:text-primary active:text-primary transition-colors cursor-pointer touch-manipulation group"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span>Quay lại trang giới thiệu</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            aria-label="Đóng form"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700 active:bg-slate-200 transition-colors cursor-pointer touch-manipulation"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      )}

      {createdAccount ? (
        <AccountCreatedView account={createdAccount} onClose={onBack} />
      ) : (
        <form onSubmit={handleSubmit} className={variant === 'inline' ? 'space-y-3 pt-3' : 'space-y-3'} noValidate>
          {!isCompact && <RegisterCountdownBanner />}

          <div className={isCompact ? 'text-center' : undefined}>
            <h3
              className={
                isCompact
                  ? 'text-balance text-base sm:text-lg font-black text-slate-900 tracking-tight leading-snug'
                  : 'text-xl sm:text-[22px] font-black text-slate-900 tracking-tight leading-snug'
              }
            >
              Nhận phần mềm <span className="text-primary">XTTECH XMS Fab</span>
            </h3>
            {!isCompact && (
              <p className="mt-0.5 text-xs text-slate-500 font-medium">
                Số hóa quy trình sản xuất, bóc tách nhôm kính & quản trị xưởng may đo riêng.
              </p>
            )}
          </div>

          <div className={isCompact ? 'space-y-2' : 'space-y-2.5 pt-1'}>
            <Input
              label="Họ và tên *"
              placeholder="VD: Nguyễn Văn An"
              value={values.adminFullName}
              onChange={(e) => setField('adminFullName', e.target.value)}
              error={errors.adminFullName}
              maxLength={100}
              autoComplete="name"
              fullWidth
              className="h-9 text-xs"
            />

            <div className={isCompact ? 'grid grid-cols-2 items-end gap-2' : 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'}>
              <Input
                label="Số điện thoại *"
                type="tel"
                placeholder="VD: 0987 654 321"
                value={values.adminPhoneNumber}
                onChange={(e) => setField('adminPhoneNumber', e.target.value)}
                error={errors.adminPhoneNumber}
                autoComplete="tel"
                fullWidth
                className="h-9 text-xs"
              />
              <Input
                label="Email *"
                type="email"
                placeholder="VD: contact@doanhnghiep.vn"
                value={values.adminEmail}
                onChange={(e) => setField('adminEmail', e.target.value)}
                error={errors.adminEmail}
                autoComplete="email"
                fullWidth
                className="h-9 text-xs"
              />
            </div>

            <Input
              label="Tên doanh nghiệp / Xưởng *"
              placeholder="VD: Công ty Nhôm Kính Thịnh Phát"
              value={values.name}
              onChange={(e) => setField('name', e.target.value)}
              onBlur={verifyCode}
              error={errors.name}
              maxLength={255}
              autoComplete="organization"
              fullWidth
              className="h-9 text-xs"
            />

            <AccountFields
              values={values}
              errors={errors}
              onChange={setField}
              onCodeBlur={verifyCode}
              inputClassName="h-9 text-xs"
            />

            <Input
              label="Nhu cầu cụ thể của xưởng"
              placeholder="VD: Bóc tách cửa nhôm, thẻ cắt A4, quản lý thợ & kho vật tư..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={2000}
              fullWidth
              className="h-9 text-xs"
            />
          </div>

          <div className={isCompact ? 'pt-1' : 'pt-2'}>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-extrabold py-3 text-sm shadow-md transition-all hover:shadow-lg hover:shadow-primary/20 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <span>Đang xử lý đăng ký...</span>
              ) : (
                <>
                  <span>Đăng ký tài khoản miễn phí</span>
                  <Send className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export const HeroRegisterInlineForm = RegisterInlineForm;
export default RegisterInlineForm;
