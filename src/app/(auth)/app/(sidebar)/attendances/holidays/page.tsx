'use client';

import { AccessDenied } from '@/components/access-denied';
import { PageHeading } from '@/components-remake';
import { useCan } from '@/hooks';
import HolidayTable from './_components/list/table';

const Page = () => {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('work_shift:create') && !can('work_shift:update')) return <AccessDenied />;
  return (
    <div className="p-4 font-body md:p-6 [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">
      <PageHeading title="Ngày nghỉ lễ" description="Ngày lễ không bị ghi vắng mặt. Ai đi làm vẫn chấm công bình thường." />
      <HolidayTable />
    </div>
  );
};

export default Page;
