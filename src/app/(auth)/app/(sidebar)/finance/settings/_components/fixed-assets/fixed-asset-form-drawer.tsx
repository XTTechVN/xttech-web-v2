'use client';

import React from 'react';
import { FormDrawer } from '@/components/finance/shared';
import type { FixedAsset } from '@/types';
import { FixedAssetForm } from './fixed-asset-form';

export interface FixedAssetFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  /** Tài sản đang sửa; null = thêm mới */
  asset?: FixedAsset | null;
  onRequestAdjust?: (asset: FixedAsset) => void;
  onSaved?: (asset: FixedAsset) => void;
}

export function FixedAssetFormDrawer({
  isOpen,
  onClose,
  asset,
  onRequestAdjust,
  onSaved,
}: FixedAssetFormDrawerProps) {
  return (
    <FormDrawer
      isOpen={isOpen}
      onClose={onClose}
      width={680}
      title={asset ? `Sửa tài sản ${asset.code}` : 'Khai báo tài sản cố định'}
    >
      {(form) => (
        <FixedAssetForm
          key={asset?.id ?? 'new'}
          asset={asset}
          onRequestAdjust={onRequestAdjust}
          onSaved={onSaved}
          {...form}
        />
      )}
    </FormDrawer>
  );
}
