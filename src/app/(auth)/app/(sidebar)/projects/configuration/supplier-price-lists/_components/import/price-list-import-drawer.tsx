'use client';

import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Upload } from 'lucide-react';
import { getWarehouseSuppliers } from '@/actions';
import { Switch } from '@/components';
import { Button, ConfirmDelete, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, InfoRow, Select } from '@/components-remake';
import { PriceFlags } from '@/components/supplier-price';
import type { SupplierPriceListDetail } from '@/types';
import { ImportPreviewTable } from './import-preview-table';
import { usePriceListImport } from './use-price-list-import';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onImported: (d: SupplierPriceListDetail) => void;
}

export function PriceListImportDrawer(props: Props) {
  // Remount mỗi lần MỞ (không remount lúc đóng, để drawer còn chạy hiệu ứng thoát) để bỏ tệp và bản xem trước cũ
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(false);
  if (props.isOpen !== wasOpen) {
    setWasOpen(props.isOpen);
    if (props.isOpen) setSession((s) => s + 1);
  }
  return <ImportInner key={session} {...props} />;
}

function ImportInner({ isOpen, onClose, onImported }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const imp = usePriceListImport(onImported);
  const p = imp.preview;

  const suppliersQuery = useQuery({
    queryKey: ['warehouse-suppliers', 'door_set'],
    queryFn: () => getWarehouseSuppliers({ supplier_type: 'door_set', is_active: true, limit: 200 }),
    enabled: isOpen,
  });
  const suppliers = suppliersQuery.data?.items ?? [];
  const canCommit = !!p && p.errorCount === 0 && !imp.previewMutation.isPending;

  return (
    <>
      <Drawer isOpen={isOpen} onClose={onClose} label="Nhập bảng giá từ Excel" width={760}>
        <DrawerHeader compact title="Nhập bảng giá từ Excel" onClose={onClose} />
        <DrawerBody>
          <div className="flex flex-col gap-4 pt-4">
            <DrawerSection title="1. Chọn nhà cung cấp và tệp">
              <div className="flex flex-col gap-3">
                <Select
                  side
                  label="Nhà cung cấp cửa nguyên bộ *"
                  value={imp.supplierId}
                  loading={suppliersQuery.isLoading}
                  options={suppliers.map((s) => ({ value: String(s.id), label: s.name, hint: s.phone || undefined }))}
                  placeholder="Chọn nhà cung cấp"
                  onChange={imp.pickSupplier}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" icon={<Download size={16} />} loading={imp.template.isPending} onClick={() => imp.template.mutate()}>
                    Tải tệp mẫu
                  </Button>
                  <Button icon={<Upload size={16} />} disabled={!imp.supplierId} loading={imp.previewMutation.isPending} onClick={() => fileRef.current?.click()}>
                    {imp.file ? 'Chọn tệp khác' : 'Chọn tệp Excel'}
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".xlsx"
                    className="hidden"
                    aria-label="Tệp Excel bảng giá"
                    onChange={(e) => {
                      imp.pickFile(e.target.files?.[0] ?? null);
                      e.target.value = '';
                    }}
                  />
                  {imp.file && <span className="min-w-0 truncate text-sm text-slate-600">{imp.file.name}</span>}
                </div>
                <p className="text-xs text-slate-500">Chỉ nhập giá đại lý (giá nhập), không nhập giá niêm yết hay chiết khấu. Tệp tối đa 5 MB (.xlsx).</p>
              </div>
            </DrawerSection>

            {p && (
              <>
                <DrawerSection title="2. Kết quả kiểm tra">
                  <InfoRow label="Bảng giá">{`${p.header.name} (${p.header.code})`}</InfoRow>
                  <InfoRow label="Giá đã gồm">
                    <PriceFlags includesVat={p.header.includesVat} includesShipping={p.header.includesShipping} includesInstallation={p.header.includesInstallation} />
                  </InfoRow>
                  <InfoRow label="Nội dung">{`${p.itemCount} mục, ${p.tierCount} ô giá`}</InfoRow>
                  <InfoRow label="Lỗi / cảnh báo">{`${p.errorCount} lỗi, ${p.warningCount} cảnh báo`}</InfoRow>
                  {p.duplicateOfPriceListId !== null && (
                    <p className="mt-2 rounded-control border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                      Tệp này đã được nhập cho nhà cung cấp (bảng giá #{p.duplicateOfPriceListId}). Lưu lại sẽ cần xác nhận.
                    </p>
                  )}
                  {p.existingDraftId !== null && (
                    <div className="mt-3 rounded-control border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                      <Switch
                        label={`Ghi đè nội dung bản nháp cùng mã (#${p.existingDraftId})`}
                        checked={imp.overwriteDraft}
                        onChange={(e) => imp.setOverwriteDraft(e.target.checked)}
                      />
                      <p className="mt-1 text-xs text-slate-500">Tắt để tạo thêm một bản nháp mới thay vì ghi đè.</p>
                    </div>
                  )}
                </DrawerSection>
                <DrawerSection title={`3. Lỗi và cảnh báo theo dòng (${p.issues.length})`}>
                  <ImportPreviewTable issues={p.issues} />
                </DrawerSection>
              </>
            )}
          </div>
        </DrawerBody>
        <DrawerFooter>
          <div className="flex items-center justify-end gap-2">
            {p && p.errorCount > 0 && <span className="mr-auto text-xs text-red-700">Sửa hết lỗi trong tệp rồi chọn lại để lưu.</span>}
            <Button variant="outline" className="flex-1 md:flex-none" onClick={onClose}>
              Đóng
            </Button>
            <Button className="flex-1 md:flex-none" disabled={!canCommit} loading={imp.commit.isPending && !imp.askForce} onClick={() => imp.commit.mutate(false)}>
              Lưu thành bản nháp
            </Button>
          </div>
        </DrawerFooter>
      </Drawer>
      <ConfirmDelete
        isOpen={imp.askForce}
        title="Tệp này đã được nhập trước đó"
        tone="primary"
        confirmLabel="Vẫn tạo bản mới"
        warning=""
        pending={imp.commit.isPending}
        onClose={() => imp.setAskForce(false)}
        onConfirm={() => imp.commit.mutate(true)}
      >
        Nhà cung cấp này đã có bảng giá nhập từ đúng tệp này. Vẫn tạo thêm một bản nháp mới?
      </ConfirmDelete>
    </>
  );
}
