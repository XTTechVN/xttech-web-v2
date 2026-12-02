'use client';

import React, { useRef, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  Select,
} from '@/components-remake';
import { importTaxInvoicesExcel } from '@/actions';
import type {
  TaxInvoiceDirection,
  TaxInvoiceExcelImportResponse,
} from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import { ImportExcelPreview } from './import-excel-preview';
import { TAX_DIRECTION_OPTIONS } from './tax.constants';

interface ImportExcelDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onImported: () => Promise<void> | void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

const TITLE = 'Nhập Hóa đơn GTGT hàng loạt từ Excel Cổng Thuế (GDT)';

function ImportExcelDrawerBody({
  onClose,
  onImported,
  onOpenVoucherDetail,
}: Omit<ImportExcelDrawerProps, 'isOpen'>) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [direction, setDirection] = useState<TaxInvoiceDirection>('input');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<TaxInvoiceExcelImportResponse | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [importing, setImporting] = useState(false);

  const runPreview = async (file: File, nextDir: TaxInvoiceDirection) => {
    setSelectedFile(file);
    setLoadingPreview(true);
    try {
      const res = await importTaxInvoicesExcel(file, nextDir, true);
      setPreview(res);
    } catch (err) {
      setPreview(null);
      showErrorToast(err, 'Không thể đọc file Excel bảng kê GDT');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void runPreview(file, direction);
  };

  const handleDirectionChange = (nextDir: TaxInvoiceDirection) => {
    setDirection(nextDir);
    if (selectedFile) {
      void runPreview(selectedFile, nextDir);
    }
  };

  const handleConfirmImport = async () => {
    if (!selectedFile || !preview) return;
    setImporting(true);
    try {
      const res = await importTaxInvoicesExcel(selectedFile, direction, false);
      await onImported();
      showSuccessToast(
        `Đã nhập ${res.createCount} hóa đơn mới, cập nhật ${res.updateStatusCount} trạng thái`,
      );
      if (res.postedVoucherWarnings.length === 0) {
        onClose();
      } else {
        setPreview(res);
      }
    } catch (err) {
      showErrorToast(err, 'Không thể lưu danh sách hóa đơn từ file Excel');
    } finally {
      setImporting(false);
    }
  };

  const actionableCount = (preview?.createCount || 0) + (preview?.updateStatusCount || 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-3">
            <Select
              label="Loại bảng kê Excel"
              side
              value={direction}
              options={TAX_DIRECTION_OPTIONS}
              disabled={loadingPreview || importing}
              onChange={(v) => handleDirectionChange(v as TaxInvoiceDirection)}
            />
            <div className="flex items-center gap-2 md:col-span-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xlsm,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                variant="outline"
                loading={loadingPreview}
                icon={<Upload size={16} />}
                onClick={() => fileInputRef.current?.click()}
              >
                {selectedFile ? 'Chọn file khác' : 'Chọn file .xlsx / .csv'}
              </Button>
              {selectedFile && (
                <span className="min-w-0 truncate font-mono text-xs text-slate-600">
                  {selectedFile.name}
                </span>
              )}
            </div>
          </div>

          {!preview ? (
            <div className="space-y-1.5 rounded-block border border-dashed border-primary/30 bg-primary/5 p-4 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 font-semibold text-primary">
                <FileSpreadsheet size={14} />
                Hướng dẫn lấy file Excel hàng loạt từ Tổng cục Thuế
              </div>
              <p>
                1. Đăng nhập <span className="font-mono">hoadondientu.gdt.gov.vn</span> →{' '}
                <strong>Tra cứu → Tra cứu hóa đơn</strong> (chọn Mua vào hoặc Bán ra).
              </p>
              <p>2. Chọn khoảng ngày → bấm <strong>Tìm kiếm</strong> → bấm <strong>Kết xuất Excel</strong>.</p>
              <p>3. Chọn file <span className="font-mono">.xlsx</span> vừa tải về tại đây để xem trước và nhập hàng loạt.</p>
            </div>
          ) : (
            <ImportExcelPreview preview={preview} onOpenVoucherDetail={onOpenVoucherDetail} />
          )}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={importing}>
            Đóng
          </Button>
          {preview && preview.dryRun && (
            <Button
              loading={importing}
              disabled={actionableCount === 0}
              icon={<CheckCircle2 size={16} />}
              onClick={handleConfirmImport}
              className="flex-1 md:flex-none"
            >
              {`Xác nhận nhập (${actionableCount} hóa đơn)`}
            </Button>
          )}
        </div>
      </DrawerFooter>
    </div>
  );
}

export function ImportExcelDrawer({ isOpen, ...props }: ImportExcelDrawerProps) {
  return (
    <Drawer isOpen={isOpen} onClose={props.onClose} label={TITLE} width={880}>
      <DrawerHeader compact title={TITLE} onClose={props.onClose} />
      {isOpen && <ImportExcelDrawerBody {...props} />}
    </Drawer>
  );
}
