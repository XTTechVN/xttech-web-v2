'use client';

import React, { useMemo } from 'react';
import { ChevronDown, ChevronRight, Edit3, Plus, Trash2 } from 'lucide-react';
import { IconAction, Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { ACCOUNT_CATEGORY_MAP, ACCOUNT_NATURE_MAP, FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import { useCan } from '@/hooks';
import type { Account } from '@/types';
import { cn } from '@/utils';
import type { FlattenedAccountRow } from '../../_utils';
import { formatAccountTrackFlags } from './settings.constants';

interface CoaTreeTableProps {
  rows: FlattenedAccountRow[];
  onToggleExpand: (id: number) => void;
  onCreateAccount: (parentAccount?: Account) => void;
  onEditAccount: (account: Account) => void;
  onDeleteAccount: (account: Account) => void;
}

const COLUMN_COUNT = 7;
// Số hiệu TK, Tên TK (phần còn lại), Tính chất, Nhóm TK, Theo dõi chi tiết, Trạng thái, Thao tác
const COLS = ['w-[16%]', '', 'w-[10%]', 'w-[12%]', 'w-[15%]', 'w-[10%]', 'w-[11%]'];

export function CoaTreeTable({
  rows,
  onToggleExpand,
  onCreateAccount,
  onEditAccount,
  onDeleteAccount,
}: CoaTreeTableProps) {
  const canManage = useCan().can('finance_setting:manage');
  const postableCount = useMemo(() => rows.filter((r) => r.node.isPostable).length, [rows]);

  return (
    <LedgerTable caption="Hệ thống tài khoản kế toán phân cấp" cols={COLS} tableClassName="min-w-[72rem]">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          <th className={LEDGER_CLASS.th}>Số hiệu TK</th>
          <th className={LEDGER_CLASS.th}>Tên tài khoản</th>
          <th className={LEDGER_CLASS.th}>Tính chất</th>
          <th className={LEDGER_CLASS.th}>Nhóm TK</th>
          <th className={LEDGER_CLASS.th}>Theo dõi chi tiết</th>
          <th className={cn(LEDGER_CLASS.th, 'text-center')}>Trạng thái</th>
          <th className={cn(LEDGER_CLASS.th, 'text-right')}>Thao tác</th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={COLUMN_COUNT} className="p-8 text-center text-slate-500">
              Không tìm thấy tài khoản nào khớp bộ lọc.
            </td>
          </tr>
        ) : (
          rows.map(({ node, depth, hasChildren, isExpanded }) => {
            const natureMeta = ACCOUNT_NATURE_MAP[node.nature];
            const catMeta = ACCOUNT_CATEGORY_MAP[node.category];
            const trackFlags = formatAccountTrackFlags(node);
            const isParent = !node.isPostable;

            return (
              <tr key={node.id} className={cn(LEDGER_CLASS.row, isParent && 'bg-slate-50/60')}>
                <td className={cn(LEDGER_CLASS.td, 'whitespace-nowrap')}>
                  <div className="flex items-center gap-1.5" style={{ paddingLeft: `${depth * 18}px` }}>
                    {hasChildren ? (
                      <button
                        type="button"
                        aria-label={isExpanded ? 'Thu gọn' : 'Mở rộng'}
                        aria-expanded={isExpanded}
                        onClick={() => onToggleExpand(node.id)}
                        className="cursor-pointer rounded p-0.5 text-slate-500 active:bg-slate-200 md:hover:bg-slate-200"
                      >
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                    ) : (
                      <span className="inline-block w-4" />
                    )}
                    <span className={cn('font-mono', isParent ? 'font-bold text-primary' : 'font-semibold text-slate-900')}>
                      {node.accountCode}
                    </span>
                  </div>
                </td>
                <td className={LEDGER_CLASS.td}>
                  <div className={cn(isParent ? 'font-bold text-slate-900' : 'text-slate-800')}>{node.name}</div>
                  {node.englishName && <div className="text-xs text-slate-400">{node.englishName}</div>}
                </td>
                <td className={LEDGER_CLASS.td}>
                  <Tag tone={natureMeta ? FINANCE_BADGE_TONE_MAP[natureMeta.variant] : 'slate'}>
                    {natureMeta?.shortLabel || node.nature}
                  </Tag>
                </td>
                <td className={LEDGER_CLASS.td}>
                  <Tag tone={catMeta ? FINANCE_BADGE_TONE_MAP[catMeta.variant] : 'slate'}>
                    {catMeta?.shortLabel || node.category}
                  </Tag>
                </td>
                <td className={LEDGER_CLASS.td}>
                  <div className="flex flex-wrap gap-1">
                    {trackFlags.length === 0 ? (
                      <span className="text-slate-400">---</span>
                    ) : (
                      trackFlags.map((flag) => <Tag key={flag}>{flag}</Tag>)
                    )}
                  </div>
                </td>
                <td className={cn(LEDGER_CLASS.td, 'text-center')}>
                  <Tag tone={node.isActive ? 'green' : 'slate'}>{node.isActive ? 'Đang dùng' : 'Ngưng'}</Tag>
                </td>
                <td className={cn(LEDGER_CLASS.td, 'text-right')}>
                  <div className="ml-auto flex flex-wrap items-center justify-end">
                    {canManage && (
                      <>
                        <IconAction label="Thêm tài khoản con" onClick={() => onCreateAccount(node)}>
                          <Plus size={16} />
                        </IconAction>
                        <IconAction label="Sửa tài khoản" onClick={() => onEditAccount(node)}>
                          <Edit3 size={16} />
                        </IconAction>
                        {!node.isSystem && !hasChildren && (
                          <IconAction label="Xóa tài khoản" danger onClick={() => onDeleteAccount(node)}>
                            <Trash2 size={16} />
                          </IconAction>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </tbody>
      <tfoot className={LEDGER_CLASS.foot}>
        <tr>
          <td colSpan={COLUMN_COUNT} className={LEDGER_CLASS.th}>
            Tổng số: {rows.length} bản ghi ({postableCount} tài khoản chi tiết được phép hạch toán)
          </td>
        </tr>
      </tfoot>
    </LedgerTable>
  );
}
