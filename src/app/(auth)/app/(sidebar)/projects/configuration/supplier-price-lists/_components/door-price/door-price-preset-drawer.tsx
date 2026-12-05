'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { getSupplierDoor, getSupplierDoors, saveSupplierPriceListContent } from '@/actions';
import { Input } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, Select, TabState } from '@/components-remake';
import {
  DOOR_PRICE_PRESET_MAP,
  DOOR_PRICE_PRESET_OPTIONS,
  type DoorPricePreset,
  SUPPLIER_PRODUCT_TYPE_MAP,
  SUPPLIER_PRODUCT_TYPE_OPTIONS,
} from '@/config';
import { useCan } from '@/hooks';
import type { SupplierPriceItem, SupplierPriceListBrief, SupplierPriceListDetail, SupplierProductType } from '@/types';
import queryClient from '@/utils/query';
import { getPriceListErrorMessage } from '@/utils/supplier-price';
import { PRICE_LIST_DETAIL_KEY, PRICE_LIST_KEY, PRICE_LIST_STATS_KEY } from '../../_constants/supplier-price-lists.constants';
import { buildPresetItem, findPrefixCollisions } from './build-preset-item';
import { doorDraftListsKey, prepareWorkingDraft, useWorkingDraft, type WorkingDraftPlan } from './use-working-draft';

interface Props {
  /** Mẫu cửa cần khai báo giá; null = đóng */
  doorId: number | null;
  onClose: () => void;
  /** Kiểu bảng bậc: mở trình soạn trên bản nháp với mục mới (chưa lưu) */
  onOpenEditor: (detail: SupplierPriceListDetail, pendingItem: SupplierPriceItem) => void;
  /** NCC chưa có bảng giá nào: mở form tạo bảng giá */
  onCreateList: (supplierId: number) => void;
  /** Chỉ truyền khi có quyền kích hoạt */
  onActivate?: (detail: SupplierPriceListDetail) => void;
}

export function DoorPricePresetDrawer(props: Props) {
  return <PresetInner key={props.doorId ?? 'none'} {...props} />;
}

const fmtList = (l: SupplierPriceListBrief) => `${l.name} v${l.version}`;

function planText(plan: WorkingDraftPlan, chosen: SupplierPriceListBrief | undefined): string {
  if (plan.kind === 'reuse') return `Sẽ thêm vào bản nháp: ${fmtList(chosen ?? plan.drafts[0])}`;
  if (plan.kind === 'duplicate') {
    return plan.from === 'active'
      ? `Chưa có bản nháp mới hơn bảng đang hiệu lực. Sẽ nhân bản "${fmtList(plan.source)}" thành bản nháp mới rồi thêm giá vào đó.`
      : `NCC không có bảng đang hiệu lực. Sẽ nhân bản bản lưu trữ mới nhất "${fmtList(plan.source)}" thành bản nháp rồi thêm giá vào đó.`;
  }
  return 'Nhà cung cấp này chưa có bảng giá nào. Cần tạo bảng giá trước.';
}

