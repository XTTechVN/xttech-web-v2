'use client';

import { useState } from 'react';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import type { SupplierType, WarehouseSupplier } from '@/types';
import { SUPPLIER_FORM_ID, SupplierForm } from './supplier-form';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  lockedType?: SupplierType;
  onCreated?: (supplier: WarehouseSupplier) => void;
}

// Drawer thêm nhà cung cấp, cũng mở đè trên modal phiếu kho (sửa nằm ngay trong drawer chi tiết)
export default function SupplierFormDrawer({ isOpen, onClose, lockedType, onCreated }: Props) {
  const [pending, setPending] = useState(false);

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Thêm nhà cung cấp" width={520}>
      <DrawerHeader compact title="Thêm nhà cung cấp" onClose={onClose} />
      <DrawerBody>
        <div className="pt-4">
          {isOpen && (
            <SupplierForm
              lockedType={lockedType}
              onPendingChange={setPending}
              onDone={(s) => {
                onCreated?.(s);
                onClose();
              }}
            />
          )}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={pending} onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form={SUPPLIER_FORM_ID} className="flex-1 md:flex-none" loading={pending}>
            Thêm nhà cung cấp
          </Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
