'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { Tag } from '@/components-remake';
import { VOUCHER_STATUS_MAP } from '@/config/finance';
import { FINANCE_IMPORT_ROW_STATE_MAP } from '@/config/finance-excel-io';
import type { ImportGroup } from '@/hooks/finance/use-import-session';
import type { Account, ImportIssue, ImportResolution, VoucherImportRow, VoucherStatus, VoucherType } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { AccountSelectCell, buildAccountOptions } from './account-select-cell';
import { CellCheck, CellDate, CellNumber, CellSelect, CellText, hasFieldError } from './cell-input';
import { ImportIssueList } from './import-issue-cell';
import { ImportResolutionSelect } from './import-resolution-select';

const LINE_FIELDS = new Set(['lineDescription', 'debitAccountCode', 'creditAccountCode', 'amount', 'projectCode', 'costItemCode']);
const LINE_HEAD = ['Diễn giải dòng', 'TK Nợ', 'TK Có', 'Số tiền', 'Mã công trình', 'Mã khoản mục', ''];

interface Props {
  groups: ImportGroup<VoucherImportRow>[];
  failedByKey: Record<string, string>;
  accounts: Account[];
  typeOptions: Array<{ value: VoucherType; label: string }>;
  canUpdate: boolean;
  onUpdateRow: (rowKey: string, patch: Partial<VoucherImportRow>) => void;
  onUpdateGroup: (groupKey: string, patch: Partial<VoucherImportRow>) => void;
  onResolution: (groupKey: string, resolution: ImportResolution) => void;
  onRemoveGroup: (groupKey: string) => void;
  onRemoveRow: (rowKey: string) => void;
  onAddLine: (header: VoucherImportRow) => void;
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={className}>
      <span className="mb-0.5 block text-[11px] font-medium text-slate-500">{label}</span>
      {children}
    </label>
  );
}

function existingStatusLabel(status: string): string {
  return VOUCHER_STATUS_MAP[status as VoucherStatus]?.shortLabel ?? status;
}

