'use client';

import type { StudioDesignSnapshot, TemplateTransferMode } from '@/components/door-studio';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import type { Door } from '@/types';

interface SizeMm {
  width: number;
  height: number;
}

/** Mẫu vừa chọn đang chờ người dùng quyết định cách giữ kích thước (kết quả đã tính trước ở hook) */
export interface PendingTemplateChoice {
  door: Door;
  design: StudioDesignSnapshot;
  keepPartsSize: SizeMm;
  keepSizeSize: SizeMm;
}

interface TemplateSizeChoiceDialogProps {
  choice: PendingTemplateChoice | null;
  onChoose: (mode: TemplateTransferMode) => void;
  onCancel: () => void;
}

const formatSize = ({ width, height }: SizeMm) => `${width}×${height} mm`;

export function TemplateSizeChoiceDialog({ choice, onChoose, onCancel }: TemplateSizeChoiceDialogProps) {
  const options: { mode: TemplateTransferMode; title: string; hint: string; size: SizeMm }[] = choice
    ? [
        {
          mode: 'keepParts',
          title: 'Giữ kích thước từng cánh',
          hint: 'Cánh và ô fix đã vẽ giữ nguyên số đo, tổng kích thước cửa thay đổi theo mẫu mới.',
          size: choice.keepPartsSize,
        },
        {
          mode: 'keepSize',
          title: 'Giữ tổng W×H',
          hint: 'Tổng kích thước cửa giữ nguyên, các cánh và ô được chia lại theo tỉ lệ của mẫu mới.',
          size: choice.keepSizeSize,
        },
      ]
    : [];

  return (
    <Drawer isOpen={Boolean(choice)} onClose={onCancel} label="Áp dụng mẫu cửa mới" sheet width="content">
      <DrawerHeader title="Áp dụng mẫu cửa mới" onClose={onCancel} compact />
      <DrawerBody>
        <p className="pt-4 text-sm text-slate-600">
          Mẫu <strong className="font-semibold text-slate-900">{choice?.door.name}</strong> có bố cục khác bản vẽ hiện tại.
          Chọn cách giữ kích thước:
        </p>
        <div className="mt-4 space-y-3">
          {options.map((option) => (
            <button
              key={option.mode}
              type="button"
              onClick={() => onChoose(option.mode)}
              className="w-full rounded-lg border border-slate-200 p-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <div className="text-sm font-semibold text-slate-900">
                {option.title} <span className="font-mono tabular-nums text-primary">→ {formatSize(option.size)}</span>
              </div>
              <div className="mt-1 text-xs text-slate-500">{option.hint}</div>
            </button>
          ))}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end">
          <Button variant="outline" onClick={onCancel}>
            Hủy
          </Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
