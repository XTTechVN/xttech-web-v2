'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Pencil, Trash2 } from 'lucide-react';
import { Button, Drawer, DrawerBody, DrawerHeader, DrawerSection, IconAction, InfoRow, Tag } from '@/components-remake';
import { getDoorAutoBases, PriceCoverageTag, shouldShowReferenceCost, useDoorPriceCoverage, useActivePriceCatalog } from '@/components/supplier-price';
import { DOOR_PRICE_COVERAGE_MAP, SUPPLIER_PRODUCT_TYPE_MAP, getPositionDoorTypeLabel as getSupplierDoorTypeLabel } from '@/config';
import { useCan } from '@/hooks';
import type { SupplierDoor } from '@/types';
import { getFileUrl } from '@/utils';
import { costPerSqm } from './supplier-door-list';

interface Props {
  door: SupplierDoor | null;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
  onEdit: (d: SupplierDoor) => void;
  onDelete: (d: SupplierDoor) => void;
}

// Xem nhanh một mẫu cửa NCC; Sửa mở drawer form riêng
export function SupplierDoorDrawer({ door: d, canEdit, canDelete, onClose, onEdit, onDelete }: Props) {
  const { can } = useCan();
  const router = useRouter();
  const pathname = usePathname();
  const coverage = useDoorPriceCoverage(d ? [d] : []).get(d?.id ?? 0);
  const catalog = useActivePriceCatalog(d?.supplierId).data;
  // Sản phẩm Backend tự chọn cho mẫu này: cùng nguồn với nhãn tình trạng giá
  const bases = getDoorAutoBases(catalog, d?.id);
  // Nhân bản bản nháp cần create, sửa nháp cần update, mở tab cần read (khớp route_map của Backend)
  const canDeclarePrice = can('supplier_price:read') && can('supplier_price:update') && can('supplier_price:create');

  return (
    <Drawer isOpen={!!d} onClose={onClose} label="Chi tiết mẫu cửa nhà cung cấp">
      {d && (
        <>
          <DrawerHeader
            compact
            title="Mẫu cửa nhà cung cấp"
            onClose={onClose}
            actions={
              <>
                {canEdit && (
                  <IconAction label="Sửa" onClick={() => onEdit(d)}>
                    <Pencil size={16} />
                  </IconAction>
                )}
                {canDelete && (
                  <IconAction label="Xóa" danger onClick={() => onDelete(d)}>
                    <Trash2 size={16} />
                  </IconAction>
                )}
              </>
            }
          />
          <DrawerBody>
            <div className="pt-4">
              <h3 className="text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">{d.name}</h3>
              <p className="mb-4 mt-2 flex flex-wrap items-center gap-1.5">
                <Tag tone="blue">{d.code}</Tag>
                <Tag tone="violet">{getSupplierDoorTypeLabel(d.doorType)}</Tag>
                {d.isActive ? <Tag tone="green">Đang sử dụng</Tag> : <Tag>Tạm ngưng</Tag>}
              </p>
              <DrawerSection title="Thông tin">
                <InfoRow label="Nhà cung cấp">{d.supplier?.name || '–'}</InfoRow>
                <InfoRow label="Điện thoại">{d.supplier?.phone || '–'}</InfoRow>
                <InfoRow label="Loại sản phẩm">{d.productType ? SUPPLIER_PRODUCT_TYPE_MAP[d.productType] : 'Chưa phân loại'}</InfoRow>
                <InfoRow label="Tình trạng giá">
                  <div className="flex flex-col items-start gap-1.5">
                    {coverage && coverage !== 'unknown' ? (
                      <>
                        <PriceCoverageTag coverage={coverage} />
                        <span className="text-xs text-slate-500">{DOOR_PRICE_COVERAGE_MAP[coverage].hint}</span>
                      </>
                    ) : (
                      <span className="text-slate-500">Chưa xác định</span>
                    )}
                    {bases.length > 0 && (
                      <ul className="flex flex-col gap-0.5 text-xs text-slate-700">
                        {bases.map((b) => (
                          <li key={b.code}>{b.name}</li>
                        ))}
                      </ul>
                    )}
                    {canDeclarePrice ? (
                      <Button variant="outline" onClick={() => router.push(`${pathname}?tab=supplier-price-lists&forDoor=${d.id}`)}>
                        Khai báo giá cho mẫu này
                      </Button>
                    ) : (
                      <span className="text-xs text-slate-500">Nhờ bộ phận kỹ thuật khai báo giá cho mẫu này.</span>
                    )}
                  </div>
                </InfoRow>
                {d.referenceCostPerSqm !== null && shouldShowReferenceCost(coverage) && (
                  <InfoRow label="Đơn giá theo m² (khi NCC chưa có bảng giá)">{costPerSqm(d.referenceCostPerSqm)}</InfoRow>
                )}
                <InfoRow label="Quy cách">{d.specification || '–'}</InfoRow>
              </DrawerSection>
              {d.images?.length > 0 && (
                <DrawerSection title={`Hình ảnh (${d.images.length})`}>
                  <ul className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2">
                    {d.images.map((img) => (
                      <li key={img.id} className="aspect-square overflow-hidden rounded-control border border-slate-200 bg-slate-50">
                        <img src={getFileUrl(img.imageUrl)} alt={d.name} loading="lazy" className="size-full object-cover" />
                      </li>
                    ))}
                  </ul>
                </DrawerSection>
              )}
            </div>
          </DrawerBody>
        </>
      )}
    </Drawer>
  );
}
