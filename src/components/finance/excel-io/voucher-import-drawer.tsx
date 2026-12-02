'use client';

import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import {
  commitVoucherImport,
  downloadVoucherTemplate,
  previewVoucherImport,
  validateVoucherImport,
} from '@/actions/finance';
import { VOUCHER_TYPE_MAP } from '@/config/finance';
import { VOUCHER_GROUP_MAP, VOUCHER_IMPORT_TYPES } from '@/config/finance-excel-io';
import { todayIso } from '@/components-remake/date-time-utils';
import { useCan } from '@/hooks';
import { useFinanceAccounts } from '@/hooks/finance/use-finance-master';
import { useImportSession } from '@/hooks/finance/use-import-session';
import type { FinanceImportCommitResponse, FinanceVoucherGroup, VoucherImportRow } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import { formatVoucherTypeCounts } from './voucher-type-counts';
import { ImportCommitResultDrawer } from './import-commit-result-drawer';
import { ImportExcelDrawer } from './import-excel-drawer';
import { VoucherImportTable } from './voucher-import-table';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Tab đang mở: chỉ dùng để chọn loại phiếu mặc định cho dòng thêm tay */
  voucherGroup: FinanceVoucherGroup;
  /** Làm mới danh sách phiếu sau khi duyệt */
  onImported: () => void;
}

/** Các dòng cùng số phiếu gộp thành một phiếu; dòng chưa có số gom theo groupKey (mỗi phiếu thêm tay một khối riêng) */
const groupKeyOf = (row: VoucherImportRow) => row.voucherNo.trim() || row.groupKey || row.rowKey;

function blankRow(rowKey: string, voucherType: VoucherImportRow['voucherType']): VoucherImportRow {
  return {
    rowKey,
    sourceRow: null,
    voucherNo: '',
    groupKey: `g-${rowKey}`,
    voucherType,
    voucherDate: null,
    postingDate: null,
    description: '',
    contactName: null,
    contactAddress: null,
    partnerTaxCode: null,
    bankAccountNumber: null,
    hasValidInvoice: false,
    lineDescription: '',
    debitAccountCode: '',
    creditAccountCode: '',
    amount: 0,
    projectCode: null,
    costItemCode: null,
    resolution: 'create',
    issues: [],
    duplicate: null,
  };
}

/** Nhập luôn gửi nhóm `all`: mọi tab nhận mọi loại phiếu, server phân loại theo cột Loại phiếu */
const IMPORT_GROUP: FinanceVoucherGroup = 'all';
const TYPE_OPTIONS = VOUCHER_IMPORT_TYPES.map((value) => ({ value, label: VOUCHER_TYPE_MAP[value].label }));

const INTRO = (
  <>
    <p>Nhập được mọi loại phiếu (tiền mặt, ngân hàng, tổng hợp); hệ thống phân loại theo cột <strong>Loại phiếu</strong>.</p>
    <p>
      1. Bấm <strong>Tải file mẫu</strong> và điền phiếu: mỗi dòng là một dòng định khoản, các dòng cùng <strong>Số phiếu</strong> gộp
      thành một phiếu (dòng có chữ [VÍ DỤ] ở cột Ghi chú sẽ bị bỏ qua).
    </p>
    <p>2. Chọn file để xem trước, sửa trực tiếp các ô lỗi và xử lý phiếu trùng số (Xóa khỏi lô hoặc Ghi đè phiếu nháp).</p>
    <p>Để trống <strong>Số phiếu</strong>: hệ thống tự cấp số khi duyệt.</p>
    <p>3. Bấm Duyệt nhập: phiếu được tạo ở trạng thái Nháp, chưa ghi sổ.</p>
  </>
);

