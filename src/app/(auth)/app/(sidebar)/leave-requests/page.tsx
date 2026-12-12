'use client';

import { Suspense } from 'react';
import { AccessDenied } from '@/components/access-denied';
import { PageHeading } from '@/components-remake';
import { useCan } from '@/hooks';
import LeaveTable from './_components/list/table';

const Page = () => {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('leave_request:read')) return <AccessDenied />;
  return (
    <div className="p-4 font-body md:p-6 [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">
      <PageHeading title="Nghỉ phép" description="Gửi và duyệt đơn nghỉ phép." />
      {/* useSearchParams (liên kết ?id=) cần Suspense */}
      <Suspense fallback={null}>
        <LeaveTable />
      </Suspense>
    </div>
  );
};

export default Page;
