'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { User, UserCog } from 'lucide-react';
import { GlassAlert, GlassDone, GlassField, GlassPasswordField, GlassSubmit } from '@/components/auth-glass';
import { acceptInvitation } from '@/actions';

const messageOf = (e: unknown) => (e as { response?: { data?: { details?: { message?: string } } } })?.response?.data?.details?.message ?? 'Có lỗi xảy ra, vui lòng thử lại';

const AcceptInviteForm = () => {
  const token = useSearchParams().get('token') ?? '';
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!token) return <GlassAlert>Liên kết mời không hợp lệ.</GlassAlert>;
  if (done) return <GlassDone>Tài khoản đã được tạo. Bạn có thể đăng nhập ngay.</GlassDone>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await acceptInvitation({ token, username, fullName, password });
      setDone(true);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <GlassField label="Họ và tên" icon={UserCog} value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" />
      <GlassField label="Tên đăng nhập" icon={User} value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} autoCapitalize="none" autoComplete="username" />
      <GlassPasswordField label="Mật khẩu (tối thiểu 8 ký tự)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
      {error && <GlassAlert>{error}</GlassAlert>}
      <GlassSubmit loading={loading}>Tạo tài khoản</GlassSubmit>
    </form>
  );
};

export default AcceptInviteForm;
