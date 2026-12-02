'use client';

import { useQuery } from '@tanstack/react-query';
import { getFinanceAuditLogs } from '@/actions/finance';
import { TabState, Tag } from '@/components-remake';
import { FINANCE_AUDIT_ACTION_MAP, FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import type { FinanceAuditLog } from '@/types';

const formatLogTime = (createdAt: string) => createdAt.slice(0, 16).replace('T', ' ');

function HistoryItem({ log }: { log: FinanceAuditLog }) {
  const meta = FINANCE_AUDIT_ACTION_MAP[log.action];
  return (
    <li className="space-y-1 border-b border-slate-100 py-2.5 last:border-0">
      <div className="flex flex-wrap items-center gap-2">
        <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>{meta?.shortLabel ?? log.action}</Tag>
        <span className="font-mono text-xs text-slate-500">{formatLogTime(log.createdAt)}</span>
        <span className="text-xs font-medium text-slate-700">{log.actorName || log.actorId || 'Hệ thống'}</span>
      </div>
      {log.reason && <p className="text-sm text-slate-800 [overflow-wrap:anywhere]">{log.reason}</p>}
    </li>
  );
}

/** Lịch sử thay đổi (khai báo, sửa, điều chỉnh, thanh lý) của một tài sản, đọc từ nhật ký kiểm toán */
export function FixedAssetHistory({ assetId }: { assetId: number }) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['finance', 'audit-logs', 'fixed_asset', assetId],
    queryFn: () => getFinanceAuditLogs({ entityType: 'fixed_asset', entityId: String(assetId), limit: 50 }),
  });
  const logs = data?.items ?? [];

  return (
    <TabState
      loading={isLoading}
      error={isError}
      onRetry={() => refetch()}
      empty={logs.length === 0}
      emptyText="Chưa có thay đổi nào được ghi nhận."
    >
      <ul>
        {logs.map((log) => (
          <HistoryItem key={log.id} log={log} />
        ))}
      </ul>
    </TabState>
  );
}
