'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Archive, CheckCircle2, Copy, Download, FileSpreadsheet, ListTree, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { archiveSupplierPriceList, deleteSupplierPriceList, duplicateSupplierPriceList, exportSupplierPriceList, getSupplierPriceList } from '@/actions';
import {
  Button,
  ConfirmDelete,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerSection,
  IconAction,
  InfoRow,
  Tag,
  TabState,
} from '@/components-remake';
import { PriceFlags, formatDate, formatRange } from '@/components/supplier-price';
import { SUPPLIER_PRICE_ACTIVE_KEY, SUPPLIER_PRICE_STATUS_MAP } from '@/config';
import { useCan } from '@/hooks';
import type { SupplierPriceListDetail } from '@/types';
import { showErrorToast } from '@/utils';
import queryClient from '@/utils/query';
import { getPriceListErrorMessage } from '@/utils/supplier-price';
import { PRICE_LIST_DETAIL_KEY, PRICE_LIST_KEY, PRICE_LIST_STATS_KEY } from '../_constants/supplier-price-lists.constants';

interface Props {
  priceListId: number | null;
  onClose: () => void;
  onEditHeader: (d: SupplierPriceListDetail) => void;
  onOpenEditor: (d: SupplierPriceListDetail) => void;
  onActivate: (d: SupplierPriceListDetail) => void;
  onOpenOther: (id: number) => void;
}

type Pending = 'archive' | 'delete' | null;

const invalidateAll = () => {
  queryClient.invalidateQueries({ queryKey: [PRICE_LIST_KEY] });
  queryClient.invalidateQueries({ queryKey: [PRICE_LIST_STATS_KEY] });
  queryClient.invalidateQueries({ queryKey: [PRICE_LIST_DETAIL_KEY] });
  // Kích hoạt / lưu trữ đổi bảng giá hiệu lực của NCC. reset (không chỉ invalidate): refetch 404 sau khi lưu trữ sẽ giữ data cũ nên nhãn kẹt ở 'đã có giá'
  queryClient.resetQueries({ queryKey: [SUPPLIER_PRICE_ACTIVE_KEY] });
};

