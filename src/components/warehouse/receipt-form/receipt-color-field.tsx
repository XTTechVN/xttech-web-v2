'use client';

import { Input } from '@/components';
import { Select } from '@/components-remake';
import type { ReceiptLibrary } from './library-rows';
import type { FormRow } from './receipt-rows';

interface Props {
  row: FormRow;
  /** Số thứ tự dòng, bắt đầu từ 1 */
  index: number;
  library?: ReceiptLibrary;
  colorListId: string;
  onPatch: (patch: Partial<FormRow>) => void;
}

// Ô màu của một dòng: nhôm lấy từ thư viện chọn theo màu của hãng, dòng khác gõ tự do
export function ReceiptColorField({ row, index, library, colorListId, onPatch }: Props) {
  const link = row.library?.kind === 'profile' ? row.library : undefined;

  if (link?.colorRequired && library) {
    return (
      <Select
        label={`Màu sắc dòng ${index} *`}
        labelClassName="lg:sr-only"
        menuMinWidth={240}
        placeholder="Chọn màu *"
        value={link.colorId ? String(link.colorId) : ''}
        options={library.colorOptions(link.profileBarId)}
        onChange={(v) => {
          const patch = library.pickColor(link.profileBarId, Number(v));
          if (patch) onPatch(patch);
        }}
      />
    );
  }

  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-500 lg:sr-only">
        Màu sắc<span className="sr-only"> dòng {index}</span>
      </span>
      <Input
        fullWidth
        className="px-2"
        list={colorListId}
        readOnly={!!link}
        title={row.colorName ?? undefined}
        value={row.colorName ?? ''}
        placeholder={link ? 'Hãng chưa khai màu' : 'Màu nhôm'}
        // Gõ màu khác thì bỏ màu của mặt hàng trong kho, tránh lệch tên và mã màu
        onChange={(e) => onPatch({ colorName: e.target.value, colorId: undefined })}
      />
    </label>
  );
}