export function VoucherImportDrawer({ isOpen, onClose, voucherGroup, onImported }: Props) {
  const { can } = useCan();
  const accounts = useFinanceAccounts(can('finance:read'));
  const queryClient = useQueryClient();
  const defaultType = VOUCHER_GROUP_MAP[voucherGroup].defaultType;
  const [file, setFile] = useState<File | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [result, setResult] = useState<FinanceImportCommitResponse | null>(null);
  const counter = useRef(0);

  const session = useImportSession<VoucherImportRow>({
    groupKeyOf,
    validate: async (rows, signal) => (await validateVoucherImport(IMPORT_GROUP, rows, signal)).rows,
    commit: (rows) => commitVoucherImport(IMPORT_GROUP, rows),
  });

  const handleFile = async (next: File) => {
    setFile(next);
    setPreviewing(true);
    try {
      const res = await previewVoucherImport(next, IMPORT_GROUP);
      session.load(res.rows);
    } catch (err) {
      showErrorToast(err, 'Không thể đọc file Excel phiếu');
    } finally {
      setPreviewing(false);
    }
  };

  const handleCommit = async () => {
    try {
      const res = await session.commitValid();
      onImported();
      void queryClient.invalidateQueries({ queryKey: ['finance'] });
      setResult(res);
      if (res.failedCount === 0) {
        const split = formatVoucherTypeCounts(res.typeCounts);
        showSuccessToast(`Đã nhập ${res.createdCount + res.overwrittenCount} phiếu${split ? `: ${split}` : ''}`);
      }
    } catch (err) {
      showErrorToast(err, 'Không thể lưu phiếu từ file Excel');
    }
  };

  const nextKey = () => {
    counter.current += 1;
    return `new-${counter.current}`;
  };

  /** Phiếu mới: ngày mặc định hôm nay, loại theo tab, Số phiếu để trống cho server cấp khi duyệt */
  const handleAddVoucher = () => {
    const today = todayIso();
    session.addRow({ ...blankRow(nextKey(), defaultType), voucherDate: today, postingDate: today }, { pristine: true });
  };

  return (
    <>
      <ImportExcelDrawer
        isOpen={isOpen}
        onClose={onClose}
        title="Nhập Excel phiếu (mọi loại phiếu)"
        noun="phiếu"
        previewing={previewing}
        fileName={file?.name ?? null}
        onPickFile={(f) => void handleFile(f)}
        onDownloadTemplate={() => downloadVoucherTemplate(IMPORT_GROUP)}
        onAddRow={handleAddVoucher}
        onClear={session.clearAll}
        hasRows={session.rows.length > 0}
        counts={session.counts}
        filter={session.filter}
        onFilterChange={session.setFilter}
        validating={session.validating}
        page={session.page}
        pageCount={session.pageCount}
        onPageChange={session.setPage}
        committableCount={session.committableCount}
        skippedCount={session.skippedCount}
        committing={session.committing}
        onCommit={handleCommit}
        intro={INTRO}
        note={
          <p className="flex items-start gap-1.5 rounded-control bg-slate-50 p-2 text-xs text-slate-600">
            <Info size={14} className="mt-0.5 flex-none" aria-hidden />
            Bước xem trước chưa kiểm tra ngưỡng chi tiền mặt từ 5 triệu đồng; hệ thống chỉ đặt cờ khi tạo phiếu thật.
          </p>
        }
      >
        <VoucherImportTable
          groups={session.pageGroups}
          failedByKey={session.failedByKey}
          accounts={accounts}
          typeOptions={TYPE_OPTIONS}
          canUpdate={can('finance_voucher:update')}
          onUpdateRow={session.updateRow}
          onUpdateGroup={session.updateGroup}
          onResolution={session.setGroupResolution}
          onRemoveGroup={session.removeGroup}
          onRemoveRow={session.removeRow}
          onAddLine={(head) =>
            session.addRow({
              ...head,
              rowKey: nextKey(),
              sourceRow: null,
              lineDescription: '',
              debitAccountCode: '',
              creditAccountCode: '',
              amount: 0,
              projectCode: null,
              costItemCode: null,
              issues: [],
            })
          }
        />
      </ImportExcelDrawer>
      <ImportCommitResultDrawer response={result} noun="phiếu" onClose={() => setResult(null)} />
    </>
  );
}
