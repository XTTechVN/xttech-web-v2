'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Calculator } from 'lucide-react';
import toast from 'react-hot-toast';
import { recalculatePositionSupplierPrice } from '@/actions';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, Tag } from '@/components-remake';
import { PriceBreakdown, WallThicknessInput, formatPrice, needsWallThickness, useActivePriceCatalog } from '@/components/supplier-price';
import { useCan } from '@/hooks';
import type { PositionPriceRecalcResult, ProjectDoorPosition } from '@/types';
import { getPriceRecalcErrorMessage } from '@/utils/supplier-price';
import queryClient from '@/utils/query';

interface Props {
  projectId: number;
  position: ProjectDoorPosition | null;
  onClose: () => void;
}

const totalOf = (r: PositionPriceRecalcResult): { before: number | null; after: number | null } => ({
  before: r.before ? (r.before.finalTotal ?? r.before.calculatedTotal) : null,
  after: r.after.calculatedTotal,
});

// Xem giá vốn theo bảng giá NCC của một cửa; "Tính lại" chạy dryRun để xem chênh lệch rồi mới xác nhận ghi
export function PositionSupplierPriceDrawer(props: Props) {
  // key theo vị trí: đổi cửa thì bỏ kết quả xem trước cũ
  return <PositionSupplierPriceDrawerInner key={props.position?.id ?? 'none'} {...props} />;
}

function PositionSupplierPriceDrawerInner({ projectId, position, onClose }: Props) {
  const { can } = useCan();
  const [preview, setPreview] = useState<PositionPriceRecalcResult | null>(null);
  const snapshot = position?.supplierPriceSnapshot ?? null;
  // Độ dày tường điền sẵn theo giá trị đang lưu trên vị trí; null = giữ giá trị đang lưu khi tính lại
  const [wallThicknessMm, setWallThicknessMm] = useState<number | null>(position?.wallThicknessMm ?? null);

  const canRecalc =
    !!position &&
    position.fulfillmentType === 'outsourced' &&
    !!position.supplierId &&
    can('project_door_position:update') &&
    !position.isContracted;

  const catalog = useActivePriceCatalog(position?.supplierId, !!snapshot || canRecalc);
  const activeList = catalog.data?.priceList ?? null;
  const isOldList = !!snapshot && !!activeList && activeList.id !== snapshot.priceListId;
  // Tính lại dùng bảng giá đang hiệu lực: hỏi độ dày tường khi bảng đó cần cho mẫu cửa này
  const chosenCodes = [snapshot?.baseItemCode, ...(snapshot?.selections ?? []).map((s) => s.itemCode)].filter((c): c is string => !!c);
  const requiresWall = canRecalc && needsWallThickness(catalog.data, position?.supplierDoorId, chosenCodes);

  const recalc = useMutation({
    mutationFn: (dryRun: boolean) =>
      recalculatePositionSupplierPrice(projectId, position?.id ?? 0, { dryRun, wallThicknessMm: requiresWall ? wallThicknessMm : null }),
    onSuccess: (result, dryRun) => {
      if (dryRun) return setPreview(result);
      queryClient.invalidateQueries({ queryKey: ['project_positions', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      toast.success('Đã tính lại giá vốn theo bảng giá');
      onClose();
    },
    onError: (e) => toast.error(getPriceRecalcErrorMessage(e, 'Không thể tính lại giá vốn')),
  });

  const totals = preview ? totalOf(preview) : null;
  const delta = totals && totals.before !== null && totals.after !== null ? totals.after - totals.before : null;

  return (
    <Drawer isOpen={!!position} onClose={onClose} label="Giá vốn theo bảng giá nhà cung cấp" width={560}>
      <DrawerHeader compact title={`Giá vốn NCC · ${position?.code ?? ''}`} onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-4">
          <p className="flex flex-wrap items-center gap-1.5 text-sm text-slate-700">
            <span>Giá vốn hiện tại:</span>
            <strong className="font-mono tabular-nums text-slate-900">{formatPrice(position?.supplierCostPrice)}</strong>
            {snapshot?.manualOverride && <Tag tone="amber">Nhập tay</Tag>}
            {isOldList && activeList && snapshot && (
              <Tag tone="amber">{`Bảng giá cũ (v${snapshot.priceListVersion}, đang hiệu lực v${activeList.version})`}</Tag>
            )}
          </p>

          {snapshot ? (
            <PriceBreakdown breakdown={snapshot} />
          ) : (
            <p className="rounded-control border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
              Vị trí này chưa tính giá theo bảng giá nhà cung cấp (giá nhập tay hoặc theo đơn giá dự phòng).
            </p>
          )}

          {requiresWall && (
            <WallThicknessInput
              value={wallThicknessMm}
              onChange={(v) => {
                setWallThicknessMm(v);
                setPreview(null);
              }}
              hint="Dùng khi tính lại theo bảng giá. Để trống thì giữ độ dày tường đang lưu trên vị trí."
            />
          )}

          {preview && totals && (
            <DrawerSection title="Kết quả tính lại (chưa ghi)">
              <div className="flex flex-col gap-3">
                <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-slate-600">Trước</dt>
                  <dd className="text-right font-mono tabular-nums">{formatPrice(totals.before)}</dd>
                  <dt className="text-slate-600">Sau</dt>
                  <dd className="text-right font-mono tabular-nums text-primary">{formatPrice(totals.after)}</dd>
                  {delta !== null && (
                    <>
                      <dt className="text-slate-600">Chênh lệch</dt>
                      <dd className="text-right font-mono tabular-nums">{`${delta > 0 ? '+' : ''}${formatPrice(delta)}`}</dd>
                    </>
                  )}
                </dl>
                {snapshot?.manualOverride && (
                  <p className="text-xs text-amber-800">Vị trí này đang dùng giá nhập tay. Kiểm tra kỹ số sau khi tính lại trước khi xác nhận.</p>
                )}
                {!preview.after.complete && (
                  <p className="text-xs text-amber-800">Bảng giá chưa đủ để ra tổng giá. Xem cảnh báo bên dưới trước khi xác nhận.</p>
                )}
                <PriceBreakdown breakdown={preview.after} />
              </div>
            </DrawerSection>
          )}
        </div>
      </DrawerBody>
      {canRecalc && (
        <DrawerFooter>
          <div className="flex flex-wrap justify-end gap-2">
            {preview ? (
              <>
                <Button variant="outline" disabled={recalc.isPending} onClick={() => setPreview(null)}>
                  Bỏ qua
                </Button>
                <Button loading={recalc.isPending} onClick={() => recalc.mutate(false)}>
                  Xác nhận tính lại
                </Button>
              </>
            ) : (
              <Button variant="outline" icon={<Calculator size={16} />} loading={recalc.isPending} onClick={() => recalc.mutate(true)}>
                Tính lại theo bảng giá mới
              </Button>
            )}
          </div>
        </DrawerFooter>
      )}
    </Drawer>
  );
}
