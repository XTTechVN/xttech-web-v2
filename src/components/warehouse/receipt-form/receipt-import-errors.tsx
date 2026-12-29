import { Alert } from '@/components';
import type { InvalidReceiptRow } from '../utils/excel-template';

/** File nhập bị từ chối: nêu từng dòng sai số lượng để người dùng sửa trong file */
export function ReceiptImportErrors({ rows, onClose }: { rows: InvalidReceiptRow[]; onClose: () => void }) {
  return (
    <Alert variant="danger" title={`Chưa nạp file: ${rows.length} dòng có số lượng không hợp lệ`} onClose={onClose}>
      <p>Phiếu được giữ nguyên. Hãy sửa các dòng sau trong file rồi nhập lại:</p>
      <ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-4">
        {rows.map((r) => (
          <li key={r.row}>
            Dòng {r.row}, {r.itemCode ? `mã ${r.itemCode}` : `"${r.itemName}" (chưa có mã)`}: {r.reason}
          </li>
        ))}
      </ul>
    </Alert>
  );
}
