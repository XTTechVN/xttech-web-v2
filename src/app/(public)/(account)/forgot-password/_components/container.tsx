'use client';

import { useState } from 'react';
import { GlassSection } from '@/components/auth-glass';
import Form from './form';

const Container = () => {
  // Bước 1: nhập email · Bước 2: nhập OTP + mật khẩu mới
  const [step, setStep] = useState<1 | 2>(1);

  return (
    <GlassSection
      title="Quên mật khẩu?"
      subtitle={
        step === 1
          ? 'Nhập email, chúng tôi sẽ gửi mã xác nhận để lấy lại mật khẩu.'
          : 'Nhập mã OTP đã gửi đến email (có hiệu lực 5 phút, dùng một lần) và mật khẩu mới.'
      }
    >
      <Form step={step} setStep={setStep} />
    </GlassSection>
  );
};

export default Container;
