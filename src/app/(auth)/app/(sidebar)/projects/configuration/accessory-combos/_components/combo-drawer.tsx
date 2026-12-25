'use client';

import { Copy, Pencil, Star, Trash2 } from 'lucide-react';
import { CatalogOriginTags, RestoreToDefault, isItemCustomized } from '@/components/catalog';
import { Drawer, DrawerBody, DrawerHeader, DrawerSection, IconAction, InfoRow, Tag } from '@/components-remake';
import { getDoorTypeConfig, type AccessoryCombo } from '@/types';
import { formatCurrency } from '@/utils';
import { ComboItemsTable, sumItems } from './combo-items-table';
import { OPENING_TYPE, applyOf } from './combo-list';

interface Props {
  combo: AccessoryCombo | null;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  togglingDefault: boolean;
  onClose: () => void;
  onCopy: (c: AccessoryCombo) => void;
  onEdit: (c: AccessoryCombo) => void;
  onDelete: (c: AccessoryCombo) => void;
  onToggleDefault: (c: AccessoryCombo) => void;
}

// Giá gói nhập riêng nên có thể khác tổng các món theo giá nhập hiện tại: hiện cả hai để dễ đối chiếu
function PriceSummary({ combo: c }: { combo: AccessoryCombo }) {
  const price = c.totalComboPrice || 0;
  const diff = Math.round(price - sumItems(c.comboItems ?? []));
  return (
    <div className="mb-5 rounded-block bg-slate-50 px-4 py-3">
      <p className="text-xs font-medium text-slate-500">Giá gói</p>
      <p className="mt-0.5 font-heading text-xl font-semibold tabular-nums text-slate-900">{formatCurrency(price)}</p>
      <p className={`mt-1 text-xs ${diff ? 'text-amber-700' : 'text-slate-500'}`}>
        {diff ? `${diff > 0 ? 'Cao' : 'Thấp'} hơn tổng các món ${formatCurrency(Math.abs(diff))}` : 'Bằng tổng các món theo giá nhập hiện tại'}
      </p>
    </div>
  );
}

// Xem nhanh một gói combo; Sửa/Sao chép mở drawer form riêng
export function ComboDrawer({ combo: c, canCreate, canEdit, canDelete, togglingDefault, onClose, onCopy, onEdit, onDelete, onToggleDefault }: Props) {
  const doorTypes = c?.doorTypes?.filter(Boolean) ?? [];
  return (
    <Drawer isOpen={!!c} onClose={onClose} label="Chi tiết gói combo" width={720}>
      {c && (
        <>
          <DrawerHeader
            compact
            title="Gói combo"
            onClose={onClose}
            actions={
              <>
                <RestoreToDefault
                  kind="combo"
                  id={c.id}
                  name={c.name}
                  isCustomized={isItemCustomized(c)}
                  onRestored={onClose}
                />
                {canEdit && (
                  <IconAction label={c.isDefault ? 'Bỏ mặc định' : 'Đặt làm mặc định'} disabled={togglingDefault} onClick={() => onToggleDefault(c)}>
                    <Star size={16} className={c.isDefault ? 'fill-primary text-primary' : ''} />
                  </IconAction>
                )}
                {canCreate && (
                  <IconAction label="Sao chép" onClick={() => onCopy(c)}>
                    <Copy size={16} />
                  </IconAction>
                )}
                {canEdit && (
                  <IconAction label="Sửa" onClick={() => onEdit(c)}>
                    <Pencil size={16} />
                  </IconAction>
                )}
                {canDelete && (
                  <IconAction label="Xóa" danger onClick={() => onDelete(c)}>
                    <Trash2 size={16} />
                  </IconAction>
                )}
              </>
            }
          />
          <DrawerBody>
            <div className="pt-4">
              <h3 className="text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">{c.name}</h3>
              <p className="mb-4 mt-2 flex flex-wrap items-center gap-1.5">
                <Tag tone="blue">{c.code}</Tag>
                <CatalogOriginTags item={c} />
                <Tag tone={applyOf(c).tone}>{applyOf(c).label}</Tag>
                {c.isDefault && <Tag tone="amber">Mặc định</Tag>}
                {c.isActive ? <Tag tone="green">Hoạt động</Tag> : <Tag>Tạm ngưng</Tag>}
              </p>
              <PriceSummary combo={c} />
              <DrawerSection title="Thông tin">
                <div className="grid gap-3 md:grid-cols-2 md:gap-x-6">
                  <InfoRow label="Hãng">{c.brand?.name || '–'}</InfoRow>
                  {c.applyFor === 'huong_mo' && (
                    <InfoRow label="Kiểu mở">{(c.openingType && OPENING_TYPE[c.openingType]) || c.openingType || '–'}</InfoRow>
                  )}
                  <InfoRow label="Số cánh mỗi bộ">{c.sashesPerSet ?? 'Chưa khai'}</InfoRow>
                  <InfoRow label="Loại cửa">{doorTypes.length ? doorTypes.map((d) => getDoorTypeConfig(d).label).join(', ') : '–'}</InfoRow>
                </div>
                <InfoRow label="Mô tả">{c.description || '–'}</InfoRow>
              </DrawerSection>
              <DrawerSection title={`Các món (${c.comboItems?.length ?? 0})`}>
                <ComboItemsTable items={c.comboItems ?? []} />
              </DrawerSection>
            </div>
          </DrawerBody>
        </>
      )}
    </Drawer>
  );
}
