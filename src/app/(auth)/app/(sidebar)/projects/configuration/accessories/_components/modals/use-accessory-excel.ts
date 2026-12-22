'use client';

import { useState, useMemo, useCallback, useLayoutEffect, useRef } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import queryClient from '@/utils/query';
import { showErrorToast } from '@/utils';
import { useExcelRowPages } from '@/hooks';
import {
  previewAccessoriesExcel,
  bulkUpsertAccessories,
  uploadAccessoryExcelImage,
  getAccessories,
} from '@/actions';
import type {
  Brand,
  Accessory,
  AccessoryCategory,
  AccessoryExcelItemData,
  AccessoryExcelPreviewRow,
} from '@/types';
import {
  autoDisambiguateAccessoryRows,
  countDuplicateCodeRows,
  reuseUnchangedRows,
  revalidateAllAccessoryRows,
} from './accessory-excel-utils';

const NO_ACCESSORIES: Accessory[] = [];

interface UseAccessoryExcelParams {
  isOpen: boolean;
  onClose: () => void;
  brands: Brand[];
  categories: AccessoryCategory[];
  defaultBrandId?: number | null;
  onImportSuccess?: (
    importedBrandIds: number[],
    importedCategoryIds: Array<number | null>,
  ) => void;
}

export function useAccessoryExcel({
  isOpen,
  onClose,
  brands,
  categories,
  defaultBrandId,
  onImportSuccess,
}: UseAccessoryExcelParams) {
  const [rows, setRows] = useState<AccessoryExcelPreviewRow[]>([]);
  const [pinnedExistingIds, setPinnedExistingIds] = useState<Map<number, number>>(new Map());
  const [fileName, setFileName] = useState<string>('');
  // Số lượt tải ảnh đang chạy của từng dòng: tải đơn và ghép hàng loạt có thể chồng nhau
  const [uploadCounts, setUploadCounts] = useState<Map<number, number>>(new Map());
  const uploadingRows = useMemo(() => new Set(uploadCounts.keys()), [uploadCounts]);
  const pages = useExcelRowPages(rows);
  // Tăng khi dữ liệu bị thay mới: kết quả tải ảnh của đợt cũ sẽ bị bỏ
  const batchRef = useRef(0);

  const trackUploads = useCallback((rowIndices: number[], delta: 1 | -1) => {
    setUploadCounts((prev) => {
      const next = new Map(prev);
      rowIndices.forEach((idx) => {
        const count = (next.get(idx) ?? 0) + delta;
        if (count > 0) next.set(idx, count);
        else next.delete(idx);
      });
      return next;
    });
  }, []);

  const startNewBatch = () => {
    batchRef.current += 1;
    setUploadCounts(new Map());
    pages.reset();
  };

  const { data: existingAccessories = NO_ACCESSORIES } = useQuery({
    queryKey: ['accessories', 'all-for-excel'],
    queryFn: async () =>
      (await getAccessories({ offset: 0, limit: 5000, allowDeleted: false })).items,
    enabled: isOpen,
  });

  const { mutate: previewMutate, isPending: isPreviewing } = useMutation({
    mutationFn: (file: File) => previewAccessoriesExcel(file, defaultBrandId),
    onSuccess: (res) => {
      const nextRows = res.rows || [];
      setPinnedExistingIds(new Map());
      setRows(nextRows);
      startNewBatch();
      const dupCnt = countDuplicateCodeRows(nextRows);
      if (dupCnt > 0) {
        toast.error(
          `Phát hiện ${dupCnt} dòng trùng Mã phụ kiện trong file Excel. Hãy bấm "Tự tách mã trùng" trước khi lưu!`,
          { duration: 5000 },
        );
      } else {
        toast.success(`Đã phân tích ${res.totalRows} dòng phụ kiện từ file Excel`);
      }
    },
    onError: (err) => showErrorToast(err, 'Không thể đọc file Excel'),
  });

  const { mutate: upsertMutate, isPending: isSaving } = useMutation({
    mutationFn: bulkUpsertAccessories,
    onSuccess: (res, variables) => {
      const importedBrandIds = Array.from(
        new Set(
          variables.items
            .map((it) => it.brandId)
            .filter((id): id is number => typeof id === 'number' && id > 0),
        ),
      );
      const importedCategoryIds = Array.from(
        new Set(variables.items.map((it) => it.categoryId ?? null)),
      );

      onImportSuccess?.(importedBrandIds, importedCategoryIds);

      queryClient.invalidateQueries({ queryKey: ['accessories'] });
      queryClient.invalidateQueries({ queryKey: ['accessories-list'] });
      queryClient.invalidateQueries({ queryKey: ['accessory-price-history'] });
      queryClient.invalidateQueries({ queryKey: ['accessory-combos'] });
      queryClient.invalidateQueries({ queryKey: ['accessory-combos-list'] });
      queryClient.invalidateQueries({ queryKey: ['all-accessories-dropdown'] });

      const targetBrandNames = importedBrandIds
        .map((id) => brands.find((b) => b.id === id)?.name)
        .filter(Boolean)
        .join(', ');
      const brandSuffix = targetBrandNames ? ` (Hãng: ${targetBrandNames})` : '';
      toast.success(
        `Hoàn tất: Thêm mới ${res.createdCount}, Cập nhật ${res.updatedCount} phụ kiện${brandSuffix}!`,
      );
      setRows([]);
      setPinnedExistingIds(new Map());
      setFileName('');
      startNewBatch();
      onClose();
    },
    onError: (err) => showErrorToast(err, 'Lỗi khi lưu danh sách phụ kiện'),
  });

  const counts = useMemo(() => {
    let create = 0, update = 0, error = 0;
    rows.forEach((r) => {
      if (r.action === 'CREATE') create++;
      else if (r.action === 'UPDATE') update++;
      else error++;
    });
    return { total: rows.length, create, update, error, valid: create + update };
  }, [rows]);

  const duplicateRowCount = useMemo(() => countDuplicateCodeRows(rows), [rows]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    previewMutate(file);
    e.target.value = '';
  };

  const applyRowPatches = useCallback(
    (patches: ReadonlyMap<number, Partial<AccessoryExcelItemData>>) => {
      setRows((prev) =>
        reuseUnchangedRows(
          prev,
          revalidateAllAccessoryRows(
            prev.map((r) => {
              const patch = patches.get(r.rowIndex);
              return patch ? { ...r, data: { ...r.data, ...patch } } : r;
            }),
            brands,
            categories,
            existingAccessories,
            pinnedExistingIds,
          ),
        ),
      );
    },
    [brands, categories, existingAccessories, pinnedExistingIds],
  );

  // Tải ảnh xong phải áp patch bằng danh mục và mã đã ghim mới nhất
  const applyRowPatchesRef = useRef(applyRowPatches);
  useLayoutEffect(() => {
    applyRowPatchesRef.current = applyRowPatches;
  }, [applyRowPatches]);

  const handleUpdateCell = useCallback(
    (rowIndex: number, patch: Partial<AccessoryExcelItemData>) => {
      applyRowPatches(new Map([[rowIndex, patch]]));
    },
    [applyRowPatches],
  );

  const handleRemoveRow = useCallback(
    (rowIndex: number) => {
      let nextPinned = pinnedExistingIds;
      if (pinnedExistingIds.has(rowIndex)) {
        const copy = new Map(pinnedExistingIds);
        copy.delete(rowIndex);
        nextPinned = copy;
        setPinnedExistingIds(copy);
      }
      setRows((prev) =>
        reuseUnchangedRows(
          prev,
          revalidateAllAccessoryRows(
            prev.filter((r) => r.rowIndex !== rowIndex),
            brands,
            categories,
            existingAccessories,
            nextPinned,
          ),
        ),
      );
    },
    [brands, categories, existingAccessories, pinnedExistingIds],
  );

  const handleDisambiguateDuplicates = () => {
    const { nextRows, nextPinnedIds, changedCount } = autoDisambiguateAccessoryRows(
      rows,
      brands,
      categories,
      existingAccessories,
      pinnedExistingIds,
    );
    setPinnedExistingIds(nextPinnedIds);
    setRows(reuseUnchangedRows(rows, nextRows));
    if (pages.filterTab === 'ERROR') pages.selectTab('ALL');
    toast.success(`Đã tự động tách ${changedCount} dòng trùng mã thành các mã duy nhất!`);
  };

  const handleUploadRowImage = useCallback(async (rowIndex: number, file: File) => {
    const batch = batchRef.current;
    trackUploads([rowIndex], 1);
    try {
      const res = await uploadAccessoryExcelImage(file);
      if (batch !== batchRef.current) return;
      applyRowPatchesRef.current(new Map([[rowIndex, { imagePath: res.imagePath }]]));
      toast.success('Đã tải ảnh phụ kiện lên');
    } catch (err: unknown) {
      showErrorToast(err, 'Lỗi tải ảnh phụ kiện');
    } finally {
      if (batch === batchRef.current) trackUploads([rowIndex], -1);
    }
  }, [trackUploads]);

  const handleBatchImageMatch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const tasks: Array<{ rowIndex: number; file: File }> = [];
    files.forEach((file) => {
      const baseName = file.name.replace(/\.[^/.]+$/, '').trim().toUpperCase();
      if (!baseName) return;
      rows.forEach((r) => {
        const codeUpper = (r.data.code || '').trim().toUpperCase();
        if (codeUpper && (baseName === codeUpper || baseName.startsWith(codeUpper))) {
          tasks.push({ rowIndex: r.rowIndex, file });
        }
      });
    });
    if (tasks.length === 0) {
      toast.error('Không tìm thấy dòng nào có Mã phụ kiện khớp với tên file ảnh đã chọn');
      return;
    }

    const batch = batchRef.current;
    const taskRows = tasks.map((t) => t.rowIndex);
    trackUploads(taskRows, 1);
    const results = await Promise.allSettled(
      tasks.map(async (t) => ({ rowIndex: t.rowIndex, res: await uploadAccessoryExcelImage(t.file) })),
    );
    if (batch !== batchRef.current) return;
    const imagePatchByRow = new Map<number, Partial<AccessoryExcelItemData>>();
    results.forEach((item) => {
      if (item.status === 'fulfilled') {
        imagePatchByRow.set(item.value.rowIndex, { imagePath: item.value.res.imagePath });
      }
    });
    if (imagePatchByRow.size > 0) {
      applyRowPatchesRef.current(imagePatchByRow);
      toast.success(`Đã ghép thành công ${imagePatchByRow.size} ảnh theo Mã phụ kiện!`);
    } else {
      toast.error('Tải ảnh hàng loạt thất bại');
    }
    trackUploads(taskRows, -1);
  };

  const handleAddBlankRow = () => {
    const nextIdx = rows.length > 0 ? Math.max(...rows.map((r) => r.rowIndex)) + 1 : 2;
    const resolvedBrandId =
      (defaultBrandId && brands.some((b) => b.id === defaultBrandId)
        ? defaultBrandId
        : brands[0]?.id) ?? null;
    const blankRow: AccessoryExcelPreviewRow = {
      rowIndex: nextIdx,
      action: 'ERROR',
      existingId: null,
      data: {
        code: '', name: '', brandId: resolvedBrandId, categoryId: categories[0]?.id ?? null,
        unit: 'pcs', color: '', specification: null, costPrice: 120000, imagePath: null, isActive: true,
      },
      oldData: null,
      errors: [],
      warnings: [],
    };
    setRows((prev) =>
      reuseUnchangedRows(
        prev,
        revalidateAllAccessoryRows([...prev, blankRow], brands, categories, existingAccessories, pinnedExistingIds),
      ),
    );
    pages.showAppended();
  };

  const handleClearAll = () => {
    setRows([]);
    setPinnedExistingIds(new Map());
    setFileName('');
    startNewBatch();
    toast.success('Đã xóa toàn bộ dữ liệu đang nhập');
  };

  const handleConfirmSave = () => {
    if (uploadingRows.size > 0) return toast.error('Đang tải ảnh, vui lòng chờ xong rồi lưu');
    const validRows = rows.filter((r) => r.action === 'CREATE' || r.action === 'UPDATE');
    if (validRows.length === 0) return toast.error('Không có dòng phụ kiện hợp lệ nào để lưu');
    upsertMutate({
      items: validRows.map((r) => ({
        existingId: r.existingId, code: r.data.code.trim(), name: r.data.name.trim(),
        brandId: r.data.brandId ? Number(r.data.brandId) : null,
        categoryId: r.data.categoryId ? Number(r.data.categoryId) : null,
        unit: r.data.unit, color: r.data.color || '', specification: r.data.specification,
        costPrice: Number(r.data.costPrice) || 0, imagePath: r.data.imagePath ?? null, isActive: r.data.isActive,
      })),
    });
  };

  return {
    rows,
    pages,
    fileName,
    uploadingRows,
    counts,
    duplicateRowCount,
    isPreviewing,
    isSaving,
    handleFileChange,
    handleUpdateCell,
    handleRemoveRow,
    handleDisambiguateDuplicates,
    handleUploadRowImage,
    handleBatchImageMatch,
    handleAddBlankRow,
    handleClearAll,
    handleConfirmSave,
  };
}
