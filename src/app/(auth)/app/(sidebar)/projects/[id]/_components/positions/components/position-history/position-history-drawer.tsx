'use client';

import React from 'react';
import { DrawerHeader, SideDrawer } from '@/components-remake';
import type { ProjectDoorPosition } from '@/types';
import { PositionHistoryTimeline } from './position-history-timeline';

interface PositionHistoryDrawerProps {
  /** Cửa đang xem; null = đóng */
  position: ProjectDoorPosition | null;
  onClose: () => void;
}

/** Drawer con "Lịch sử" của một cửa, mở từ drawer quản lý nhóm */
export function PositionHistoryDrawer({ position, onClose }: PositionHistoryDrawerProps) {
  return (
    <SideDrawer isOpen={Boolean(position)} onClose={onClose} label="Lịch sử bộ cửa">
      {position && (
        <div className="w-full md:w-110">
          <DrawerHeader compact title={`Lịch sử cửa ${position.code}`} onClose={onClose} />
          <PositionHistoryTimeline key={position.id} projectId={position.projectId} positionId={position.id} />
        </div>
      )}
    </SideDrawer>
  );
}
