import React, { Suspense } from 'react';
import { FinanceShellProvider } from '@/components/finance/shell';

// Suspense bắt buộc: các trang con đọc `?tab=` / `?view=` bằng useSearchParams
export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Đang tải phân hệ Tài chính - Kế toán...
        </div>
      }
    >
      <FinanceShellProvider>{children}</FinanceShellProvider>
    </Suspense>
  );
}
