import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { commitPriceListImport, getPriceListImportTemplate, previewPriceListImport } from '@/actions';
import type { PriceListImportPreview, SupplierPriceListDetail } from '@/types';
import { showErrorToast } from '@/utils';
import queryClient from '@/utils/query';
import { getApiErrorCode, getPriceListErrorMessage } from '@/utils/supplier-price';
import { PRICE_LIST_DETAIL_KEY, PRICE_LIST_KEY, PRICE_LIST_STATS_KEY } from '../../_constants/supplier-price-lists.constants';

// Luồng nhập Excel: tải mẫu → chọn NCC + tệp → xem trước (không ghi DB) → lưu thành bản nháp.
// 409 IMPORT_DUPLICATE: hỏi xác nhận rồi gửi lại với force=true
export function usePriceListImport(onImported: (d: SupplierPriceListDetail) => void) {
  const [supplierId, setSupplierId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PriceListImportPreview | null>(null);
  const [overwriteDraft, setOverwriteDraft] = useState(true);
  const [askForce, setAskForce] = useState(false);

  const template = useMutation({
    mutationFn: getPriceListImportTemplate,
    onError: (e) => showErrorToast(e, 'Không thể tải tệp mẫu'),
  });

  const previewMutation = useMutation({
    mutationFn: (v: { file: File; supplierId: string }) => previewPriceListImport(Number(v.supplierId), v.file),
    onSuccess: setPreview,
    onError: (e) => {
      setPreview(null);
      toast.error(getPriceListErrorMessage(e, 'Không thể đọc tệp Excel'));
    },
  });

  const commit = useMutation({
    mutationFn: (force: boolean) => {
      if (!preview) throw new Error('Chưa có bản xem trước');
      return commitPriceListImport({
        supplierId: Number(supplierId),
        targetPriceListId: overwriteDraft ? preview.existingDraftId : null,
        header: preview.header,
        items: preview.items,
        sourceFileName: file?.name ?? null,
        sourceFileHash: preview.sourceFileHash,
        force,
      });
    },
    onSuccess: (detail) => {
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_KEY] });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_STATS_KEY] });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_DETAIL_KEY] });
      toast.success('Đã lưu bảng giá thành bản nháp');
      setAskForce(false);
      onImported(detail);
    },
    onError: (e) => {
      if (getApiErrorCode(e) === 'IMPORT_DUPLICATE') {
        setAskForce(true);
        return;
      }
      setAskForce(false);
      toast.error(getPriceListErrorMessage(e, 'Không thể lưu bảng giá'));
    },
  });

  const pickFile = (f: File | null) => {
    setFile(f);
    setPreview(null);
    if (f && supplierId) previewMutation.mutate({ file: f, supplierId });
  };

  const pickSupplier = (id: string) => {
    setSupplierId(id);
    setPreview(null);
    if (file && id) previewMutation.mutate({ file, supplierId: id });
  };

  return {
    supplierId,
    file,
    preview,
    overwriteDraft,
    askForce,
    template,
    previewMutation,
    commit,
    pickFile,
    pickSupplier,
    setOverwriteDraft,
    setAskForce,
  };
}
