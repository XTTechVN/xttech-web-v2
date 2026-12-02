'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import {
  Button,
  DataTable,
  FilterDrawer,
  SearchField,
  TabState,
  Tag,
  type Column,
} from '@/components-remake';
import { getFinanceAuditLogs } from '@/actions';
import {
  FINANCE_AUDIT_ACTION_MAP,
  FINANCE_AUDIT_ENTITY_MAP,
  FINANCE_BADGE_TONE_MAP,
} from '@/config/finance';
import type { FinanceAuditLog } from '@/types';
import { AUDIT_LOG_FILTER_GROUPS } from './settings.constants';

const formatLogTime = (createdAt: string) => createdAt.slice(0, 19).replace('T', ' ');
const entityLabel = (log: FinanceAuditLog) => FINANCE_AUDIT_ENTITY_MAP[log.entityType] || log.entityType;

function ActionTag({ log }: { log: FinanceAuditLog }) {
  const meta = FINANCE_AUDIT_ACTION_MAP[log.action];
  return <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>{meta?.shortLabel || log.action}</Tag>;
}

const COLUMNS: Column<FinanceAuditLog>[] = [
  {
    key: 'time',
    header: 'Thời điểm',
    colClassName: 'w-[14%]',
    className: 'font-mono text-xs text-slate-500',
    render: (log) => formatLogTime(log.createdAt),
  },
  {
    key: 'actor',
    header: 'Người thực hiện',
    colClassName: 'w-[16%]',
    className: 'px-2 font-semibold text-slate-800',
    render: (log) => log.actorName || log.actorId || 'Hệ thống',
  },
  {
    key: 'action',
    header: 'Hành động',
    colClassName: 'w-[11%]',
    className: 'whitespace-nowrap px-2',
    render: (log) => <ActionTag log={log} />,
  },
  {
    key: 'entity',
    header: 'Đối tượng / ID',
    colClassName: 'w-[16%]',
    className: 'px-2',
    render: (log) => (
      <div className="flex flex-col">
        <span className="font-medium text-slate-800">{entityLabel(log)}</span>
        <span className="font-mono text-xs text-slate-500">ID: {log.entityId}</span>
      </div>
    ),
  },
  {
    key: 'reason',
    header: 'Lý do & Chi tiết',
    render: (log) => <span className="line-clamp-3 font-medium text-slate-900" title={log.reason}>{log.reason}</span>,
  },
];

export function AuditLogsSection() {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const entityType = filters.entityType || undefined;
  const action = filters.action || undefined;

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['finance', 'audit-logs', search, entityType, action],
    queryFn: () =>
      getFinanceAuditLogs({
        search: search || undefined,
        entityType,
        action,
        limit: 100,
      }),
  });

  const logs = useMemo(() => data?.items || [], [data?.items]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <SearchField
            label="Tìm nhật ký kiểm toán"
            placeholder="Tìm lý do, mã chứng từ, kỳ..."
            value={search}
            onChange={setSearch}
          />
          <FilterDrawer groups={AUDIT_LOG_FILTER_GROUPS} value={filters} onChange={setFilters} />
        </div>
        <Button
          variant="outline"
          onClick={() => refetch()}
          icon={<RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />}
        >
          {`Làm mới (${data?.meta.total ?? logs.length})`}
        </Button>
      </div>

      <TabState
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        empty={logs.length === 0}
        emptyText="Chưa có bản ghi kiểm toán nào phù hợp bộ lọc. Mọi thao tác Bỏ ghi sổ, Mở khóa kỳ, Đánh dấu nộp tờ khai thuế, Đổi phân quyền hoặc Đổi tiêu thức 627 đều tự động ghi tại đây."
      >
        <DataTable
          caption="Nhật ký kiểm toán tài chính"
          rows={logs}
          rowKey={(log) => log.id}
          columns={COLUMNS}
          tableClassName="min-w-[56rem]"
          card={(log) => (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <ActionTag log={log} />
                <span className="font-mono text-xs text-slate-500">{formatLogTime(log.createdAt)}</span>
              </div>
              <div className="text-sm font-medium text-slate-900 [overflow-wrap:anywhere]">{log.reason}</div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-800">{log.actorName || log.actorId || 'Hệ thống'}</span>
                <span>
                  {entityLabel(log)} • <span className="font-mono">ID: {log.entityId}</span>
                </span>
              </div>
            </div>
          )}
        />
      </TabState>
    </div>
  );
}
