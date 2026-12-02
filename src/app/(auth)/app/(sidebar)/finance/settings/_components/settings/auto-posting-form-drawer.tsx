'use client';

import React from 'react';
import { FormDrawer } from '@/components/finance/shared';
import type { AccountingRegime, AutoPostingTemplate } from '@/types';
import { AutoPostingFormBody } from './auto-posting-form-body';

export interface AutoPostingFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: AutoPostingTemplate | null;
  defaultRegime?: AccountingRegime;
  onSuccess?: (template: AutoPostingTemplate) => void;
}

export function AutoPostingFormDrawer({
  isOpen,
  onClose,
  initialData,
  defaultRegime,
  onSuccess,
}: AutoPostingFormDrawerProps) {
  return (
    <FormDrawer
      isOpen={isOpen}
      onClose={onClose}
      width={640}
      title={initialData ? `Sửa Mẫu định khoản ${initialData.code}` : 'Thêm Mẫu Định Khoản Nhanh'}
    >
      {(form) => (
        <AutoPostingFormBody
          key={`${initialData?.id ?? 'new'}-${defaultRegime ?? 'tt99'}`}
          initialData={initialData}
          defaultRegime={defaultRegime}
          onSuccess={onSuccess}
          {...form}
        />
      )}
    </FormDrawer>
  );
}
