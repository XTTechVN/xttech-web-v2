'use client';

import { Alert } from '@/components';
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerSection,
  TabState,
} from '@/components-remake';
import { useFixedAsset, useFixedAssetSchedule } from '@/hooks/finance';
import type { FixedAsset } from '@/types';
import { dedupeIssues } from '@/utils/finance';
import { FixedAssetInfoSections } from './fixed-asset-detail-sections';
import { FixedAssetHistory } from './fixed-asset-history';
import { FixedAssetScheduleTable } from './fixed-asset-schedule-table';

interface Props {
  /** Tài sản đang xem; null = đóng */
  assetId: number | null;
  onClose: () => void;
  /** Nút hành động ở chân drawer (sửa, điều chỉnh, thanh lý...); bỏ trống = chỉ đọc (báo cáo) */
  renderActions?: (asset: FixedAsset) => React.ReactNode;
  /** Hiện lịch sử thay đổi (cần quyền xem nhật ký kiểm toán tài chính) */
  showHistory?: boolean;
}

/** Xem chi tiết tài sản + lịch khấu hao; dùng chung cho Thiết lập và Báo cáo */
export function FixedAssetDetailDrawer({ assetId, onClose, renderActions, showHistory = false }: Props) {
  const asset = useFixedAsset(assetId);
  const schedule = useFixedAssetSchedule(assetId);
  const data = asset.data;
  const scheduleRows = schedule.data?.rows ?? [];
  const warnings = dedupeIssues(schedule.data?.warnings ?? []);
  const actions = data && renderActions ? renderActions(data) : null;

  return (
    <Drawer isOpen={assetId !== null} onClose={onClose} label="Chi tiết tài sản cố định" width={560}>
      <DrawerHeader
        compact
        title={data ? `${data.name} (${data.code})` : 'Tài sản cố định'}
        onClose={onClose}
      />
      <DrawerBody>
        <div className="pt-4">
          <TabState
            loading={asset.isLoading}
            error={asset.isError}
            onRetry={() => asset.refetch()}
            empty={!data}
            emptyText="Không tìm thấy tài sản."
          >
            {data && (
              <>
                <FixedAssetInfoSections asset={data} />

                <DrawerSection title="Lịch khấu hao" hint="đã ghi sổ và dự kiến">
                  {warnings.map((w) => (
                    <Alert key={`${w.code}-${w.message}`} variant="warning">
                      {w.message}
                    </Alert>
                  ))}
                  <TabState
                    loading={schedule.isLoading}
                    error={schedule.isError}
                    onRetry={() => schedule.refetch()}
                    empty={scheduleRows.length === 0}
                    emptyText="Tài sản này không có lịch khấu hao."
                  >
                    <FixedAssetScheduleTable
                      rows={scheduleRows}
                      caption={`Lịch khấu hao của tài sản ${data.code}`}
                    />
                  </TabState>
                </DrawerSection>

                {showHistory && (
                  <DrawerSection title="Lịch sử thay đổi">
                    <FixedAssetHistory assetId={data.id} />
                  </DrawerSection>
                )}
              </>
            )}
          </TabState>
        </div>
      </DrawerBody>
      {actions && (
        <DrawerFooter>
          <div className="flex flex-wrap justify-end gap-2">{actions}</div>
        </DrawerFooter>
      )}
    </Drawer>
  );
}
