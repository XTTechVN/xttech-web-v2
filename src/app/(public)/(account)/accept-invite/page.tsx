import { Suspense } from 'react';
import { GlassSection } from '@/components/auth-glass';
import AcceptInviteForm from './_components/accept-invite-form';

const AcceptInvite = () => (
  <GlassSection title="Tham gia doanh nghiệp" subtitle="Đặt tên đăng nhập và mật khẩu để bắt đầu.">
    <Suspense>
      <AcceptInviteForm />
    </Suspense>
  </GlassSection>
);

export default AcceptInvite;
