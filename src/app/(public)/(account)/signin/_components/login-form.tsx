'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { Building2, User } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Checkbox } from '@/components';
import { GlassAlert, GlassField, GlassPasswordField, GlassSubmit } from '@/components/auth-glass';
import { useCurtainNavigate } from '@/components/slide-curtain';
import { useAuthStore, useMeStore } from '@/stores';
import { readLastOrg, saveLastOrg } from '@/utils/last-org';
import queryClient from '@/utils/query';

interface LoginValues {
  orgCode: string;
  username: string;
  password: string;
}

const LoginForm = () => {
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const { isTransitioning, navigate } = useCurtainNavigate();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({ defaultValues: { orgCode: '', username: '', password: '' } });

  useEffect(() => {
    const last = readLastOrg();
    if (last) setValue('orgCode', last);
  }, [setValue]);

  // Mở trang khi phiên cũ còn hiệu lực thì vào thẳng. Chỉ kiểm lúc nạp store, để không tranh với màn che khi vừa đăng nhập xong.
  useEffect(() => {
    const skipIfSignedIn = () => {
      if (useAuthStore.getState().isAuthenticated) window.location.replace('/app/dashboard');
    };
    if (useAuthStore.persist.hasHydrated()) skipIfSignedIn();
    return useAuthStore.persist.onFinishHydration(skipIfSignedIn);
  }, []);

  const enterWorkspace = (target: string) => {
    // Không tải lại trang nên phải tự xóa dữ liệu của phiên trước
    useMeStore.getState().clear();
    queryClient.clear();
    void navigate(target, { replace: true });
  };

  const onSubmit = (data: LoginValues) => {
    setError('');
    const orgCode = data.orgCode.trim();

    startTransition(async () => {
      const success = await useAuthStore.getState().signin(data.username, data.password, orgCode);
      if (!success) {
        setError('Tên đăng nhập hoặc mật khẩu không chính xác');
        return;
      }
      saveLastOrg(orgCode);
      // Mã doanh nghiệp `system` = quản trị nền tảng: vào thẳng /platform
      const path = orgCode.toLowerCase() === 'system' ? '/platform' : '/app/dashboard';
      enterWorkspace(`${path}?_t=${Date.now()}`);
    });
  };

  return (
    <form className="flex w-full flex-col gap-5" onSubmit={handleSubmit(onSubmit)}>
      {error && <GlassAlert>{error}</GlassAlert>}

      <GlassField
        label="Mã doanh nghiệp"
        icon={Building2}
        placeholder="Ví dụ: xuan_tiep_window"
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="organization"
        {...register('orgCode')}
      />

      <GlassField
        label="Tên đăng nhập"
        icon={User}
        placeholder="Nhập tên đăng nhập"
        autoCapitalize="none"
        autoComplete="username"
        error={errors.username?.message}
        {...register('username', { required: 'Vui lòng nhập vào tên đăng nhập' })}
      />

      <GlassPasswordField
        label="Mật khẩu"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password', { required: 'Vui lòng nhập vào mật khẩu' })}
      />

      <div className="flex items-center justify-between gap-3">
        <Checkbox label="Ghi nhớ đăng nhập" labelClassName="text-white/80" />
        <Link href="/forgot-password" className="text-sm font-medium text-white underline-offset-4 hover:underline">
          Quên mật khẩu?
        </Link>
      </div>

      <GlassSubmit disabled={isPending || isTransitioning}>{isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}</GlassSubmit>
    </form>
  );
};

export default LoginForm;
