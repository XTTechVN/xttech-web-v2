'use client';

import React, { useState, useMemo, useRef, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components';
import { Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { Upload, AlertTriangle, PlusCircle, RefreshCw, Download, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import queryClient from '@/utils/query';
import { showErrorToast } from '@/utils';
import { exportGlassGasketsExcel, previewGlassGasketsExcel, bulkUpsertGlassGaskets } from '@/actions';
import type { Glass, GlassCategory, GlassExcelItemData, GlassExcelPreviewRow } from '@/types';
import { getCategoryMaterialType } from '../glass-category-sidebar';
import { useExcelRowPages } from '@/hooks';
import { ExcelPagination } from '@/components/excel-grid';
import { GlassExcelTable } from './glass-gasket-excel-tables';
import { validateGlassRow } from './glass-gasket-excel-utils';

interface GlassGasketExcelDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  categories: GlassCategory[];
  existingGlasses: Glass[];
}

export function GlassGasketExcelDrawer({ isOpen, onClose, categories, existingGlasses }: GlassGasketExcelDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [glassRows, setGlassRows] = useState<GlassExcelPreviewRow[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const pages = useExcelRowPages(glassRows);
  const { filterTab, selectTab } = pages;

  const { mutate: previewMutate, isPending: isPreviewing } = useMutation({
    mutationFn: (file: File) => previewGlassGasketsExcel(file),
    onSuccess: (res) => {
      setGlassRows(res.glasses || []);
      pages.reset();
      toast.success(`Đã đọc ${res.totalRows} dòng dữ liệu từ file Excel`);
    },
    onError: (err) => showErrorToast(err, 'Không thể đọc file Excel'),
  });

  const { mutate: upsertMutate, isPending: isSaving } = useMutation({
    mutationFn: bulkUpsertGlassGaskets,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['glasses'] });
      toast.success(`Hoàn tất: Thêm mới ${res.createdCount}, Cập nhật ${res.updatedCount} mục!`);
      setGlassRows([]);
      setFileName('');
      pages.reset();
      onClose();
    },
    onError: (err) => showErrorToast(err, 'Lỗi khi lưu dữ liệu Kính, Tấm & Lưới'),
  });

  const counts = useMemo(() => {
    let create = 0;
    let update = 0;
    let error = 0;
    glassRows.forEach((r) => {
      if (r.action === 'CREATE') create++;
      else if (r.action === 'UPDATE') update++;
      else error++;
    });
    return { total: glassRows.length, create, update, error, valid: create + update };
  }, [glassRows]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    previewMutate(file);
    e.target.value = '';
  };

  const handleClearAll = () => {
    setGlassRows([]);
    setFileName('');
    pages.reset();
    toast.success('Đã xóa toàn bộ dữ liệu đang nhập');
  };

  const handleUpdateGlassCell = useCallback(
    (rowIndex: number, patch: Partial<GlassExcelItemData>) => {
      setGlassRows((prev) =>
        prev.map((r) => {
          if (r.rowIndex !== rowIndex) return r;
          const nextData: GlassExcelItemData = { ...r.data, ...patch };
          if (patch.materialType && patch.materialType !== r.data.materialType) {
            const firstCat = categories.find((c) => getCategoryMaterialType(c) === patch.materialType);
            nextData.categoryId = firstCat ? firstCat.id : null;
          }
          return validateGlassRow(nextData, r.rowIndex, categories, existingGlasses, r.oldData);
        }),
      );
    },
    [categories, existingGlasses],
  );

  const handleRemoveRow = useCallback((rowIndex: number) => {
    setGlassRows((prev) => prev.filter((r) => r.rowIndex !== rowIndex));
  }, []);

  const handleAddRow = () => {
    const firstCat = categories[0] || null;
    const nextIdx = glassRows.length > 0 ? Math.max(...glassRows.map((r) => r.rowIndex)) + 1 : 2;
    const blank: GlassExcelItemData = {
      code: '',
      name: '',
      materialType: firstCat ? getCategoryMaterialType(firstCat) : 'glass',
      categoryId: firstCat?.id ?? null,
      glassType: 'cuong_luc',
      thicknessMm: 8,
      unitPrice: 450000,
      weightPerM2: 20,
      maxWidthMm: 2400,
      maxHeightMm: 3600,
      isDefault: false,
      isActive: true,
    };
    setGlassRows((prev) => [...prev, validateGlassRow(blank, nextIdx, categories, existingGlasses)]);
    pages.showAppended();
  };

  const handleConfirmSave = () => {
    const validGlasses = glassRows.filter((r) => r.action === 'CREATE' || r.action === 'UPDATE');
    if (validGlasses.length === 0) {
      toast.error('Không có dòng hợp lệ nào để lưu');
      return;
    }
    upsertMutate({
      glasses: validGlasses.map((r) => ({
        existingId: r.existingId,
        categoryId: Number(r.data.categoryId),
        code: r.data.code.trim(),
        name: r.data.name.trim(),
        glassType: r.data.glassType || 'cuong_luc',
        thicknessMm: Number(r.data.thicknessMm),
        unitPrice: Number(r.data.unitPrice) || 0,
        weightPerM2: Number(r.data.weightPerM2) || 0,
        maxWidthMm: r.data.maxWidthMm,
        maxHeightMm: r.data.maxHeightMm,
        isDefault: r.data.isDefault,
        isActive: r.data.isActive,
      })),
    });
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Nhập Excel kính, tấm, lưới" width={1560}>
      <DrawerHeader compact title="Nhập Excel kính, tấm và lưới" onClose={onClose} />
      <DrawerBody>
      <div className="flex flex-col gap-4 py-4">
      <div className="bg-white p-4 rounded-block border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2.5 flex-wrap">
          <input ref={fileInputRef} type="file" accept=".xlsx" onChange={handleFileChange} className="hidden" />
          <Button variant="primary" size="sm" leftIcon={<Upload size={15} />} loading={isPreviewing} onClick={() => fileInputRef.current?.click()}>
            {fileName ? 'Chọn file Excel khác' : 'Tải file Excel (.xlsx) lên'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download size={15} />}
            onClick={() => exportGlassGasketsExcel({ templateOnly: true }).catch((err) => showErrorToast(err, 'Lỗi tải file mẫu'))}
          >
            Tải file mẫu (Kính, Tấm & Lưới)
          </Button>
          <Button variant="outline" size="sm" leftIcon={<Plus size={15} />} onClick={handleAddRow}>
            Thêm dòng trực tiếp
          </Button>
          {counts.total > 0 && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Trash2 size={15} />}
              onClick={handleClearAll}
              className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:border-rose-300"
            >
              Xóa toàn bộ ({counts.total})
            </Button>
          )}
          {fileName && (
            <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-control">
              File: <strong>{fileName}</strong>
            </span>
          )}
        </div>

        {counts.total > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => selectTab('ALL')}
              className={`px-3 py-1.5 rounded-control text-xs font-semibold cursor-pointer ${filterTab === 'ALL' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'}`}
            >
              Tất cả ({counts.total})
            </button>
            <button
              type="button"
              onClick={() => selectTab('CREATE')}
              className={`px-3 py-1.5 rounded-control text-xs font-semibold flex items-center gap-1 cursor-pointer ${filterTab === 'CREATE' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700'}`}
            >
              <PlusCircle size={13} /> Thêm mới ({counts.create})
            </button>
            <button
              type="button"
              onClick={() => selectTab('UPDATE')}
              className={`px-3 py-1.5 rounded-control text-xs font-semibold flex items-center gap-1 cursor-pointer ${filterTab === 'UPDATE' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700'}`}
            >
              <RefreshCw size={13} /> Cập nhật ({counts.update})
            </button>
            <button
              type="button"
              onClick={() => selectTab('ERROR')}
              className={`px-3 py-1.5 rounded-control text-xs font-semibold flex items-center gap-1 cursor-pointer ${filterTab === 'ERROR' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700'}`}
            >
              <AlertTriangle size={13} /> Lỗi ({counts.error})
            </button>
          </div>
        )}
      </div>

      {counts.total === 0 ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="flex-1 bg-white border-2 border-dashed border-slate-300 hover:border-primary rounded-block flex flex-col items-center justify-center p-10 cursor-pointer transition"
        >
          <Upload className="w-12 h-12 text-slate-400 mb-3 stroke-1" />
          <p className="text-sm font-semibold text-slate-700">Bấm để chọn file Excel (.xlsx) Kính / Tấm / Lưới</p>
          <p className="text-xs text-slate-500 mt-1 text-center max-w-lg">
            Hỗ trợ nhập danh sách Kính, Tấm Pano và Lưới muỗi từ sheet <strong>Kinh_Tam_Luoi</strong>.
          </p>
        </div>
      ) : (
        <div className="flex-1 bg-white rounded-block border border-slate-200 overflow-hidden flex flex-col shadow-2xs">
          <GlassExcelTable
            rows={pages.pageRows}
            categories={categories}
            onUpdateCell={handleUpdateGlassCell}
            onRemoveRow={handleRemoveRow}
          />
          <ExcelPagination page={pages.page} pageCount={pages.pageCount} onPageChange={pages.setPage} />
        </div>
      )}
      </div>
      </DrawerBody>
      {counts.total > 0 && (
        <DrawerFooter>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              Sẵn sàng lưu <strong className="text-emerald-600">{counts.create} mục mới</strong> và{' '}
              <strong className="text-blue-600">{counts.update} mục cập nhật</strong>.
              {counts.error > 0 && <span className="text-rose-600 font-semibold ml-2">(Còn {counts.error} dòng lỗi sẽ bị bỏ qua nếu không sửa)</span>}
            </div>
            <div className="flex items-center gap-2.5">
              <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
                Đóng
              </Button>
              <Button variant="primary" size="sm" loading={isSaving} disabled={counts.valid === 0} onClick={handleConfirmSave}>
                Xác nhận lưu ({counts.valid} dòng hợp lệ)
              </Button>
            </div>
          </div>
        </DrawerFooter>
      )}
    </Drawer>
  );
}
