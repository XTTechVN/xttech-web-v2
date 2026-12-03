'use client';

import { AccessDenied } from '@/components/access-denied';
import { PageHeading } from '@/components-remake';
import { useCan } from '@/hooks';
import ReportTable from './_components/list/table';

export default function StaffTaskReportPage() {
  const { isWide, isReady } = useCan();
  if (!isReady) return null;
  // Quyền riêng của báo cáo, chỉ cấp ở phạm vi phòng ban hoặc doanh nghiệp
  if (!isWide('staff_task:view_report')) return <AccessDenied />;
  return (
    <div className="p-4 font-body md:p-6 [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">
      <PageHeading title="Thống kê công việc" description="Kết quả của từng nhân viên theo các việc có hạn hoàn thành trong tháng." />
      <ReportTable />
    </div>
  );
}