/** Lỗi ở cấp phiếu: bỏ lỗi thuộc riêng một dòng định khoản, gộp trùng giữa các dòng */
function headerIssues(rows: VoucherImportRow[]): ImportIssue[] {
  const seen = new Set<string>();
  const out: ImportIssue[] = [];
  for (const r of rows) {
    for (const i of r.issues) {
      if (i.field && LINE_FIELDS.has(i.field)) continue;
      const k = `${i.code}|${i.field}|${i.message}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push(i);
      }
    }
  }
  return out;
}

const lineIssues = (row: VoucherImportRow) => row.issues.filter((i) => i.field && LINE_FIELDS.has(i.field));

/** Bảng sửa trực tiếp phiếu: mỗi nhóm là một phiếu (các dòng định khoản cùng số phiếu), bật/tắt từng nhóm */
export function VoucherImportTable(props: Props) {
  const { groups, failedByKey, accounts, typeOptions, canUpdate } = props;
  const accountSet = useMemo(() => buildAccountOptions(accounts), [accounts]);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  return (
    <div className="space-y-3">
      {groups.map((g) => {
        const head = g.rows[0];
        const rowKey = head.rowKey;
        const state = FINANCE_IMPORT_ROW_STATE_MAP[g.state];
        const isCollapsed = collapsed.has(rowKey);
        const total = g.rows.reduce((s, r) => s + r.amount, 0);
        const setHead = (patch: Partial<VoucherImportRow>) => props.onUpdateGroup(g.key, patch);
        const bad = (field: string) => g.rows.some((r) => hasFieldError(r.issues, field));
        const groupIssues = headerIssues(g.rows);
        const groupFailed = g.rows.map((r) => failedByKey[r.rowKey]).find(Boolean);
        return (
          <section key={rowKey} className="space-y-2 rounded-block border border-slate-200/80 bg-white p-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-expanded={!isCollapsed}
                aria-label={isCollapsed ? 'Mở các dòng định khoản' : 'Thu gọn các dòng định khoản'}
                onClick={() => toggle(rowKey)}
                className="inline-flex size-8 flex-none items-center justify-center rounded-control text-slate-500 hover:bg-slate-100"
              >
                {isCollapsed ? <ChevronRight size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
              </button>
              <Tag tone={state.tone}>{state.label}</Tag>
              <span className="min-w-0 flex-1 truncate text-xs text-slate-600">
                {`${g.rows.length} dòng định khoản, tổng `}
                <span className="font-mono tabular-nums">{formatCurrency(total)}</span>
              </span>
              <button
                type="button"
                aria-label={`Bỏ phiếu ${head.voucherNo || 'chưa có số'} khỏi lô`}
                onClick={() => props.onRemoveGroup(g.key)}
                className="inline-flex size-8 flex-none items-center justify-center rounded-control text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={14} aria-hidden />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-6">
              <Field label="Số phiếu">
                <CellText
                  mono
                  label="Số phiếu"
                  value={head.voucherNo}
                  placeholder="Để trống: hệ thống tự cấp khi duyệt"
                  onChange={(v) => setHead({ voucherNo: v })}
                  invalid={bad('voucherNo')}
                />
              </Field>
              <Field label="Loại phiếu">
                <CellSelect label="Loại phiếu" value={head.voucherType} options={typeOptions} onChange={(v) => setHead({ voucherType: v })} invalid={bad('voucherType')} />
              </Field>
              <Field label="Ngày chứng từ">
                <CellDate label="Ngày chứng từ" value={head.voucherDate} onChange={(v) => setHead({ voucherDate: v })} invalid={bad('voucherDate')} />
              </Field>
              <Field label="Ngày ghi sổ">
                <CellDate label="Ngày ghi sổ" value={head.postingDate} onChange={(v) => setHead({ postingDate: v })} invalid={bad('postingDate')} />
              </Field>
              <Field label="Diễn giải chung" className="col-span-2">
                <CellText label="Diễn giải chung" value={head.description} onChange={(v) => setHead({ description: v })} invalid={bad('description')} />
              </Field>
              <Field label="Người nộp/nhận">
                <CellText label="Người nộp hoặc nhận" value={head.contactName ?? ''} onChange={(v) => setHead({ contactName: v || null })} />
              </Field>
              <Field label="MST đối tác">
                <CellText mono label="MST đối tác" value={head.partnerTaxCode ?? ''} onChange={(v) => setHead({ partnerTaxCode: v || null })} />
              </Field>
              <Field label="Số TK ngân hàng">
                <CellText mono label="Số tài khoản ngân hàng" value={head.bankAccountNumber ?? ''} onChange={(v) => setHead({ bankAccountNumber: v || null })} invalid={bad('bankAccountNumber')} />
              </Field>
              <Field label="Có hóa đơn hợp lệ">
                <div className="flex h-8 items-center">
                  <CellCheck label="Có hóa đơn hợp lệ" checked={head.hasValidInvoice} onChange={(v) => setHead({ hasValidInvoice: v })} />
                </div>
              </Field>
            </div>

            <ImportIssueList issues={groupIssues} failedMessage={groupFailed} />
            {head.duplicate && (
              <ImportResolutionSelect
                duplicate={head.duplicate}
                resolution={head.resolution}
                canUpdate={canUpdate}
                allowUpdateStatus={false}
                existingText={`Đã có phiếu ${head.duplicate.existingLabel} (${existingStatusLabel(head.duplicate.existingStatus)}).`}
                onChange={(r) => props.onResolution(g.key, r)}
                onRemove={() => props.onRemoveGroup(g.key)}
              />
            )}

            {!isCollapsed && (
              <div className="overflow-x-auto rounded-control border border-slate-100">
                <table className="w-full min-w-[64rem] border-collapse text-xs">
                  <caption className="sr-only">{`Các dòng định khoản của phiếu ${head.voucherNo}`}</caption>
                  <thead className="bg-slate-50 text-left font-semibold text-slate-600">
                    <tr>
                      {LINE_HEAD.map((h, i) => (
                        <th key={i} scope="col" className="whitespace-nowrap px-2 py-1.5">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  {g.rows.map((r) => {
                    const lineBad = (field: string) => hasFieldError(r.issues, field);
                    const issues = lineIssues(r);
                    return (
                      <tbody key={r.rowKey} className="border-t border-slate-100 align-top">
                        <tr>
                          <td className="px-1 py-1">
                            <CellText label="Diễn giải dòng" value={r.lineDescription} onChange={(v) => props.onUpdateRow(r.rowKey, { lineDescription: v })} invalid={lineBad('lineDescription')} className="min-w-48" />
                          </td>
                          <td className="px-1 py-1">
                            <AccountSelectCell label="Tài khoản Nợ" rowKey={r.rowKey} field="debitAccountCode" value={r.debitAccountCode} accountSet={accountSet} invalid={lineBad('debitAccountCode')} onUpdateRow={props.onUpdateRow} />
                          </td>
                          <td className="px-1 py-1">
                            <AccountSelectCell label="Tài khoản Có" rowKey={r.rowKey} field="creditAccountCode" value={r.creditAccountCode} accountSet={accountSet} invalid={lineBad('creditAccountCode')} onUpdateRow={props.onUpdateRow} />
                          </td>
                          <td className="px-1 py-1">
                            <CellNumber label="Số tiền" value={r.amount} onChange={(v) => props.onUpdateRow(r.rowKey, { amount: v })} invalid={lineBad('amount')} className="w-32" />
                          </td>
                          <td className="px-1 py-1">
                            <CellText mono label="Mã công trình" value={r.projectCode ?? ''} onChange={(v) => props.onUpdateRow(r.rowKey, { projectCode: v || null })} invalid={lineBad('projectCode')} className="w-28" />
                          </td>
                          <td className="px-1 py-1">
                            <CellText mono label="Mã khoản mục chi phí" value={r.costItemCode ?? ''} onChange={(v) => props.onUpdateRow(r.rowKey, { costItemCode: v || null })} invalid={lineBad('costItemCode')} className="w-28" />
                          </td>
                          <td className="px-1 py-1">
                            <button
                              type="button"
                              aria-label="Bỏ dòng định khoản"
                              onClick={() => props.onRemoveRow(r.rowKey)}
                              className="inline-flex size-8 items-center justify-center rounded-control text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={14} aria-hidden />
                            </button>
                          </td>
                        </tr>
                        {issues.length > 0 && (
                          <tr>
                            <td colSpan={LINE_HEAD.length} className="px-2 pb-1.5">
                              <ImportIssueList issues={issues} />
                            </td>
                          </tr>
                        )}
                      </tbody>
                    );
                  })}
                </table>
                <button
                  type="button"
                  onClick={() => props.onAddLine(head)}
                  className="m-1.5 inline-flex min-h-8 items-center gap-1 rounded-control px-2 text-xs font-medium text-primary hover:bg-primary/5"
                >
                  <Plus size={13} aria-hidden />
                  Thêm dòng định khoản
                </button>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
