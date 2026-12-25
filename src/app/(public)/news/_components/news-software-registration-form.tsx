 'use client';

import React, { useState } from 'react';
import { CheckCircle2, Send, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Input, Textarea } from '@/components';
import { AccountCreatedView, AccountFields } from '@/components/organization-register';
import { useOrganizationRegister } from '@/hooks/use-organization-register';
import { showErrorToast } from '@/utils/error';

export function NewsSoftwareRegistrationForm() {
  const { values, errors, isSubmitting, createdAccount, setField, verifyCode, submit, reset } =
    useOrganizationRegister();
  const [requirements, setRequirements] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await submit({ leadSource: 'news_software_register', note: requirements.trim() || undefined });
      if (!created) {
        toast.error('Vui lòng kiểm tra lại thông tin đăng ký');
        return;
      }
      toast.success('Đã tạo tài khoản doanh nghiệp thành công!');
    } catch (err) {
      showErrorToast(err);
    }
  };

  const handleReset = () => {
    reset();
    setRequirements('');
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-primary bg-white shadow-2xl shadow-primary/20 ring-4 ring-primary/8 transition-all duration-300 hover:shadow-primary/30">
      {/* Header nổi bật nền đậm thương hiệu */}
      <div className="relative overflow-hidden bg-linear-to-br from-[#033942] via-primary to-teal-600 px-5 pt-5 pb-4 text-white">
        <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-amber-300/15 blur-2xl" />

        <div className="relative space-y-2">
        
          <h3 className="text-xl sm:text-[22px] font-black text-white tracking-tight leading-snug">
            Nhận phần mềm ngay
          </h3>

          <p className="text-xs text-teal-50/90 leading-relaxed font-medium">
            Đăng ký trải nghiệm hệ thống quản trị sản xuất & vận hành xưởng nhôm kính nội thất may đo riêng từ{' '}
            <span className="font-bold text-white">XTTECH</span>.
          </p>

          {/* 2 Lợi ích nhanh khẳng định giá trị */}
          <div className="mt-2.5 grid grid-cols-1 gap-1.5 rounded-xl bg-white/12 border border-white/15 px-3 py-2.5 text-[11px] text-white font-medium backdrop-blur-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
              <span>Miễn phí dùng thử 20 bộ cửa — Triển khai nhanh</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
              <span>Tối ưu thẻ cắt A4 & xuất lệnh sản xuất tự động</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-linear-to-b from-teal-50/40 via-white to-white p-5 sm:p-6">
        {createdAccount ? (
          <AccountCreatedView account={createdAccount} />
        ) : (
          /* Form nhập liệu */
          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {/* Họ và tên */}
            <Input
              label="Họ và tên *"
              type="text"
              placeholder="VD: Nguyễn Văn A"
              value={values.adminFullName}
              onChange={(e) => setField('adminFullName', e.target.value)}
              error={errors.adminFullName}
              fullWidth
              className="h-9.5 text-xs bg-white border-slate-300 shadow-2xs"
            />

            {/* Số điện thoại */}
            <Input
              label="Số điện thoại *"
              type="tel"
              placeholder="VD: 0987 654 321"
              value={values.adminPhoneNumber}
              onChange={(e) => setField('adminPhoneNumber', e.target.value)}
              error={errors.adminPhoneNumber}
              fullWidth
              className="h-9.5 text-xs bg-white border-slate-300 shadow-2xs"
            />

            {/* Email */}
            <Input
              label="Email *"
              type="email"
              placeholder="VD: contact@doanhnghiep.vn"
              value={values.adminEmail}
              onChange={(e) => setField('adminEmail', e.target.value)}
              error={errors.adminEmail}
              fullWidth
              className="h-9.5 text-xs bg-white border-slate-300 shadow-2xs"
            />

            {/* Tên doanh nghiệp */}
            <Input
              label="Tên doanh nghiệp / Xưởng *"
              type="text"
              placeholder="VD: Công ty Nhôm Kính Thịnh Phát"
              value={values.name}
              onChange={(e) => setField('name', e.target.value)}
              onBlur={verifyCode}
              error={errors.name}
              fullWidth
              className="h-9.5 text-xs bg-white border-slate-300 shadow-2xs"
            />

            <AccountFields
              values={values}
              errors={errors}
              onChange={setField}
              onCodeBlur={verifyCode}
              inputClassName="h-9.5 text-xs bg-white border-slate-300 shadow-2xs"
            />

            {/* Yêu cầu cụ thể */}
            <Textarea
              label="Yêu cầu cụ thể"
              rows={3}
              placeholder="Mô tả nhu cầu quản lý: quy mô thợ, kho vật tư, tính giá thành, tiến độ công trình..."
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              maxLength={2000}
              fullWidth
              className="text-xs resize-none bg-white border-slate-300 shadow-2xs"
            />

            {/* Nút hành động nổi bật toàn chiều rộng */}
            <div className="pt-2 space-y-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={isSubmitting}
                className="w-full gap-2 text-xs sm:text-sm font-extrabold py-3.5 rounded-xl bg-linear-to-r from-[#03444d] via-primary to-teal-600 shadow-lg shadow-primary/35 hover:shadow-xl hover:shadow-primary/45 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>Đăng ký tài khoản miễn phí</span>
              </Button>

              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                <span className="flex items-center gap-1 font-medium text-slate-600">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Bảo mật thông tin doanh nghiệp
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isSubmitting}
                  className="text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  Đặt lại
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
