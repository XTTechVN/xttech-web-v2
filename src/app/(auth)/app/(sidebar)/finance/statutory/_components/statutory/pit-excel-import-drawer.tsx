'use client';

import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import { Alert } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import type { PitContractCategory, PitEntryInput } from '@/types';
import { cn, formatCurrency, showErrorToast } from '@/utils';

export interface PitExcelImportDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmImport: (rows: PitEntryInput[]) => void;
}

function normalizeCategory(raw: unknown): PitContractCategory {
  const txt = String(raw || '').toLowerCase();
  if (txt.includes('non_resident') || txt.includes('không cư trú') || txt.includes('20%')) {
    return 'non_resident';
  }
  if (txt.includes('lt_3m') || txt.includes('vãng lai') || txt.includes('10%') || txt.includes('< 3')) {
    return 'resident_lt_3m_or_non_contract';
  }
  return 'resident_gte_3m';
}

function toInt(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.max(0, Math.round(val));
  const cleaned = String(val || '').replace(/[^\d-]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : 0;
}

const TITLE = 'Nhập Bảng kê Khấu trừ Thuế TNCN từ Excel';

function PitExcelImportBody({
  onClose,
  onConfirmImport,
}: Omit<PitExcelImportDrawerProps, 'isOpen'>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [previewRows, setPreviewRows] = useState<PitEntryInput[]>([]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const firstSheet = wb.SheetNames[0];
      if (!firstSheet) {
        showErrorToast('File Excel không có sheet dữ liệu.');
        return;
      }
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], {
        defval: '',
      });
      const parsed: PitEntryInput[] = [];
      for (const r of rows) {
        const fullName = String(
          r['Họ và tên'] || r['Ho va ten'] || r['fullName'] || r['Họ tên'] || '',
        ).trim();
        if (!fullName) continue;
        const gross = toInt(r['Thu nhập chịu thuế'] ?? r['Thu nhap chiu thue'] ?? r['grossTaxableIncome']);
        const personal = toInt(r['Giảm trừ bản thân'] ?? r['personalDeduction']) || 11_000_000;
        const depCount = toInt(r['Số NPT'] ?? r['dependentCount']);
        const depDed = toInt(r['Giảm trừ NPT'] ?? r['dependentDeduction']) || depCount * 4_400_000;
        const ins = toInt(r['BHXH bắt buộc'] ?? r['BHXH'] ?? r['insuranceDeduction']);
        const other = toInt(r['Giảm trừ khác'] ?? r['otherDeduction']);
        const assessable =
          toInt(r['Thu nhập tính thuế'] ?? r['assessableIncome']) ||
          Math.max(0, gross - personal - depDed - ins - other);
        const withheld = toInt(
          r['Thuế TNCN đã khấu trừ'] ?? r['Thue TNCN'] ?? r['withheldPitAmount'],
        );
        parsed.push({
          fullName,
          taxCode: String(r['MST cá nhân'] ?? r['MST'] ?? r['taxCode'] ?? '').trim() || null,
          idNumber: String(r['CCCD/CMND'] ?? r['CCCD'] ?? r['idNumber'] ?? '').trim() || null,
          contractCategory: normalizeCategory(r['Nhóm hợp đồng'] ?? r['contractCategory']),
          isTaxDeducted: true,
          grossTaxableIncome: gross,
          personalDeduction: personal,
          dependentCount: depCount,
          dependentDeduction: depDed,
          insuranceDeduction: ins,
          otherDeduction: other,
          assessableIncome: assessable,
          withheldPitAmount: withheld,
          status: 'verified',
        });
      }
      if (parsed.length === 0) {
        showErrorToast('Không đọc được dòng nhân sự hợp lệ (cần cột "Họ và tên").');
        return;
      }
      setFileName(file.name);
      setPreviewRows(parsed);
    } catch (err) {
      showErrorToast(err, 'Không thể phân tích file Excel bảng lương TNCN');
    }
  };

  const { th, td, num } = LEDGER_CLASS;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
      <div className="space-y-4 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            variant="outline"
            onClick={() => inputRef.current?.click()}
            icon={<Upload size={16} />}
          >
            {fileName ? 'Chọn file khác' : 'Chọn file Excel (.xlsx / .csv)'}
          </Button>
          {fileName && <span className="min-w-0 truncate font-mono text-xs text-slate-600">{fileName}</span>}
        </div>

        {previewRows.length === 0 ? (
          <Alert variant="info" title="Định dạng cột Excel hỗ trợ" icon={<FileSpreadsheet size={15} />}>
            Hỗ trợ các cột tiếng Việt hoặc tiếng Anh: <strong>Họ và tên</strong>,{' '}
            <strong>MST cá nhân</strong>, <strong>CCCD/CMND</strong>,{' '}
            <strong>Nhóm hợp đồng</strong>, <strong>Thu nhập chịu thuế</strong>,{' '}
            <strong>Giảm trừ bản thân</strong>, <strong>Số NPT</strong>,{' '}
            <strong>BHXH bắt buộc</strong>, <strong>Thuế TNCN đã khấu trừ</strong>.
          </Alert>
        ) : (
          <LedgerTable caption="Xem trước bảng kê TNCN đọc từ Excel" cols={['', 'w-[20%]', 'w-[22%]', 'w-[24%]']} tableClassName="min-w-[40rem]">
            <thead className={LEDGER_CLASS.head}>
              <tr>
                <th scope="col" className={th}>Họ tên</th>
                <th scope="col" className={th}>MST / CCCD</th>
                <th scope="col" className={cn(th, 'text-right')}>TN chịu thuế</th>
                <th scope="col" className={cn(th, 'text-right')}>Thuế TNCN khấu trừ</th>
              </tr>
            </thead>
            <tbody className={LEDGER_CLASS.body}>
              {previewRows.map((row, idx) => (
                <tr key={`${row.fullName}-${idx}`} className={LEDGER_CLASS.row}>
                  <td className={cn(td, 'font-medium text-slate-900')}>{row.fullName}</td>
                  <td className={cn(td, 'font-mono text-slate-500')}>
                    {row.taxCode || row.idNumber || '---'}
                  </td>
                  <td className={cn(td, num)}>{formatCurrency(row.grossTaxableIncome)}</td>
                  <td className={cn(td, num, 'font-semibold text-primary')}>
                    {formatCurrency(row.withheldPitAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </LedgerTable>
        )}
      </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button
            disabled={previewRows.length === 0}
            onClick={() => {
              onConfirmImport(previewRows);
              onClose();
            }}
            icon={<CheckCircle2 size={16} />}
            className="flex-1 md:flex-none"
          >
            {`Áp dụng (${previewRows.length} nhân sự)`}
          </Button>
        </div>
      </DrawerFooter>
    </div>
  );
}

export function PitExcelImportDrawer({ isOpen, ...props }: PitExcelImportDrawerProps) {
  return (
    <Drawer isOpen={isOpen} onClose={props.onClose} label={TITLE} width={720}>
      <DrawerHeader compact title={TITLE} onClose={props.onClose} />
      {isOpen && <PitExcelImportBody {...props} />}
    </Drawer>
  );
}