// Khai báo giá cho một mẫu cửa: chọn kiểu giá, hệ thống tự ghi một mục vào bản nháp phù hợp (xem useWorkingDraft)
function PresetInner({ doorId, onClose, onOpenEditor, onCreateList, onActivate }: Props) {
  const { can } = useCan();
  const [preset, setPreset] = useState<DoorPricePreset>('fixed');
  const [name, setName] = useState('');
  const [productType, setProductType] = useState<string>('');
  const [price, setPrice] = useState('');
  const [draftId, setDraftId] = useState('');

  const doorQuery = useQuery({ queryKey: ['supplier-door', doorId], queryFn: () => getSupplierDoor(doorId as number), enabled: doorId !== null });
  const door = doorQuery.data ?? null;
  const supplierId = door?.supplierId ?? null;
  const draft = useWorkingDraft(supplierId);
  const siblingsQuery = useQuery({
    queryKey: ['supplier-doors-all-for-price', supplierId],
    queryFn: () => getSupplierDoors({ supplierId: supplierId as number, limit: 9999 }),
    enabled: can('catalog:read') && supplierId !== null,
    staleTime: 60_000,
  });
  const collisions = door ? findPrefixCollisions(door, siblingsQuery.data?.items ?? []) : [];
  const plan = draft.plan;
  const chosen = plan?.kind === 'reuse' ? (plan.drafts.find((d) => String(d.id) === draftId) ?? plan.drafts[0]) : undefined;
  const needProductType = !!door && !door.productType;

  const save = useMutation({
    mutationFn: async () => {
      if (!door || !plan) throw new Error('Chưa tải xong dữ liệu');
      const detail = await prepareWorkingDraft(plan, door.supplierId, chosen?.id);
      const item = buildPresetItem(preset, door, detail.items.map((i) => i.code), {
        name,
        productType: (productType || null) as SupplierProductType | null,
        price: price === '' ? null : Number(price),
      });
      if (preset !== 'fixed') return { detail, item, saved: null };
      const saved = await saveSupplierPriceListContent(detail.id, {
        revision: detail.revision,
        items: [...detail.items, item].map((it, i) => ({ ...it, sortOrder: i })),
      });
      return { detail, item, saved };
    },
    onSuccess: ({ detail, item, saved }) => {
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_KEY] });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_STATS_KEY] });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_DETAIL_KEY] });
      if (!saved) {
        onOpenEditor(detail, item);
        onClose();
        return;
      }
      onClose();
      toast.success(
        (t) => (
          <span className="flex flex-wrap items-center gap-2">
            Đã thêm giá vào bản nháp {fmtList(saved)}.
            {onActivate && (
              <button
                type="button"
                className="cursor-pointer font-semibold text-primary underline"
                onClick={() => {
                  toast.dismiss(t.id);
                  onActivate(saved);
                }}
              >
                Kích hoạt ngay
              </button>
            )}
          </span>
        ),
        { duration: 8000 },
      );
    },
    onError: (e) => {
      // Có thể đã nhân bản được một nháp trước khi lỗi: tải lại danh sách để lần bấm sau tái dùng nháp đó, không nhân bản thừa
      queryClient.invalidateQueries({ queryKey: doorDraftListsKey(supplierId) });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_KEY] });
      toast.error(getPriceListErrorMessage(e, 'Không thể khai báo giá cho mẫu cửa'));
    },
  });

  const submit = () => {
    if (needProductType && !productType) return toast.error('Vui lòng chọn loại sản phẩm: mẫu cửa này chưa được phân loại');
    if (preset === 'fixed' && (price === '' || !Number.isFinite(Number(price)) || Number(price) < 0)) return toast.error('Vui lòng nhập giá (từ 0 trở lên)');
    save.mutate();
  };

  const ready = !!door && !!plan;
  const canSubmit = ready && plan.kind !== 'create';

  return (
    <Drawer isOpen={doorId !== null} onClose={onClose} label="Khai báo giá cho mẫu cửa" width={560}>
      <DrawerHeader compact title="Khai báo giá cho mẫu cửa" onClose={onClose} />
      <DrawerBody>
        <TabState
          loading={doorQuery.isLoading || draft.isLoading}
          error={doorQuery.isError || draft.isError}
          onRetry={() => {
            doorQuery.refetch();
            draft.refetch();
          }}
          empty={!ready}
          emptyText="Không tải được mẫu cửa."
        >
          {door && plan && (
            <div className="flex flex-col gap-4 pt-4">
              <p className="text-sm text-slate-700">
                <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">
                  {door.code} — {door.name}
                </strong>
                <span className="block text-xs text-slate-500">{door.supplier?.name}</span>
              </p>

              <DrawerSection title="Kiểu giá">
                <div className="flex flex-col gap-4">
                  <Select side label="Kiểu giá" value={preset} onChange={(v) => setPreset(v as DoorPricePreset)} options={DOOR_PRICE_PRESET_OPTIONS} />
                  <p className="text-xs text-slate-500">{DOOR_PRICE_PRESET_MAP[preset].hint}</p>
                  <Input label="Tên mục giá" value={name} maxLength={255} placeholder={`Giá ${door.name}`} onChange={(e) => setName(e.target.value)} />
                  {needProductType ? (
                    <Select
                      side
                      label="Loại sản phẩm *"
                      value={productType}
                      onChange={setProductType}
                      options={SUPPLIER_PRODUCT_TYPE_OPTIONS}
                      placeholder="Mẫu cửa chưa phân loại: chọn loại"
                    />
                  ) : (
                    <p className="text-xs text-slate-500">Loại sản phẩm: {door.productType ? SUPPLIER_PRODUCT_TYPE_MAP[door.productType] : ''}</p>
                  )}
                  {preset === 'fixed' ? (
                    <Input
                      label="Giá cho cả bộ (VNĐ) *"
                      type="number"
                      min={0}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="text-right tabular-nums"
                    />
                  ) : (
                    <p className="text-xs text-slate-500">Bấm tiếp tục để mở trình soạn và điền các bậc giá.</p>
                  )}
                </div>
              </DrawerSection>

              {collisions.length > 0 && (
                <p className="flex items-start gap-2 rounded-control border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 size-4 flex-none" aria-hidden />
                  <span>
                    Mục giá áp theo tiền tố mã, nên cũng sẽ áp cho các mẫu: <strong>{collisions.join(', ')}</strong>.
                  </span>
                </p>
              )}

              <DrawerSection title="Nơi ghi giá">
                <div className="flex flex-col gap-3">
                  {plan.kind === 'reuse' && plan.drafts.length > 1 && (
                    <Select
                      side
                      label="Chọn bản nháp"
                      value={String(chosen?.id ?? '')}
                      onChange={setDraftId}
                      options={plan.drafts.map((d) => ({ value: String(d.id), label: fmtList(d), hint: d.code }))}
                    />
                  )}
                  <p className="text-sm text-slate-700">{planText(plan, chosen)}</p>
                  {plan.kind === 'create' && can('supplier_price:create') && (
                    <Button variant="outline" onClick={() => onCreateList(door.supplierId)}>
                      Tạo bảng giá cho NCC này
                    </Button>
                  )}
                </div>
              </DrawerSection>
            </div>
          )}
        </TabState>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" onClick={onClose}>
            Đóng
          </Button>
          <Button className="flex-1 md:flex-none" disabled={!canSubmit} loading={save.isPending} onClick={submit}>
            {preset === 'fixed' ? 'Thêm giá vào bản nháp' : 'Tiếp tục soạn bảng giá'}
          </Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
