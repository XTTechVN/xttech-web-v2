'use client';

import type { ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BarChart3, UserRound, Users } from 'lucide-react';
import { Button, PageHeading, Tabs } from '@/components-remake';
import { useCan } from '@/hooks';
import AttendanceTable from './list/table';
import { MyAttendance } from './my-attendance';
import { ReportTab } from './report';

type AttendanceTab = 'mine' | 'all' | 'stats';

/** Một nút thao tác của tab; khung chung tự vẽ: desktop nằm trên hàng tab, điện thoại nổi ở đáy màn hình */
export interface PageAction {
  key: string;
  label: string;
  icon: ReactNode;
  onClick: () => void;
}
export type HeaderRender = (actions: { primary?: PageAction; secondary: PageAction[] }) => ReactNode;

const TABS: { value: AttendanceTab; label: string; icon: ReactNode }[] = [
  { value: 'mine', label: 'Của tôi', icon: <UserRound size={16} /> },
  { value: 'all', label: 'Tất cả', icon: <Users size={16} /> },
  { value: 'stats', label: 'Thống kê', icon: <BarChart3 size={16} /> },
];

// Thứ tự tab: Của tôi → Tất cả (đọc phạm vi dept/org) → Thống kê (attendance_report:read).
// Chỉ còn một tab thì không hiện thanh tab. Tab đang mở đồng bộ lên ?tab=, mặc định tab đầu.
export function AttendanceView() {
  const { can, scopeOf } = useCan();
  const readScope = scopeOf('attendance:read');
  const wide = readScope === 'dept' || readScope === 'org';
  const tabs = TABS.filter((t) => t.value === 'mine' || (t.value === 'all' ? wide : can('attendance_report:read')));
  const hasTabBar = tabs.length > 1;

  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab: AttendanceTab = tabs.find((t) => t.value === params.get('tab'))?.value ?? 'mine';

  const changeTab = (next: AttendanceTab) => {
    // Chỉ giữ ?tab=: bộ lọc trên URL của tab này (kỳ báo cáo…) không mang sang tab khác
    router.replace(`${pathname}?tab=${next}`, { scroll: false });
  };

  // Tiêu đề + hàng tab; nút thao tác do từng tab truyền vào (mỗi tab một bộ nút khác nhau).
  // Điện thoại: bỏ tiêu đề (đã có trên thanh đầu), nút phụ và nút chính nổi dính ở đáy.
  const header: HeaderRender = ({ primary, secondary }) => {
    const desktop = (
      <>
        {secondary.map((a) => (
          <Button key={a.key} variant="outline" icon={a.icon} onClick={a.onClick}>
            {a.label}
          </Button>
        ))}
        {primary && (
          <Button icon={primary.icon} onClick={primary.onClick}>
            {primary.label}
          </Button>
        )}
      </>
    );
    return (
      <>
        <PageHeading
          className="mb-0 hidden md:flex"
          title="Chấm công"
          description="Theo dõi giờ vào ra và xử lý chấm công."
          actions={!hasTabBar && desktop}
        />
        {hasTabBar && (
          <div className="flex flex-wrap-reverse items-end justify-between gap-x-3 gap-y-2 border-b border-slate-200">
            <Tabs tabs={tabs} value={tab} onChange={changeTab} label="Phạm vi chấm công" className="border-b-0 px-0" />
            <div className="ml-auto hidden min-w-0 flex-wrap items-center justify-end gap-2 pb-2 md:flex">{desktop}</div>
          </div>
        )}
        {(primary || secondary.length > 0) && (
          <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center gap-2 px-4 md:hidden">
            {secondary.map((a) => (
              <Button
                key={a.key}
                variant="outline"
                icon={a.icon}
                iconOnly="mobile"
                onClick={a.onClick}
                className="pointer-events-auto rounded-full shadow-lg"
              >
                {a.label}
              </Button>
            ))}
            {primary && (
              <Button icon={primary.icon} onClick={primary.onClick} className="pointer-events-auto rounded-full px-5 shadow-lg">
                {primary.label}
              </Button>
            )}
          </div>
        )}
      </>
    );
  };

  // key: đổi tab thì mount lại, không mang bộ lọc / drawer đang mở của tab kia sang
  if (tab === 'all') return <AttendanceTable key="all" header={header} />;
  if (tab === 'stats') return <ReportTab key="stats" header={header} />;
  return <MyAttendance key="mine" header={header} />;
}
