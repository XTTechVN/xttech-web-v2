'use client';

import { useState, useEffect } from 'react';

// Thành phần dùng chung cho toàn trang
import { GlassAlert, GlassField, GlassPasswordField, GlassSubmit } from '@/components/auth-glass';

// Icons từ thư viện lucide - react
import { AtSign, Building2, KeyRound } from 'lucide-react';

// Hook query từ thư viện react-query
import { useMutation } from '@tanstack/react-query';

// Hàm quên mật khẩu, đặt lại mật khẩu lấy từ actions
import { forgetPassword, resetPasswordWithOtp } from '@/actions/auth';

import { toast } from 'react-hot-toast';

// Hook Router
import { useRouter } from 'next/navigation';

import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { useForm } from 'react-hook-form';
import { readLastOrg, saveLastOrg } from '@/utils/last-org';

// Kiểu dữ liệu cho props
interface FormProps {
  step: 1 | 2;
  setStep: (step: 1 | 2) => void;
}

// Schema dùng để validate form
const forgotPasswordSchema = z
  .object({
    step: z.union([z.literal(1), z.literal(2)]),
    orgCode: z.string().trim().min(1, 'Vui lòng nhập mã doanh nghiệp'),
    email: z.string().email('Email không đúng định dạng').min(1, 'Vui lòng nhập email'),
    otp: z.string().optional(),
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.step === 2) {
      if (!data.otp) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Vui lòng nhập mã OTP', path: ['otp'] });
      }
      if (!data.password || data.password.length < 6 || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/.test(data.password)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Mật khẩu phải có ít nhất 6 ký tự, gồm 1 chữ hoa, 1 thường, 1 số, 1 ký tự đặc biệt',
          path: ['password'],
        });
      }
      if (data.password !== data.confirmPassword) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Mật khẩu xác nhận không khớp!', path: ['confirmPassword'] });
      }
    }
  });

type FormValues = z.infer<typeof forgotPasswordSchema>;

// Component Form
const Form = ({ step, setStep }: FormProps) => {
  const router = useRouter();

  const [globalError, setGlobalError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      step: 1,
      orgCode: '',
      email: '',
      otp: '',
      password: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    const last = readLastOrg();
    if (last) setValue('orgCode', last);
  }, [setValue]);

  // Effect dùng để cập nhật step
  useEffect(() => {
    setValue('step', step);
  }, [step, setValue]);

  // Mutation dùng để gửi email
  const forgetMutation = useMutation({
    mutationFn: (d: { email: string; orgCode: string }) => forgetPassword(d.email, d.orgCode),
    onSuccess: () => {
      toast.success('Mã xác nhận đã được gửi đến email của bạn');
      setStep(2);
    },
    onError: (err: Error) => {
      setGlobalError(err.message || 'Lỗi khi gửi email');
      toast.error(err.message || 'Lỗi khi gửi email');
    },
  });

  // Mutation dùng để đặt lại mật khẩu
  const resetMutation = useMutation({
    mutationFn: (data: { email: string; otp: string; newPassword: string; orgCode: string }) => resetPasswordWithOtp(data),
    onSuccess: () => {
      toast.success('Đổi mật khẩu thành công!');
      router.push('/signin');
    },
    onError: (err: Error) => {
      const errMsg = err.message.toLowerCase().includes('lỗi khi') ? 'Nhập sai mã' : err.message || 'Nhập sai mã';
      setError('otp', { type: 'manual', message: errMsg });
      toast.error(errMsg);
    },
  });

  // Xử lý submit form
  const onSubmit = (data: FormValues) => {
    setGlobalError('');
    if (data.step === 1) {
      saveLastOrg(data.orgCode.trim());
      forgetMutation.mutate({ email: data.email, orgCode: data.orgCode.trim() });
    } else {
      resetMutation.mutate({
        email: data.email,
        orgCode: data.orgCode.trim(),
        otp: data.otp as string,
        newPassword: data.password as string,
      });
    }
  };

  // Check trạng thái đang xử lý
  const isPending = forgetMutation.isPending || resetMutation.isPending;

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
      {globalError && <GlassAlert>{globalError}</GlassAlert>}

      {step === 1 ? (
        <>
          <GlassField
            label="Mã doanh nghiệp"
            icon={Building2}
            placeholder="Ví dụ: xuan_tiep_window"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="organization"
            {...register('orgCode')}
            error={errors.orgCode?.message}
          />
          <GlassField
            label="Địa chỉ Email"
            icon={AtSign}
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            {...register('email')}
            error={errors.email?.message}
          />
        </>
      ) : (
        <>
          <GlassField
            label="Mã xác nhận (OTP)"
            icon={KeyRound}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Nhập mã 6 số"
            {...register('otp')}
            error={errors.otp?.message}
          />

          <GlassPasswordField
            label="Mật khẩu mới"
            autoComplete="new-password"
            {...register('password')}
            error={errors.password?.message}
          />

          <GlassPasswordField
            label="Xác nhận mật khẩu mới"
            autoComplete="new-password"
            {...register('confirmPassword')}
            error={errors.confirmPassword?.message}
          />
        </>
      )}

      <GlassSubmit disabled={isPending}>
        {isPending ? (step === 1 ? 'Đang gửi...' : 'Đang xử lý...') : step === 1 ? 'Gửi mã xác nhận' : 'Đặt lại mật khẩu'}
      </GlassSubmit>
    </form>
  );
};

export default Form;
