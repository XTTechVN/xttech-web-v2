'use client';

import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Tag } from '@/components-remake';
import { FINANCE_IMPORT_OUTCOME_MAP, getFinanceCodeLabel } from '@/config/finance-excel-io';
import type { FinanceImportCommitResponse } from '@/types';
import { formatVoucherTypeCounts } from './voucher-type-counts';

interface Props {
  response: FinanceImportCommitResponse | null;
  /** "hóa đơn" hoặc "phiếu" */
  noun: string;
  onClose: () => void;
}

const TITLE = 'Kết quả nhập Excel';

/** Kết quả duyệt nhập từng hóa đơn / phiếu: đã tạo, ghi đè, thất bại kèm lý do */
export function ImportCommitResultDrawer({ response, noun, onClose }: Props) {
  const stats = response
    ? [
        { label: 'Tạo mới', value: response.createdCount },
        { label: 'Ghi đè', value: response.overwrittenCount },
        ...(response.statusUpdatedCount !== undefined ? [{ label: 'Đổi trạng thái', value: response.statusUpdatedCount }] : []),
        { label: 'Thất bại', value: response.failedCount },
      ]
    : [];
  return (
    <Drawer isOpen={response !== null} onClose={onClose} label={TITLE} width={720}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      <DrawerBody>
        <div className="space-y-3 pt-4">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-control border border-slate-200 bg-white p-2 text-center">
                <div className="font-mono text-lg font-semibold tabular-nums text-slate-900">{s.value}</div>
                <div className="text-xs text-slate-500">{s.label}</div>
              </div>
            ))}
          </div>
          {response?.typeCounts && response.typeCounts.length > 0 && (
            <p className="text-xs text-slate-600">{`Phân bổ theo loại: ${formatVoucherTypeCounts(response.typeCounts)}.`}</p>
          )}
          {response && response.failedCount > 0 && (
            <p className="text-xs text-red-700">{`Các ${noun} thất bại vẫn nằm trong bảng nhập, sửa rồi duyệt lại.`}</p>
          )}
          <div className="overflow-x-auto rounded-block border border-slate-200/80 bg-white">
            <table className="w-full border-collapse text-xs">
              <caption className="sr-only">{`Kết quả từng ${noun}`}</caption>
              <thead className="bg-slate-50 text-left font-semibold text-slate-600">
                <tr>
                  <th scope="col" className="px-2 py-2">{noun === 'phiếu' ? 'Số phiếu' : 'Hóa đơn'}</th>
                  <th scope="col" className="px-2 py-2">Kết quả</th>
                  <th scope="col" className="px-2 py-2">Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {(response?.results ?? []).map((r, i) => {
                  const outcome = FINANCE_IMPORT_OUTCOME_MAP[r.outcome];
                  return (
                    <tr key={`${r.label}-${i}`} className="border-t border-slate-100 align-top">
                      <td className="px-2 py-1.5 font-mono">{r.voucherNo ?? r.label}</td>
                      <td className="px-2 py-1.5">
                        <Tag tone={outcome.tone}>{outcome.label}</Tag>
                      </td>
                      <td className="px-2 py-1.5 text-slate-600">
                        {r.message ?? ''}
                        {r.code && <span className="ml-1 text-slate-400">{`(${getFinanceCodeLabel(r.code)})`}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end">
          <Button onClick={onClose}>Đóng</Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
