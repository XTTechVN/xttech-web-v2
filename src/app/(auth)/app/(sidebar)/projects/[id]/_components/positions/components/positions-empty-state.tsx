'use client';

import React from 'react';
import { FolderOpen, PenTool, Plus, Store } from 'lucide-react';
import { Button } from '@/components';
import { useCan } from '@/hooks';

interface PositionsEmptyStateProps {
  currentFloorName: string;
  onOpenSupplierPicker: () => void;
  onOpenDrawInit: () => void;
  onOpenTemplatePicker: () => void;
}

export function PositionsEmptyState({
  currentFloorName,
  onOpenSupplierPicker,
  onOpenDrawInit,
  onOpenTemplatePicker,
}: PositionsEmptyStateProps) {
  const { can } = useCan();
  return (
    <div className="py-16 flex flex-col items-center justify-center text-center space-y-2">
      <div className="p-3 bg-slate-50 text-slate-300 rounded-full">
        <FolderOpen size={36} />
      </div>
      <p className="text-xs text-slate-500 font-medium">Chưa có vị trí cửa nào trong {currentFloorName.toLowerCase()}.</p>
      {can('door:create') && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Store size={14} />}
            onClick={onOpenSupplierPicker}
            className="text-xs font-semibold border-primary/30 text-primary hover:bg-primary/5"
          >
            Thêm cửa NCC
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<PenTool size={14} />}
            onClick={onOpenDrawInit}
            className="text-xs font-semibold border-primary/30 text-primary hover:bg-primary/5"
          >
            Vẽ cửa mới
          </Button>
          <Button variant="primary" size="sm" leftIcon={<Plus size={14} />} onClick={onOpenTemplatePicker} className="text-xs">
            Chọn mẫu cửa ngay
          </Button>
        </div>
      )}
    </div>
  );
}
