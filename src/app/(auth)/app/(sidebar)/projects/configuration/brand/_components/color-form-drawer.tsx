'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { RestoreToDefault, isItemCustomized } from '@/components/catalog';
import { Button, DrawerBody, DrawerFooter, DrawerHeader, IconAction, SideDrawer } from '@/components-remake';
import type { Brand, BrandColor } from '@/types';
import { COLOR_FORM_ID, ColorForm } from './color-form';

interface Props {
  brand: Brand;
  isOpen: boolean;
  /** Có = sửa; không có = thêm màu mới */
  color?: BrandColor | null;
  onClose: () => void;
  onBrandUpdated?: (brand: Brand) => void;
  /** Có = hiện nút xóa trên đầu drawer */
  onDelete?: (c: BrandColor) => void;
}

// Drawer con của drawer thương hiệu: thêm hoặc sửa một màu
export default function ColorFormDrawer({ brand, isOpen, color, onClose, onBrandUpdated, onDelete }: Props) {
  const [pending, setPending] = useState(false);
  const title = color ? 'Sửa màu' : 'Thêm màu';

  return (
    <SideDrawer isOpen={isOpen} onClose={onClose} label={title}>
      <DrawerHeader
        compact
        title={title}
        onClose={onClose}
        actions={
          color && (
            <>
              <RestoreToDefault
                kind="brand-color"
                id={color.id}
                name={color.name}
                isCustomized={isItemCustomized(color)}
                onRestored={onClose}
              />
              {onDelete && (
                <IconAction label="Xóa màu" danger onClick={() => onDelete(color)}>
                  <Trash2 size={16} />
                </IconAction>
              )}
            </>
          )
        }
      />
      <DrawerBody>
        <div className="pt-4">
          {isOpen && (
            <ColorForm
              key={color?.id ?? 'new'}
              brand={brand}
              initial={color ?? undefined}
              onDone={onClose}
              onBrandUpdated={onBrandUpdated}
              onPendingChange={setPending}
            />
          )}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={pending} onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form={COLOR_FORM_ID} className="flex-1 md:flex-none" loading={pending}>
            {color ? 'Lưu' : 'Thêm màu'}
          </Button>
        </div>
      </DrawerFooter>
    </SideDrawer>
  );
}
