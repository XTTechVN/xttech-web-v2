'use client';

import React, { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AccessDenied } from '@/components/access-denied';
import { FinancePageHeader, useFinanceShell } from '@/components/finance/shell';
import { FINANCE_PAGE_META, getLegacyFinanceTabPath } from '@/config/finance';
import { useCan } from '@/hooks';
import { OverviewView } from './_components/overview';

// Link cũ `/app/finance?tab=`: chuyển sang trang mới; thiếu quyền BCTC / Thiết lập thì về Tổng quan
function LegacyTabRedirect({ tab }: { tab: string }) {
  const router = useRouter();
  const { can } = useCan();
  const path = getLegacyFinanceTabPath(tab);
  const isBlocked =
    (path === FINANCE_PAGE_META.statutory.path && !can('finance_statutory:read')) ||
    (path === FINANCE_PAGE_META.settings.path && !can('finance_setting:manage'));
  const target = isBlocked ? FINANCE_PAGE_META.overview.path : path;

  useEffect(() => {
    router.replace(target, { scroll: false });
  }, [router, target]);

  return null;
}

function FinanceOverviewContent() {
  const canViewStatutoryTax = useCan().can('finance_statutory:read');
  const { openCreateVoucher, openVoucherDetail } = useFinanceShell();

  return (
    <div className="flex w-full flex-col gap-4 p-4 text-slate-800">
      <FinancePageHeader
        page="overview"
        createActions={['cash_receipt', 'cash_payment', 'general_journal']}
      />
      <OverviewView
        canViewStatutoryTax={canViewStatutoryTax}
        onCreateVoucher={(mode, voucherType) => openCreateVoucher({ mode, voucherType })}
        onOpenVoucherDetail={openVoucherDetail}
      />
    </div>
  );
}

export default function FinancePage() {
  const { can, isReady } = useCan();
  const legacyTab = useSearchParams().get('tab');
  if (!isReady) return null;
  if (!can('finance:read')) return <AccessDenied />;
  return legacyTab === null ? <FinanceOverviewContent /> : <LegacyTabRedirect tab={legacyTab} />;
}
