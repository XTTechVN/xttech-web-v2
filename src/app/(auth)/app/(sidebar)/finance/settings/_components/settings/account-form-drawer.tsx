'use client';

import React from 'react';
import { FormDrawer } from '@/components/finance/shared';
import type { Account } from '@/types';
import { AccountFormBody } from './account-form-body';

export interface AccountFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: Account | null;
  defaultParentId?: number | null;
  accounts?: Account[];
  onSuccess?: (account: Account) => void;
}

export function AccountFormDrawer({
  isOpen,
  onClose,
  initialData,
  defaultParentId,
  accounts,
  onSuccess,
}: AccountFormDrawerProps) {
  return (
    <FormDrawer
      isOpen={isOpen}
      onClose={onClose}
      width={640}
      title={initialData ? `Sửa tài khoản ${initialData.accountCode}` : 'Thêm Tài khoản Kế toán'}
    >
      {(form) => (
        <AccountFormBody
          key={`${initialData?.id ?? 'new'}-${defaultParentId ?? ''}`}
          initialData={initialData}
          defaultParentId={defaultParentId}
          accounts={accounts}
          onSuccess={onSuccess}
          {...form}
        />
      )}
    </FormDrawer>
  );
}
