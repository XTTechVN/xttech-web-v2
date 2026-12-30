import { Alert } from '@/components';
import { getAccountingNotice } from '@/components/warehouse/stock-count';
import { RECEIPT_TYPE_MAP } from '@/config';
import type { StockCountResponse } from '@/types';
import type { StockCountImportError } from '../_utils/stock-count-excel';

/** File nhập bị từ chối: nêu từng dòng sai để người dùng sửa trong file */
export function StockCountImportErrors({ errors, onClose }: { errors: StockCountImportError[]; onClose: () => void }) {
  return (
    <Alert variant="danger" title={`Chưa nạp file: ${errors.length} lỗi`} onClose={onClose}>
      <ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-4">
        {errors.map((e, i) => (
          <li key={`${e.row}-${i}`}>
            {e.row != null && `Dòng ${e.row}${e.itemCode ? `, mã ${e.itemCode}` : ''}: `}
            {e.reason}
          </li>
        ))}
      </ul>
    </Alert>
  );
}

/** Kết quả lần gửi vừa rồi: phiếu đã lập và toàn bộ cảnh báo */
export function StockCountResult({ result, onClose }: { result: StockCountResponse; onClose: () => void }) {
  const title = result.applied ? `Đã cân kho ${result.changedCount} mặt hàng` : `Đã gửi ${result.changedCount} mặt hàng, chờ duyệt`;
  const notice = getAccountingNotice(result);
  return (
    <Alert variant={result.applied ? 'success' : 'info'} title={title} onClose={onClose}>
      <p>{result.receipts.map((r) => `${r.code} (${RECEIPT_TYPE_MAP[r.receiptType] ?? r.receiptType})`).join(', ')}</p>
      {notice && <p>{notice}</p>}
      {result.warnings.length > 0 && (
        <ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-4">
          {result.warnings.map((w) => (
            <li key={`${w.itemId}-${w.code}`}>{w.message}</li>
          ))}
        </ul>
      )}
    </Alert>
  );
}
