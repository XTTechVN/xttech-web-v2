'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { AccountCreatedView, AccountFields } from '@/components/organization-register';
import { useOrganizationRegister } from '@/hooks/use-organization-register';
import { showErrorToast } from '@/utils/error';
import { CITY_OPTIONS, JOB_OPTIONS } from './hero.constants';
import { ConsultationSelectField, ConsultationTextField } from './hero-consultation-fields';

export function HeroConsultationForm() {
  const { values, errors, isSubmitting, createdAccount, setField, verifyCode, submit } = useOrganizationRegister();
  const [region, setRegion] = useState('');
  const [jobTitle, setJobTitle] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await submit({
        leadSource: 'hero_consultation',
        region: region || undefined,
        jobTitle: jobTitle || undefined,
      });
      if (!created) {
        toast.error('Vui lòng điền đầy đủ các thông tin bắt buộc');
        return;
      }
      toast.success('Đã tạo tài khoản doanh nghiệp thành công!');
    } catch (err) {
      showErrorToast(err);
    }
  };

  return (
    <div className="lg:col-span-7 space-y-4">
      <div>
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
          Đăng ký nhận thông tin <span className="text-primary  font-black">tư vấn</span>
        </h2>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600 font-medium">Chúng tôi sẽ liên hệ với bạn sớm nhất, cảm ơn bạn vì đã đăng ký.</p>
      </div>

      {createdAccount ? (
        <AccountCreatedView account={createdAccount} />
      ) : (
        /* Form nhập liệu 6 trường bố cục 2 cột */
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Hàng 1: Họ và tên | Tên công ty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ConsultationTextField
              placeholder="Họ và tên *"
              value={values.adminFullName}
              onChange={(v) => setField('adminFullName', v)}
              error={errors.adminFullName}
            />
            <ConsultationTextField
              placeholder="Tên công ty / Xưởng *"
              value={values.name}
              onChange={(v) => setField('name', v)}
              onBlur={verifyCode}
              error={errors.name}
            />
          </div>

          {/* Hàng 2: Email | Địa chỉ công ty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ConsultationTextField
              type="email"
              placeholder="Email *"
              value={values.adminEmail}
              onChange={(v) => setField('adminEmail', v)}
              error={errors.adminEmail}
            />
            <ConsultationSelectField
              placeholder="Địa chỉ công ty (Khu vực)"
              value={region}
              options={CITY_OPTIONS}
              onChange={setRegion}
            />
          </div>

          {/* Hàng 3: Số điện thoại | Chức vụ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ConsultationTextField
              type="tel"
              placeholder="Số điện thoại *"
              value={values.adminPhoneNumber}
              onChange={(v) => setField('adminPhoneNumber', v)}
              error={errors.adminPhoneNumber}
            />
            <ConsultationSelectField
              placeholder="Chức vụ / Job title"
              value={jobTitle}
              options={JOB_OPTIONS}
              onChange={setJobTitle}
            />
          </div>

          <AccountFields values={values} errors={errors} onChange={setField} onCodeBlur={verifyCode} />

          {/* Nút gửi NHẬN TƯ VẤN & BÁO GIÁ (Không hover: bg trắng, text primary, border primary | Hover: text trắng, bg primary) */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl border-2 border-primary bg-white text-primary hover:bg-primary hover:text-white hover:border-primary active:scale-[0.99] font-extrabold text-xs sm:text-sm tracking-wider uppercase shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'ĐANG GỬI THÔNG TIN...' : 'Đăng ký & nhận tư vấn'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
