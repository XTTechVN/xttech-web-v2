'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Drawer, DrawerBody, DrawerHeader } from '@/components-remake';
import { getPlatformOrgAssistantUsage } from '@/actions';
import { currentMonth } from '@/utils';
import { AssistantUsage } from './assistant-usage';
import { StatTile, TileAction } from './stat-tile';

const WARN_RATIO = 0.8;
const num = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

// Ô chi phí trợ lý tháng này; bảng theo tháng, công cụ, chấm điểm mở trong ngăn
export function AssistantTiles({ orgId }: { orgId: number }) {
  const [open, setOpen] = useState(false);
  const month = currentMonth();
  const usage = useQuery({ queryKey: ['platform-org-assistant-usage', orgId, month], queryFn: () => getPlatformOrgAssistantUsage(orgId, month) });
  const u = usage.data;
  const ratio = u && u.budgetUsd > 0 ? u.costUsd / u.budgetUsd : 0;
  const empty = usage.isError ? 'Không tải được' : '…';
  const close = () => setOpen(false);

  return (
    <>
      <StatTile
        label="Chi phí AI tháng"
        value={u ? num(u.costUsd) : '—'}
        suffix={u ? `/ ${num(u.budgetUsd)} USD` : undefined}
        ratio={ratio}
        tone={ratio >= WARN_RATIO ? 'warn' : 'primary'}
        note={u ? `${num(u.userMessages)} tin · ${num(u.activeUsers)} người dùng · ${num(u.failedAnswers)} lỗi` : empty}
        action={<TileAction onClick={() => setOpen(true)}>Chi tiết</TileAction>}
      />
      <Drawer isOpen={open} onClose={close} label="Mức dùng trợ lý">
        {open && (
          <>
            <DrawerHeader compact title="Mức dùng trợ lý" onClose={close} />
            <DrawerBody>
              <AssistantUsage orgId={orgId} />
            </DrawerBody>
          </>
        )}
      </Drawer>
    </>
  );
}
