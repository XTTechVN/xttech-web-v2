'use client';

import { useState } from 'react';
import { ClipboardCheck, MapPin, Pencil, Trash2 } from 'lucide-react';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, IconAction, InfoRow, Tabs, Tag } from '@/components-remake';
import { useStockCount } from '@/components/warehouse/stock-count';
import { WAREHOUSE_ITEM_TYPE_MAP } from '@/config';
import { useCan } from '@/hooks';
import type { WarehouseItem } from '@/types';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { fmtDateTime, money, num } from '../format';
import { isLow } from './stock-list';
import { ITEM_COUNT_FORM_ID, ItemCountForm } from './item-count-form';
import { ITEM_FORM_ID, ItemForm } from './item-form';
import { ItemHistory } from './item-history';

const TABS: { value: 'info' | 'history'; label: string }[] = [
  { value: 'info', label: 'Thông tin' },
  { value: 'history', label: 'Lịch sử' },
];

interface Props {
  item: WarehouseItem | null;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
  onDelete: (i: WarehouseItem) => void;
}

const MODE_TITLE = { view: 'Mặt hàng', edit: 'Chỉnh sửa mặt hàng', count: 'Cân kho' };

// Xem nhanh một mặt hàng; Sửa và Cân kho diễn ra ngay trong drawer này
export function ItemDrawer({ item: i, canEdit, canDelete, onClose, onDelete }: Props) {
  const [mode, setMode] = useState<keyof typeof MODE_TITLE>('view');
  const [pending, setPending] = useState(false);
  // Nhớ theo id để mở mặt hàng khác luôn bắt đầu ở tab Thông tin
  const [historyFor, setHistoryFor] = useState<number | null>(null);
  const { can } = useCan();
  const canReadHistory = can('warehouse_receipt:read');
  const canCount = can('warehouse_receipt:create') && can('warehouse_item:read');
  const viewing = mode === 'view';
  const showHistory = canReadHistory && viewing && !!i && historyFor === i.id;
  const count = useStockCount(() => setMode('view'));

  const close = () => {
    setMode('view');
    setHistoryFor(null);
    onClose();
  };

  return (
    <Drawer isOpen={!!i} onClose={close} label="Chi tiết mặt hàng" width={520}>
      {i && (
        <>
          <DrawerHeader
            compact
            title={MODE_TITLE[mode]}
            onClose={close}
            actions={
              viewing && (
                <>
                  {canCount && (
                    <Button
                      variant="outline"
                      icon={<ClipboardCheck size={16} />}
                      onClick={() => {
                        count.resetError();
                        setMode('count');
                      }}
                    >
                      Cân kho
                    </Button>
                  )}
                  {canEdit && (
                    <IconAction label="Sửa" onClick={() => setMode('edit')}>
                      <Pencil size={16} />
                    </IconAction>
                  )}
                  {canDelete && (
                    <IconAction label="Xóa" danger onClick={() => onDelete(i)}>
                      <Trash2 size={16} />
                    </IconAction>
                  )}
                </>
              )
            }
          />
          {canReadHistory && viewing && (
            <Tabs
              label="Nội dung mặt hàng"
              tabs={TABS}
              value={showHistory ? 'history' : 'info'}
              onChange={(tab) => setHistoryFor(tab === 'history' ? i.id : null)}
            />
          )}
          <DrawerBody>
            <div className="pt-4">
              {mode === 'edit' ? (
                <ItemForm key={i.id} initial={i} onDone={close} onPendingChange={setPending} />
              ) : mode === 'count' ? (
                <ItemCountForm key={i.id} item={i} errorMessage={count.errorMessage} onSubmit={count.submit} />
              ) : showHistory ? (
                <ItemHistory key={i.id} itemId={i.id} unit={i.unit} />
              ) : (
                <>
                  <h3 className="text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">{i.itemName}</h3>
                  <p className="mb-4 mt-2 flex flex-wrap items-center gap-1.5">
                    <Tag tone="blue">{i.itemCode}</Tag>
                    <Tag>{WAREHOUSE_ITEM_TYPE_MAP[i.itemType] ?? i.itemType}</Tag>
                    {isLow(i) ? <Tag tone="red">Sắp hết hàng</Tag> : <Tag tone="green">Đủ tồn kho</Tag>}
                  </p>
                  <DrawerSection title="Tồn kho">
                    <InfoRow label="Tồn thực tế">
                      {num(i.currentStock)} {toDisplayUnit(i.unit)}
                    </InfoRow>
                    <InfoRow label="Đã giữ chỗ">{num(i.reservedQty)}</InfoRow>
                    <InfoRow label="Khả dụng">
                      <strong className="font-semibold">{num(i.availableStock)}</strong>
                    </InfoRow>
                    <InfoRow label="Định mức tối thiểu">{num(i.minStockLevel)}</InfoRow>
                  </DrawerSection>
                  <DrawerSection title="Thông tin">
                    {i.brandName && <InfoRow label="Hãng">{i.brandName}</InfoRow>}
                    {i.colorName && <InfoRow label="Màu sắc">{i.colorName}</InfoRow>}
                    {i.standardLengthMm > 0 && <InfoRow label="Chiều dài">{num(i.standardLengthMm)} mm</InfoRow>}
                    {i.openingUnitCost != null && <InfoRow label="Giá tồn đầu">{money(i.openingUnitCost)}</InfoRow>}
                    <InfoRow label="Giá vốn bình quân">{money(i.costPrice)}</InfoRow>
                    <InfoRow label="Vị trí kho">
                      {i.location ? (
                        <span className="inline-flex items-start gap-1">
                          <MapPin size={14} className="mt-0.5 flex-none text-slate-400" />
                          {i.location}
                        </span>
                      ) : (
                        '–'
                      )}
                    </InfoRow>
                    <InfoRow label="Cập nhật">{fmtDateTime(i.updatedAt)}</InfoRow>
                  </DrawerSection>
                </>
              )}
            </div>
          </DrawerBody>
          {!viewing && (
            <DrawerFooter>
              <div className="flex justify-end gap-2">
                <Button variant="outline" className="flex-1 md:flex-none" disabled={pending || count.pending} onClick={() => setMode('view')}>
                  Hủy
                </Button>
                {mode === 'edit' ? (
                  <Button type="submit" form={ITEM_FORM_ID} className="flex-1 md:flex-none" loading={pending}>
                    Lưu
                  </Button>
                ) : (
                  <Button type="submit" form={ITEM_COUNT_FORM_ID} className="flex-1 md:flex-none" loading={count.pending}>
                    {count.submitLabel}
                  </Button>
                )}
              </div>
            </DrawerFooter>
          )}
        </>
      )}
    </Drawer>
  );
}
