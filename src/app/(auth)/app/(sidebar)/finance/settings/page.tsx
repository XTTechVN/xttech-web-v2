'use client';

import React, { useState } from 'react';
import { AccessDenied } from '@/components/access-denied';
import { FinancePageHeader, useFinanceShell } from '@/components/finance/shell';
import { useCan } from '@/hooks';
import {
  useAutoPostingTemplates,
  useCostItems,
  useFinanceAccounts,
  useFinanceBankAccounts,
  useFinanceSetting,
} from '@/hooks/finance';
import {
  INITIAL_SETTINGS_DRAWERS_STATE,
  SettingsDrawersHost,
  type SettingsDrawersState,
} from './_components/settings/settings-drawers-host';
import { SettingsView } from './_components/settings';

function FinanceSettingsContent() {
  const { refreshAll, openOpeningBalance } = useFinanceShell();
  const canSetting = useCan().can('finance_setting:manage');
  const setting = useFinanceSetting();
  // Danh mục của các tab Thiết lập khác chỉ tải khi có quyền thiết lập (người chỉ có quyền TSCĐ không cần)
  const accounts = useFinanceAccounts(canSetting);
  const bankAccounts = useFinanceBankAccounts(canSetting);
  const costItems = useCostItems(canSetting);
  const autoPostingTemplates = useAutoPostingTemplates(canSetting);
  const [drawers, setDrawers] = useState<SettingsDrawersState>(INITIAL_SETTINGS_DRAWERS_STATE);

  const activeRegime = setting?.accountingRegime || 'tt99';
  const openDrawer = (patch: Partial<SettingsDrawersState>) =>
    setDrawers((d) => ({ ...d, ...patch }));

  return (
    <div className="flex w-full flex-col gap-4 p-4 text-slate-800">
      <FinancePageHeader page="settings" />
      <SettingsView
        setting={setting}
        accounts={accounts}
        bankAccounts={bankAccounts}
        costItems={costItems}
        autoPostingTemplates={autoPostingTemplates}
        onRefreshMaster={refreshAll}
        onOpenOpeningBalance={openOpeningBalance}
        onCreateAccount={(parent) =>
          openDrawer({
            accountDrawer: { isOpen: true, initialData: null, defaultParentId: parent?.id ?? null },
          })
        }
        onEditAccount={(account) =>
          openDrawer({ accountDrawer: { isOpen: true, initialData: account } })
        }
        onCreateBankAccount={() =>
          openDrawer({ bankAccountDrawer: { isOpen: true, initialData: null } })
        }
        onEditBankAccount={(bank) =>
          openDrawer({ bankAccountDrawer: { isOpen: true, initialData: bank } })
        }
        onCreateCostItem={() => openDrawer({ costItemDrawer: { isOpen: true, initialData: null } })}
        onEditCostItem={(item) =>
          openDrawer({ costItemDrawer: { isOpen: true, initialData: item } })
        }
        onCreateAutoPosting={() =>
          openDrawer({
            autoPostingDrawer: { isOpen: true, initialData: null, defaultRegime: activeRegime },
          })
        }
        onEditAutoPosting={(template) =>
          openDrawer({
            autoPostingDrawer: { isOpen: true, initialData: template, defaultRegime: activeRegime },
          })
        }
      />
      <SettingsDrawersHost
        state={drawers}
        accounts={accounts}
        onClose={(drawer) => openDrawer({ [drawer]: { isOpen: false } })}
        onDataMutated={refreshAll}
      />
    </div>
  );
}

export default function FinanceSettingsPage() {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  // Vào được Thiết lập khi có quyền thiết lập HOẶC quyền khai báo TSCĐ; từng tab tự kiểm quyền riêng
  if (!can('finance:read') || !(can('finance_setting:manage') || can('finance_asset:manage'))) {
    return <AccessDenied />;
  }
  return <FinanceSettingsContent />;
}
