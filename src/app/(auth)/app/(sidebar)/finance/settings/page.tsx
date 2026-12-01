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
  INITIAL_SETTINGS_MODALS_STATE,
  SettingsModalsHost,
  type SettingsModalsState,
} from './_components/modals/settings-modals-host';
import { SettingsView } from './_components/settings';

function FinanceSettingsContent() {
  const { refreshAll, openOpeningBalance } = useFinanceShell();
  const setting = useFinanceSetting();
  const accounts = useFinanceAccounts();
  const bankAccounts = useFinanceBankAccounts();
  const costItems = useCostItems();
  const autoPostingTemplates = useAutoPostingTemplates();
  const [modals, setModals] = useState<SettingsModalsState>(INITIAL_SETTINGS_MODALS_STATE);

  const activeRegime = setting?.accountingRegime || 'tt99';
  const openModal = (patch: Partial<SettingsModalsState>) =>
    setModals((m) => ({ ...m, ...patch }));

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
          openModal({
            accountModal: { isOpen: true, initialData: null, defaultParentId: parent?.id ?? null },
          })
        }
        onEditAccount={(account) =>
          openModal({ accountModal: { isOpen: true, initialData: account } })
        }
        onCreateBankAccount={() =>
          openModal({ bankAccountModal: { isOpen: true, initialData: null } })
        }
        onEditBankAccount={(bank) =>
          openModal({ bankAccountModal: { isOpen: true, initialData: bank } })
        }
        onCreateCostItem={() => openModal({ costItemModal: { isOpen: true, initialData: null } })}
        onEditCostItem={(item) =>
          openModal({ costItemModal: { isOpen: true, initialData: item } })
        }
        onCreateAutoPosting={() =>
          openModal({
            autoPostingModal: { isOpen: true, initialData: null, defaultRegime: activeRegime },
          })
        }
        onEditAutoPosting={(template) =>
          openModal({
            autoPostingModal: { isOpen: true, initialData: template, defaultRegime: activeRegime },
          })
        }
      />
      <SettingsModalsHost
        state={modals}
        accounts={accounts}
        onClose={(modal) => openModal({ [modal]: { isOpen: false } })}
        onDataMutated={refreshAll}
      />
    </div>
  );
}

export default function FinanceSettingsPage() {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('finance:read') || !can('finance_setting:manage')) return <AccessDenied />;
  return <FinanceSettingsContent />;
}
