'use client';

import { ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@/components';
import { Button } from '@/components-remake';
import { closeLayerThenGo } from '@/components-remake/layers';
import { reconciliationHref } from '@/config/finance-reconciliation';
import { useCan } from '@/hooks';
import { formatCurrency } from '@/utils';
import type { useUnmatchedConfirm } from './unmatched-purchases';

interface Props {
  check: ReturnType<typeof useUnmatchedConfirm>;
  onClose: () => void;
}

/** Tình hình đối soát kho ở các màn khóa kỳ, nộp tờ khai */
export function InventoryCheckBlock({ check, onClose }: Props) {
  const router = useRouter();
  const { can } = useCan();
  const data = check.inventoryCheck;
  const inventory = data?.inventory;
  if (!data || !inventory) return null;
  const { differenceCount, absoluteDifference, actionRequiredCount, unpricedOpeningCount, lateReceiptCount } = inventory;
  if (!check.inventoryRequired && differenceCount + unpricedOpeningCount + lateReceiptCount === 0) return null;
  const period = `${data.month}/${data.year}`;

  return (
    <section className="rounded-block border border-amber-200 bg-amber-50/50 p-3">
      <h3 className="text-sm font-semibold text-slate-900">{`Đối soát kho tính đến hết tháng ${period}`}</h3>
      <ul className="mt-1 space-y-1 text-sm text-slate-700">
        <li>
          {differenceCount > 0 ? (
            <>
              <span className="tabular-nums">{differenceCount}</span> dòng lệch, cộng dồn{' '}
              <span className="tabular-nums">{formatCurrency(absoluteDifference)}</span>
              {actionRequiredCount > 0 && `, trong đó ${actionRequiredCount} dòng cần xử lý`}
            </>
          ) : (
            'Kho và sổ cái khớp nhau'
          )}
        </li>
        {unpricedOpeningCount > 0 && <li>{`${unpricedOpeningCount} vật tư chưa có giá tồn đầu, nên khai giá ở Kho trước khi khóa`}</li>}
        {lateReceiptCount > 0 && <li>{`${lateReceiptCount} phiếu nhận hoặc giao trong kỳ nhưng duyệt sau kỳ`}</li>}
      </ul>
      {can('finance:read') && (
        <Button
          variant="outline"
          className="mt-2"
          icon={<ArrowRight size={16} />}
          onClick={() => closeLayerThenGo(onClose, () => router.push(reconciliationHref(data.year, data.month)))}
        >
          Xem Đối soát kho
        </Button>
      )}
      {check.inventoryRequired && (
        <div className="mt-2 border-t border-amber-200 pt-2">
          <Checkbox
            label="Tôi đã xem chênh lệch kho và vẫn khóa"
            checked={check.inventoryConfirmed}
            onChange={(e) => check.setInventoryConfirmed(e.target.checked)}
          />
          <p className="mt-1 text-xs text-slate-600">Đây là tháng cuối năm tài chính: cần đánh dấu và nhập ghi chú thì mới khóa được.</p>
        </div>
      )}
    </section>
  );
}
