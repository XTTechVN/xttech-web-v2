'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, ConfirmDelete } from '@/components-remake';
import { POSITION_BOM_BLOCKED_REASON_MAP } from '@/config/project';
import type { PositionBomStatus } from '@/types';

interface PositionBomStaleBannerProps {
  status: PositionBomStatus;
  hasUnsavedChanges: boolean;
  isSyncing: boolean;
  onSync: () => void;
}

const formatKg = (value: number) => `${value.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} kg`;

export function PositionBomStaleBanner({ status, hasUnsavedChanges, isSyncing, onSync }: PositionBomStaleBannerProps) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <div className="m-3 flex flex-col gap-2 rounded-control border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 md:flex-row md:items-center">
      <AlertTriangle size={18} className="flex-none text-amber-600" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-medium">BOM đã lưu của cửa này đang cũ. Báo giá và sản xuất vẫn dùng số cũ.</p>
        <p className="tabular-nums">
          Nhôm đã lưu: {formatKg(status.currentAluminumKg)}
          {status.newAluminumKg !== null && ` · Tính lại: ${formatKg(status.newAluminumKg)}`}
        </p>
        {status.blockedReason ? (
          <p>{POSITION_BOM_BLOCKED_REASON_MAP[status.blockedReason]}</p>
        ) : (
          hasUnsavedChanges && <p>Lưu thiết kế để cập nhật BOM.</p>
        )}
      </div>
      {!status.blockedReason && (
        <Button
          loading={isSyncing}
          disabled={hasUnsavedChanges}
          onClick={() => (status.isContracted ? setIsConfirmOpen(true) : onSync())}
        >
          Đồng bộ
        </Button>
      )}
      <ConfirmDelete
        isOpen={isConfirmOpen}
        title="Đồng bộ BOM cửa đã ký hợp đồng"
        pending={isSyncing}
        confirmLabel="Đồng bộ"
        warning=""
        tone="primary"
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => {
          setIsConfirmOpen(false);
          onSync();
        }}
      >
        Cửa này đã ký hợp đồng. Sau khi đồng bộ, lệnh sản xuất có thể bị chặn đến khi ký hợp đồng thay thế.
      </ConfirmDelete>
    </div>
  );
}
