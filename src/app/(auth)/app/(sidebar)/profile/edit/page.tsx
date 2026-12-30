'use client';

import { useRouter } from 'next/navigation';
import { AccessDenied } from '@/components/access-denied';
import { ProfileForm, useMyProfile } from '@/components/profile';
import { useCan } from '@/hooks';

export default function ProfileEditPage() {
  const router = useRouter();
  const { can, isReady } = useCan();
  const { data } = useMyProfile();
  if (!isReady || !data) return null;
  if (!can('user:update')) return <AccessDenied />;
  return <ProfileForm user={data} onClose={() => router.push('/app/profile/info')} />;
}
