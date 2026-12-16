'use client';

import { ListChecks, Printer, X } from 'lucide-react';
import { Button, ConfirmDelete } from '@/components-remake';
import { useCan } from '@/hooks';
import type { VoucherBulkPrint } from '@/hooks/finance/use-voucher-bulk-print';

/** Nút "In chứng từ", thanh thao tác khi đang chọn phiếu để in và hộp báo phiếu lỗi */
export function VoucherBulkPrintControls({ print }: { print: VoucherBulkPrint }) {
  const { can } = useCan();
  const { isPrintMode, progress, failure, selectedCount, totalCount } = print;

  if (!can('finance:read')) return null;
  if (!isPrintMode) {
    return print.hasPrintable ? (
      <Button variant="outline" iconOnly="mobile" icon={<Printer size={16} />} onClick={print.enter}>
        In chứng từ
      </Button>
    ) : null;
  }

  return (
    <>
      {progress ? (
        <>
          <span role="status" className="text-sm tabular-nums text-slate-600">
            Đang tải {progress.done}/{progress.total} phiếu
          </span>
          <Button variant="outline" icon={<X size={16} />} onClick={print.cancel}>
            Hủy
          </Button>
        </>
      ) : (
        <>
          <span className="text-sm tabular-nums text-slate-600">
            Đã chọn {selectedCount}/{totalCount}
          </span>
          <Button
            variant="outline"
            icon={<ListChecks size={16} />}
            className="lg:hidden"
            disabled={totalCount === 0}
            onClick={print.toggleSelectAll}
          >
            {print.allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </Button>
          <Button variant="outline" iconOnly="mobile" icon={<X size={16} />} onClick={print.exit}>
            Hủy chọn
          </Button>
        </>
      )}
      <Button
        icon={<Printer size={16} />}
        disabled={selectedCount === 0 || Boolean(progress)}
        onClick={() => void print.print()}
      >
        {`In (${selectedCount}) phiếu`}
      </Button>

      <ConfirmDelete
        isOpen={Boolean(failure)}
        onClose={print.dismissFailure}
        title="Một số phiếu không in được"
        tone="primary"
        warning=""
        confirmLabel={`In ${failure?.ready.length ?? 0} phiếu còn lại`}
        pending={false}
        onConfirm={() => void print.printReady()}
      >
        {failure && (
          <>
            <p>{failure.items.length} phiếu không in được:</p>
            <ul className="mt-2 max-h-48 overflow-y-auto">
              {failure.items.map((item) => (
                <li key={item.voucherNo}>
                  <strong className="font-mono">{item.voucherNo}</strong>: {item.reason}
                </li>
              ))}
            </ul>
          </>
        )}
      </ConfirmDelete>
    </>
  );
}
