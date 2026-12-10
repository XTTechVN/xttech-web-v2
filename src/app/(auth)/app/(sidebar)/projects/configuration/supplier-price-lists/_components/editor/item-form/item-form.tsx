'use client';

import { useState } from 'react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Button, ConfirmDelete } from '@/components-remake';
import type { SupplierPriceItem } from '@/types';
import { ItemFormApply } from './item-form-apply';
import { ItemFormBasic } from './item-form-basic';
import { ItemFormDoors } from './item-form-doors';
import { ItemFormMeasure } from './item-form-measure';
import { ItemFormPrices } from './item-form-prices';
import { withItemRules } from './item-rules';

interface Props {
  item: SupplierPriceItem;
  /** Mọi mục phát sinh của bảng giá (lựa chọn cho phí khổ lớn / mục bắt buộc đi kèm) */
  surcharges: SupplierPriceItem[];
  /** NCC của bảng giá: nguồn danh sách mẫu cửa ở khối "Áp cho cửa nào" */
  supplierId: number;
  readOnly: boolean;
  onChange: (patch: Partial<SupplierPriceItem>) => void;
  onBack: () => void;
  onDelete: () => void;
}

// Soạn một mục giá: thông tin chung rồi 4 khối (1) áp cho cửa nào, (2) tính theo gì, (3) bảng giá, (4) tự cộng hay tự chọn.
// Thay đổi ghi thẳng vào bản nháp đang soạn (chưa lưu lên server cho đến khi bấm Lưu ở chân drawer)
export function ItemForm({ item, surcharges, supplierId, readOnly, onChange, onBack, onDelete }: Props) {
  const [confirming, setConfirming] = useState(false);

  // Đổi lựa chọn (loại, đơn vị, trục, biến thể, cách áp dụng): dọn trường vô hướng không còn hợp lệ. Không chạy lúc nạp / lưu
  const onRuleChange = (patch: Partial<SupplierPriceItem>) => onChange(withItemRules(item, patch));
  const section = { item, onChange, onRuleChange };

  return (
    <div className="flex flex-col gap-1 pt-3">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={onBack}>
          Danh sách mục
        </Button>
        {!readOnly && (
          <Button variant="ghost" icon={<Trash2 size={16} />} iconOnly="mobile" className="text-red-600" onClick={() => setConfirming(true)}>
            Xóa mục
          </Button>
        )}
      </div>

      <fieldset disabled={readOnly} className="m-0 min-w-0 border-0 p-0">
        <ItemFormBasic {...section} />
        <ItemFormDoors {...section} supplierId={supplierId} />
        <ItemFormMeasure {...section} />
        <ItemFormPrices item={item} readOnly={readOnly} onChange={onChange} onRuleChange={onRuleChange} />
        <ItemFormApply {...section} surcharges={surcharges} />
      </fieldset>

      <ConfirmDelete isOpen={confirming} title="Xóa mục giá" pending={false} onClose={() => setConfirming(false)} onConfirm={onDelete}>
        Xóa mục <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{item.code || item.name || 'chưa đặt tên'}</strong> cùng toàn bộ ô giá? Thay đổi chỉ có hiệu lực sau khi bấm Lưu.
      </ConfirmDelete>
    </div>
  );
}
