'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Checkbox, Input, Switch } from '@/components';
import { Button, DrawerBody, DrawerFooter, Select } from '@/components-remake';
import {
  FormDrawer,
  type FormDrawerBodyProps,
  useFormDirty,
} from '@/components/finance/shared';
import { createCostItem, updateCostItem } from '@/actions/finance';
import {
  CASHFLOW_CODE_OPTIONS,
  COST_FLOW_TYPE_OPTIONS,
  COST_GROUP_OPTIONS,
} from '@/config/finance';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import type { CostFlowType, CostGroup, CostItem } from '@/types';

export interface CostItemFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: CostItem | null;
  onSuccess?: (item: CostItem) => void;
}

interface CostItemFormBodyProps extends FormDrawerBodyProps {
  initialData?: CostItem | null;
  onSuccess?: (item: CostItem) => void;
}

function CostItemFormBody({
  initialData,
  onClose,
  onCancel,
  onDirtyChange,
  onSuccess,
}: CostItemFormBodyProps) {
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const [code, setCode] = useState(initialData?.code || '');
  const [name, setName] = useState(initialData?.name || '');
  const [flowType, setFlowType] = useState<CostFlowType>(
    initialData?.flowType || 'expense',
  );
  const [costGroup, setCostGroup] = useState<CostGroup>(
    initialData?.costGroup || 'direct_material',
  );
  const [defaultIsTaxDeductible, setDefaultIsTaxDeductible] = useState(
    initialData?.defaultIsTaxDeductible ?? true,
  );
  const [defaultCashflowCode, setDefaultCashflowCode] = useState(
    initialData?.defaultCashflowCode || '',
  );
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);

  useFormDirty(
    { code, name, flowType, costGroup, defaultIsTaxDeductible, defaultCashflowCode, isActive },
    onDirtyChange,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      showErrorToast('Vui lòng nhập Mã và Tên khoản mục chi phí.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        code: code.trim(),
        name: name.trim(),
        flowType,
        costGroup,
        defaultIsTaxDeductible,
        defaultCashflowCode: defaultCashflowCode || null,
        isActive,
      };
      const saved = initialData
        ? await updateCostItem(initialData.id, payload)
        : await createCostItem(payload);
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(
        initialData ? 'Đã cập nhật khoản mục chi phí' : 'Đã thêm khoản mục chi phí',
      );
      onSuccess?.(saved);
      onClose();
    } catch (err) {
      showErrorToast(err, 'Lỗi lưu khoản mục chi phí');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-3.5 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Mã khoản mục *"
              fullWidth
              value={code}
              placeholder="VD: KM_NHOM"
              onChange={(e) => setCode(e.target.value)}
            />
            <div className="sm:col-span-2">
              <Input
                label="Tên khoản mục *"
                fullWidth
                value={name}
                placeholder="VD: Nhôm thanh định hình"
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              side
              label="Loại dòng thu/chi *"
              value={flowType}
              options={COST_FLOW_TYPE_OPTIONS}
              onChange={(value) => setFlowType(value as CostFlowType)}
            />
            <Select
              side
              label="Nhóm chi phí giá thành *"
              value={costGroup}
              options={COST_GROUP_OPTIONS}
              onChange={(value) => setCostGroup(value as CostGroup)}
            />
          </div>

          <Select
            side
            searchable
            label="Mã dòng tiền B03-DN mặc định (Tùy chọn)"
            value={defaultCashflowCode}
            options={[
              { value: '', label: '-- Tự động xác định theo TK đối ứng --' },
              ...CASHFLOW_CODE_OPTIONS,
            ]}
            onChange={setDefaultCashflowCode}
          />

          <div className="flex flex-col gap-4 py-1 sm:flex-row sm:items-center">
            <Checkbox
              label="Mặc định được tính chi phí hợp lệ TNDN"
              checked={defaultIsTaxDeductible}
              onChange={(e) => setDefaultIsTaxDeductible(e.target.checked)}
            />
            <Switch
              label="Đang hoạt động"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
          </div>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel} disabled={submitting}>
            Hủy
          </Button>
          <Button type="submit" loading={submitting} className="flex-1 md:flex-none">
            {initialData ? 'Lưu thay đổi' : 'Thêm khoản mục'}
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

export function CostItemFormDrawer({
  isOpen,
  onClose,
  initialData,
  onSuccess,
}: CostItemFormDrawerProps) {
  return (
    <FormDrawer
      isOpen={isOpen}
      onClose={onClose}
      width={560}
      title={initialData ? `Sửa Khoản mục ${initialData.code}` : 'Thêm Khoản Mục Chi Phí'}
    >
      {(form) => (
        <CostItemFormBody
          key={initialData?.id ?? 'new'}
          initialData={initialData}
          onSuccess={onSuccess}
          {...form}
        />
      )}
    </FormDrawer>
  );
}
