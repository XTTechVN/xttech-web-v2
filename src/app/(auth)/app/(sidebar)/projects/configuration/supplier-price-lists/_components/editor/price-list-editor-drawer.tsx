'use client';

import { useState } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import { Button, ConfirmDiscard, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Tabs } from '@/components-remake';
import type { SupplierPriceItem, SupplierPriceListDetail } from '@/types';
import { CalcTester } from './calc-tester';
import { type EditorTab, EDITOR_TABS, MAX_ITEMS } from './editor.constants';
import { ItemForm } from './item-form';
import { ItemsTable } from './items-table';
import { usePriceListEditor } from './use-price-list-editor';

interface Props {
  isOpen: boolean;
  /** Bảng giá đang soạn; cha giữ lại giá trị cũ khi đóng để drawer chạy hiệu ứng thoát */
  detail: SupplierPriceListDetail;
  onClose: () => void;
  onSaved: (d: SupplierPriceListDetail) => void;
  /** Mục mới chưa lưu: thêm vào cuối danh sách và mở sẵn để soạn */
  pendingItem?: SupplierPriceItem;
}

export function PriceListEditorDrawer(props: Props) {
  return <EditorInner key={`${props.detail.id}-${props.pendingItem?.code ?? ''}`} {...props} />;
}

// Soạn nội dung bản nháp: 3 tab Sản phẩm / Phát sinh / Thử tính. Chỉ sửa được khi status=draft và `_can.update`
function EditorInner({ isOpen, detail, onClose, onSaved, pendingItem }: Props) {
  const readOnly = detail.status !== 'draft' || !detail._can?.update;
  const ed = usePriceListEditor(detail, onSaved, pendingItem);
  const [tab, setTab] = useState<EditorTab>('base');
  const [editing, setEditing] = useState<number | null>(pendingItem ? detail.items.length : null);
  const [discarding, setDiscarding] = useState(false);

  const requestClose = () => (ed.dirty ? setDiscarding(true) : onClose());
  const editingItem = editing !== null ? ed.items[editing] : undefined;
  const surcharges = ed.items.filter((i) => i.kind === 'surcharge');
  const title = `${readOnly ? 'Xem' : 'Soạn'} bảng giá ${detail.code} v${detail.version}`;

  const add = (kind: 'base' | 'surcharge') => {
    if (ed.items.length >= MAX_ITEMS) return;
    setEditing(ed.addItem(kind));
  };

  return (
    <>
      <Drawer isOpen={isOpen} onClose={requestClose} label={title} width={920}>
        <DrawerHeader compact title={title} onClose={requestClose} />
        <DrawerBody>
          {ed.conflict && (
            <div role="alert" className="mt-3 flex flex-col gap-2 rounded-control border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
              {ed.conflict === 'revision' ? (
                <>
                  <span>Bảng giá vừa được người khác cập nhật nên không lưu được. Tải lại bản mới nhất sẽ bỏ các thay đổi đang soạn của bạn.</span>
                  <Button variant="outline" icon={<RefreshCw size={16} />} loading={ed.reload.isPending} onClick={() => ed.reload.mutate()}>
                    Tải lại bản mới nhất
                  </Button>
                </>
              ) : (
                <>
                  <span>Bảng giá dùng tính năng mà trang đang mở chưa hỗ trợ nên không lưu được. Tải lại trang để dùng phiên bản mới; các thay đổi đang soạn sẽ mất.</span>
                  <Button variant="outline" icon={<RefreshCw size={16} />} onClick={() => window.location.reload()}>
                    Tải lại trang
                  </Button>
                </>
              )}
            </div>
          )}
          {readOnly && <p className="mt-3 rounded-control border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">Chỉ xem: bảng giá đã kích hoạt hoặc lưu trữ không sửa được, hoặc bạn không có quyền sửa.</p>}

          {editingItem && editing !== null ? (
            <ItemForm
              key={`${editing}:${ed.loadCount}`}
              item={editingItem}
              surcharges={surcharges}
              supplierId={detail.supplierId}
              readOnly={readOnly}
              onChange={(patch) => ed.patchItem(editing, patch)}
              onBack={() => setEditing(null)}
              onDelete={() => {
                ed.removeItem(editing);
                setEditing(null);
              }}
            />
          ) : (
            <>
              <div className="pt-2">
                <Tabs tabs={EDITOR_TABS} value={tab} onChange={setTab} label="Nội dung bảng giá" />
              </div>
              {tab === 'calc' ? (
                <CalcTester priceListId={detail.id} supplierId={detail.supplierId} items={ed.items} dirty={ed.dirty} />
              ) : (
                <ItemsTable
                  items={ed.items}
                  kind={tab}
                  canAdd={!readOnly && ed.items.length < MAX_ITEMS}
                  onOpen={setEditing}
                  onAdd={() => add(tab)}
                />
              )}
            </>
          )}
        </DrawerBody>
        <DrawerFooter>
          <div className="flex items-center justify-end gap-2">
            {ed.dirty && <span className="mr-auto text-xs text-amber-700">Có thay đổi chưa lưu</span>}
            <Button variant="outline" className="flex-1 md:flex-none" onClick={requestClose}>
              Đóng
            </Button>
            {!readOnly && (
              <Button className="flex-1 md:flex-none" icon={<Save size={16} />} disabled={!ed.dirty} loading={ed.save.isPending} onClick={() => ed.save.mutate()}>
                Lưu nội dung
              </Button>
            )}
          </div>
        </DrawerFooter>
      </Drawer>
      <ConfirmDiscard
        isOpen={discarding}
        onKeep={() => setDiscarding(false)}
        onDiscard={() => {
          setDiscarding(false);
          onClose();
        }}
      />
    </>
  );
}
