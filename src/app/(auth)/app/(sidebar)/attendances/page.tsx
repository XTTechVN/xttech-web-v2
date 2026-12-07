'use client';

import { Suspense } from 'react';
import { AccessDenied } from '@/components/access-denied';
import { useCan } from '@/hooks';
import { AttendanceView } from './_components/attendance-view';

const Page = () => {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('attendance:read')) return <AccessDenied />;
  return (
    <div className="p-4 pb-24 font-body md:p-6 [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">
      {/* useSearchParams (tab ?tab=) cần Suspense */}
      <Suspense fallback={null}>
        <AttendanceView />
      </Suspense>
    </div>
  );
};

export default Page;
