'use client';

import React, { useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Download, FilePlus2, Upload } from 'lucide-react';
import { createPayrollVoucher, downloadPayrollTemplate, previewPayroll } from '@/actions/finance';
import { Alert, Skeleton } from '@/components';
import { Button, DateTimeField, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Select } from '@/components-remake';
import { PAYROLL_ISSUE_MAP, PAYROLL_RUN_OPTIONS } from '@/config/finance-payroll';
import { getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';
import { PayrollPreviewTables } from './payroll-preview-tables';

interface PayrollImportDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (voucherId: number) => void;
}

const TITLE = 'Nhập bảng lương';

function PayrollImportBody({ onClose, onCreated }: Omit<PayrollImportDrawerProps, 'isOpen'>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [month, setMonth] = useState(() => dayjs().format('YYYY-MM'));
  const [runNo, setRunNo] = useState('1');
  /** null: dùng ngày cuối tháng đang chọn */
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ file: File; seq: number } | null>(null);
  const [downloading, setDownloading] = useState(false);

  const postingDate = pickedDate ?? dayjs(`${month}-01`).endOf('month').format('YYYY-MM-DD');
  const period = { year: Number(month.slice(0, 4)), month: Number(month.slice(5, 7)), runNo: Number(runNo) };

  const query = useQuery({
    queryKey: ['finance', 'payroll-preview', picked?.seq, period.year, period.month, period.runNo],
    queryFn: ({ signal }) => previewPayroll(picked!.file, period, signal),
    enabled: picked !== null,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const preview = picked ? query.data : undefined;

  const create = useMutation({
    mutationFn: () => createPayrollVoucher(picked!.file, { ...period, postingDate }),
    onSuccess: (result) => {
      showSuccessToast(`Đã tạo chứng từ nháp ${result.voucherNo}`);
      onClose();
      onCreated(result.voucherId);
    },
    onError: (err) => {
      showErrorToast(err, 'Không tạo được chứng từ');
      void query.refetch();
    },
  });

  const handleTemplate = async () => {
    setDownloading(true);
    try {
      await downloadPayrollTemplate();
    } catch (err) {
      showErrorToast(err, 'Không tải được tệp mẫu');
    } finally {
      setDownloading(false);
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setPicked((prev) => ({ file, seq: (prev?.seq ?? 0) + 1 }));
  };

  const errorRows = preview?.rows.filter((r) => r.errors.length > 0).length ?? 0;
  const existing = preview?.existingVoucher ?? null;
  const canCreate =
    Boolean(preview) && !query.isFetching && !query.isError && errorRows === 0 && !existing && (preview?.lines.length ?? 0) > 0 && postingDate !== '';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <DateTimeField
              label="Tháng lương"
              mode="month"
              value={month}
              onChange={(v) => {
                if (!v) return;
                setMonth(v);
                setPickedDate(null);
              }}
            />
            <Select label="Đợt" side value={runNo} options={PAYROLL_RUN_OPTIONS} onChange={setRunNo} />
            <DateTimeField label="Ngày ghi sổ" value={postingDate} onChange={setPickedDate} />
          </div>

          <p className="text-xs text-slate-600">
            Hệ thống không tự tính bảo hiểm và thuế; số tiền lấy đúng theo tệp của bạn. Chứng từ không ghi tên bộ phận.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" icon={<Download size={16} />} loading={downloading} onClick={handleTemplate}>
              Tải tệp mẫu
            </Button>
            <input ref={inputRef} type="file" accept=".xlsx" onChange={handleFile} className="hidden" />
            <Button variant="outline" icon={<Upload size={16} />} disabled={create.isPending} onClick={() => inputRef.current?.click()}>
              {picked ? 'Chọn tệp khác' : 'Chọn tệp .xlsx'}
            </Button>
            {picked && <span className="min-w-0 truncate font-mono text-xs text-slate-600">{picked.file.name}</span>}
          </div>

          {!picked && <p className="py-6 text-center text-sm text-slate-500">Chưa chọn tệp bảng lương.</p>}
          {picked && query.isLoading && (
            <div className="space-y-2" aria-busy="true">
              <Skeleton className="h-16 w-full rounded-block" />
              <Skeleton className="h-16 w-full rounded-block" />
            </div>
          )}
          {picked && query.isError && (
            <Alert variant="danger" title="Không đọc được bảng lương">
              <p>{getErrorMessage(query.error)}</p>
              <Button variant="outline" onClick={() => query.refetch()}>
                Thử lại
              </Button>
            </Alert>
          )}
          {existing && (
            <Alert variant="warning" title={`Tháng và đợt này đã lập chứng từ ${existing.voucherNo}`}>
              <Button
                variant="outline"
                onClick={() => {
                  onClose();
                  onCreated(existing.voucherId);
                }}
              >
                Mở chứng từ
              </Button>
            </Alert>
          )}
          {errorRows > 0 && <Alert variant="danger">{`Tệp còn ${errorRows} dòng lỗi. Sửa rồi chọn lại tệp.`}</Alert>}
          {preview && preview.warnings.length > 0 && (
            <Alert variant="warning" title="Cần lưu ý">
              {preview.warnings.map((w, i) => (
                <p key={i}>{w.message || PAYROLL_ISSUE_MAP[w.code] || 'Có mục cần kiểm tra lại.'}</p>
              ))}
            </Alert>
          )}
          {preview && <PayrollPreviewTables preview={preview} />}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button
            icon={<FilePlus2 size={16} />}
            disabled={!canCreate}
            loading={create.isPending}
            onClick={() => create.mutate()}
            className="flex-1 md:flex-none"
          >
            Tạo chứng từ nháp
          </Button>
        </div>
      </DrawerFooter>
    </div>
  );
}

export function PayrollImportDrawer({ isOpen, ...props }: PayrollImportDrawerProps) {
  return (
    <Drawer isOpen={isOpen} onClose={props.onClose} label={TITLE} width={960}>
      <DrawerHeader compact title={TITLE} onClose={props.onClose} />
      {isOpen && <PayrollImportBody {...props} />}
    </Drawer>
  );
}
