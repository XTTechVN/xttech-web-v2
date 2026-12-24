'use client';

import React from 'react';
import { ConfirmDelete, InfoRow } from '@/components-remake';
import type { ProjectDetail } from '@/types';

interface QuotationFirstSaveDialogProps {
  isOpen: boolean;
  project?: ProjectDetail;
  onClose: () => void;
  onConfirm: () => void;
}

/** Cảnh báo trước lần lập báo giá đầu tiên: thông tin dự án sẽ bị khóa */
export function QuotationFirstSaveDialog({ isOpen, project, onClose, onConfirm }: QuotationFirstSaveDialogProps) {
  return (
    <ConfirmDelete
      isOpen={isOpen}
      title="Lập báo giá?"
      pending={false}
      confirmLabel="Lập báo giá"
      warning=""
      tone="primary"
      onClose={onClose}
      onConfirm={onConfirm}
    >
      <p>
        Sau khi lập báo giá, bạn <strong className="text-slate-900">không thể sửa thông tin dự án</strong> gồm tên
        dự án, khách hàng và địa chỉ. Hãy kiểm tra lại:
      </p>
      <div className="mt-3 rounded-control bg-slate-50 px-3 py-1 [overflow-wrap:anywhere]">
        <InfoRow label="Tên dự án">{project?.name || 'Chưa có'}</InfoRow>
        <InfoRow label="Khách hàng">{project?.customer?.name || 'Chưa có'}</InfoRow>
        <InfoRow label="Địa chỉ">{project?.address || 'Chưa có'}</InfoRow>
      </div>
    </ConfirmDelete>
  );
}
