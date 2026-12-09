'use client';

import { Input } from '@/components';
import { Select } from '@/components-remake';
import type { useReceiptProject } from './use-receipt-project';

interface Props {
  project: ReturnType<typeof useReceiptProject>;
  /** Tên khách hàng / người nhận gõ tay, dùng khi phiếu không gắn dự án */
  value: string;
  onChange: (value: string) => void;
}

// Đối tượng nhận hàng của phiếu xuất: chọn dự án (khách hàng đi theo dự án) hoặc gõ tên
export function ReceiptRecipientField({ project, value, onChange }: Props) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {project.visible && (
        <Select
          label="Dự án"
          searchable
          placeholder="Chọn dự án (nếu có)"
          clearLabel={project.value ? 'Không gắn dự án' : undefined}
          loading={project.loading}
          value={project.value}
          options={project.options}
          onChange={project.select}
        />
      )}
      {project.party ? (
        <p className="text-xs text-slate-500 wrap-anywhere">
          Khách hàng: <strong className="font-semibold text-slate-900">{project.party.customerName || '–'}</strong>
        </p>
      ) : (
        <Input
          label="Khách hàng / người nhận"
          fullWidth
          maxLength={255}
          placeholder="Nhập tên (nếu có)"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
