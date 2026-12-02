'use client';

import React from 'react';
import type {
  Account,
  AccountingRegime,
  AutoPostingTemplate,
  BankAccount,
  CostItem,
} from '@/types';
import { AccountFormDrawer } from './account-form-drawer';
import { AutoPostingFormDrawer } from './auto-posting-form-drawer';
import { BankAccountFormDrawer } from './bank-account-form-drawer';
import { CostItemFormDrawer } from './cost-item-form-drawer';

export interface SettingsDrawersState {
  accountDrawer: {
    isOpen: boolean;
    initialData?: Account | null;
    defaultParentId?: number | null;
  };
  bankAccountDrawer: { isOpen: boolean; initialData?: BankAccount | null };
  costItemDrawer: { isOpen: boolean; initialData?: CostItem | null };
  autoPostingDrawer: {
    isOpen: boolean;
    initialData?: AutoPostingTemplate | null;
    defaultRegime?: AccountingRegime;
  };
}

export const INITIAL_SETTINGS_DRAWERS_STATE: SettingsDrawersState = {
  accountDrawer: { isOpen: false },
  bankAccountDrawer: { isOpen: false },
  costItemDrawer: { isOpen: false },
  autoPostingDrawer: { isOpen: false },
};

interface SettingsDrawersHostProps {
  state: SettingsDrawersState;
  accounts: Account[];
  onClose: (drawer: keyof SettingsDrawersState) => void;
  onDataMutated: () => Promise<void> | void;
}

export function SettingsDrawersHost({
  state,
  accounts,
  onClose,
  onDataMutated,
}: SettingsDrawersHostProps) {
  return (
    <>
      <AccountFormDrawer
        isOpen={state.accountDrawer.isOpen}
        onClose={() => onClose('accountDrawer')}
        initialData={state.accountDrawer.initialData}
        defaultParentId={state.accountDrawer.defaultParentId}
        accounts={accounts}
        onSuccess={() => {
          onDataMutated();
        }}
      />

      <BankAccountFormDrawer
        isOpen={state.bankAccountDrawer.isOpen}
        onClose={() => onClose('bankAccountDrawer')}
        initialData={state.bankAccountDrawer.initialData}
        onSuccess={() => {
          onDataMutated();
        }}
      />

      <CostItemFormDrawer
        isOpen={state.costItemDrawer.isOpen}
        onClose={() => onClose('costItemDrawer')}
        initialData={state.costItemDrawer.initialData}
        onSuccess={() => {
          onDataMutated();
        }}
      />

      <AutoPostingFormDrawer
        isOpen={state.autoPostingDrawer.isOpen}
        onClose={() => onClose('autoPostingDrawer')}
        initialData={state.autoPostingDrawer.initialData}
        defaultRegime={state.autoPostingDrawer.defaultRegime}
        onSuccess={() => {
          onDataMutated();
        }}
      />
    </>
  );
}
