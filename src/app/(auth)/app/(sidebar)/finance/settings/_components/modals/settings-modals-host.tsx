'use client';

import React from 'react';
import type {
  Account,
  AccountingRegime,
  AutoPostingTemplate,
  BankAccount,
  CostItem,
} from '@/types';
import { AccountFormModal } from './account-form-modal';
import { AutoPostingFormModal } from './auto-posting-form-modal';
import { BankAccountFormModal } from './bank-account-form-modal';
import { CostItemFormModal } from './cost-item-form-modal';

export interface SettingsModalsState {
  accountModal: {
    isOpen: boolean;
    initialData?: Account | null;
    defaultParentId?: number | null;
  };
  bankAccountModal: { isOpen: boolean; initialData?: BankAccount | null };
  costItemModal: { isOpen: boolean; initialData?: CostItem | null };
  autoPostingModal: {
    isOpen: boolean;
    initialData?: AutoPostingTemplate | null;
    defaultRegime?: AccountingRegime;
  };
}

export const INITIAL_SETTINGS_MODALS_STATE: SettingsModalsState = {
  accountModal: { isOpen: false },
  bankAccountModal: { isOpen: false },
  costItemModal: { isOpen: false },
  autoPostingModal: { isOpen: false },
};

interface SettingsModalsHostProps {
  state: SettingsModalsState;
  accounts: Account[];
  onClose: (modal: keyof SettingsModalsState) => void;
  onDataMutated: () => Promise<void> | void;
}

export function SettingsModalsHost({
  state,
  accounts,
  onClose,
  onDataMutated,
}: SettingsModalsHostProps) {
  return (
    <>
      <AccountFormModal
        isOpen={state.accountModal.isOpen}
        onClose={() => onClose('accountModal')}
        initialData={state.accountModal.initialData}
        defaultParentId={state.accountModal.defaultParentId}
        accounts={accounts}
        onSuccess={() => {
          onDataMutated();
        }}
      />

      <BankAccountFormModal
        isOpen={state.bankAccountModal.isOpen}
        onClose={() => onClose('bankAccountModal')}
        initialData={state.bankAccountModal.initialData}
        onSuccess={() => {
          onDataMutated();
        }}
      />

      <CostItemFormModal
        isOpen={state.costItemModal.isOpen}
        onClose={() => onClose('costItemModal')}
        initialData={state.costItemModal.initialData}
        onSuccess={() => {
          onDataMutated();
        }}
      />

      <AutoPostingFormModal
        isOpen={state.autoPostingModal.isOpen}
        onClose={() => onClose('autoPostingModal')}
        initialData={state.autoPostingModal.initialData}
        defaultRegime={state.autoPostingModal.defaultRegime}
        onSuccess={() => {
          onDataMutated();
        }}
      />
    </>
  );
}