// Xem một bảng giá; các nút hiện theo `_can` của Backend (và trạng thái cho Lưu trữ)
export function PriceListDrawer({ priceListId, onClose, onEditHeader, onOpenEditor, onActivate, onOpenOther }: Props) {
  const { can } = useCan();
  const [pending, setPending] = useState<Pending>(null);

  const detailQuery = useQuery({
    queryKey: [PRICE_LIST_DETAIL_KEY, priceListId],
    queryFn: () => getSupplierPriceList(priceListId as number),
    enabled: priceListId !== null,
  });
  const d = detailQuery.data ?? null;

  const archive = useMutation({
    mutationFn: () => archiveSupplierPriceList(priceListId as number),
    onSuccess: () => {
      invalidateAll();
      toast.success('Đã lưu trữ bảng giá');
      setPending(null);
    },
    onError: (e) => toast.error(getPriceListErrorMessage(e, 'Không thể lưu trữ bảng giá')),
  });
  const remove = useMutation({
    mutationFn: () => deleteSupplierPriceList(priceListId as number),
    onSuccess: () => {
      invalidateAll();
      toast.success('Đã xóa bản nháp');
      setPending(null);
      onClose();
    },
    onError: (e) => toast.error(getPriceListErrorMessage(e, 'Không thể xóa bảng giá')),
  });
  const duplicate = useMutation({
    mutationFn: () => duplicateSupplierPriceList(priceListId as number),
    onSuccess: (copy) => {
      invalidateAll();
      toast.success('Đã nhân bản thành bản nháp mới');
      onOpenOther(copy.id);
    },
    onError: (e) => toast.error(getPriceListErrorMessage(e, 'Không thể nhân bản bảng giá')),
  });
  const exportExcel = useMutation({
    mutationFn: () => exportSupplierPriceList(priceListId as number),
    onError: (e) => showErrorToast(e, 'Không thể xuất bảng giá'),
  });

  const isDraft = d?.status === 'draft';
  const canEdit = isDraft && !!d?._can?.update;
  const status = d ? SUPPLIER_PRICE_STATUS_MAP[d.status] : null;
  const baseCount = d?.items.filter((i) => i.kind === 'base').length ?? 0;

  return (
    <>
      <Drawer isOpen={priceListId !== null} onClose={onClose} label="Chi tiết bảng giá nhà cung cấp" width={560}>
        <DrawerHeader
          compact
          title="Bảng giá nhà cung cấp"
          onClose={onClose}
          actions={
            d && (
              <>
                {canEdit && (
                  <IconAction label="Sửa thông tin" onClick={() => onEditHeader(d)}>
                    <Pencil size={16} />
                  </IconAction>
                )}
                {isDraft && d._can?.delete && (
                  <IconAction label="Xóa bản nháp" danger onClick={() => setPending('delete')}>
                    <Trash2 size={16} />
                  </IconAction>
                )}
              </>
            )
          }
        />
        <DrawerBody>
          <TabState loading={detailQuery.isLoading} error={detailQuery.isError} onRetry={() => detailQuery.refetch()} empty={!d} emptyText="Không tìm thấy bảng giá.">
            {d && status && (
              <div className="pt-4">
                <h3 className="text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">{d.name}</h3>
                <p className="mb-4 mt-2 flex flex-wrap items-center gap-1.5">
                  <Tag tone="blue">{d.code}</Tag>
                  <Tag tone="violet">{`v${d.version}`}</Tag>
                  <Tag tone={status.tone}>{status.label}</Tag>
                </p>
                <DrawerSection title="Thông tin">
                  <InfoRow label="Nhà cung cấp">{d.supplier?.name || '–'}</InfoRow>
                  <InfoRow label="Hiệu lực">{formatRange(d.effectiveFrom, d.effectiveTo)}</InfoRow>
                  <InfoRow label="Kích hoạt lúc">{d.activatedAt ? formatDate(d.activatedAt) : '–'}</InfoRow>
                  <InfoRow label="Số mục">{`${d.itemCount} (${baseCount} sản phẩm, ${d.itemCount - baseCount} phát sinh)`}</InfoRow>
                  <InfoRow label="Giá đã gồm">
                    <PriceFlags includesVat={d.includesVat} includesShipping={d.includesShipping} includesInstallation={d.includesInstallation} showVatWarning />
                  </InfoRow>
                </DrawerSection>
                <DrawerSection title="Điều kiện">
                  <InfoRow label="Thời gian sản xuất">{d.leadTimeNote || '–'}</InfoRow>
                  <InfoRow label="Thanh toán">{d.paymentTerms || '–'}</InfoRow>
                  <InfoRow label="Bảo hành">{d.warrantyNote || '–'}</InfoRow>
                  <InfoRow label="Ghi chú">{d.note || '–'}</InfoRow>
                  <InfoRow label="Tệp nguồn">{d.sourceFileName || '–'}</InfoRow>
                </DrawerSection>
                {!isDraft && <p className="mt-3 text-xs text-slate-500">Bảng giá đã kích hoạt hoặc lưu trữ không sửa được. Nhân bản thành bản nháp để chỉnh sửa.</p>}
              </div>
            )}
          </TabState>
        </DrawerBody>
        {d && (
          <DrawerFooter>
            <div className="flex flex-wrap justify-end gap-2">
              {d._can?.export && (
                <Button variant="outline" icon={<Download size={16} />} iconOnly="mobile" loading={exportExcel.isPending} onClick={() => exportExcel.mutate()}>
                  Xuất Excel
                </Button>
              )}
              {can('supplier_price:create') && (
                <Button variant="outline" icon={<Copy size={16} />} iconOnly="mobile" loading={duplicate.isPending} onClick={() => duplicate.mutate()}>
                  Nhân bản
                </Button>
              )}
              {d.status === 'active' && can('supplier_price:activate') && (
                <Button variant="outline" icon={<Archive size={16} />} iconOnly="mobile" onClick={() => setPending('archive')}>
                  Lưu trữ
                </Button>
              )}
              <Button variant="outline" icon={canEdit ? <ListTree size={16} /> : <FileSpreadsheet size={16} />} onClick={() => onOpenEditor(d)}>
                {canEdit ? 'Sửa nội dung' : 'Xem nội dung'}
              </Button>
              {isDraft && d._can?.activate && (
                <Button icon={<CheckCircle2 size={16} />} onClick={() => onActivate(d)}>
                  Kích hoạt
                </Button>
              )}
            </div>
          </DrawerFooter>
        )}
      </Drawer>

      <ConfirmDelete
        isOpen={pending === 'delete'}
        title="Xác nhận xóa bản nháp"
        pending={remove.isPending}
        onClose={() => setPending(null)}
        onConfirm={() => remove.mutate()}
      >
        Xóa bản nháp <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{d?.code} — {d?.name}</strong>?
      </ConfirmDelete>
      <ConfirmDelete
        isOpen={pending === 'archive'}
        title="Xác nhận lưu trữ bảng giá"
        tone="primary"
        confirmLabel="Lưu trữ"
        warning=""
        pending={archive.isPending}
        onClose={() => setPending(null)}
        onConfirm={() => archive.mutate()}
      >
        Lưu trữ <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{d?.name}</strong>? Nhà cung cấp sẽ không còn bảng giá đang hiệu lực cho đến khi kích hoạt bản khác.
      </ConfirmDelete>
    </>
  );
}
