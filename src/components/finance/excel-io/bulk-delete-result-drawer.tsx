'use client';

import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { getFinanceCodeLabel } from '@/config/finance-excel-io';
import type { BulkDeleteFinanceResponse } from '@/types';

interface Props {
  result: BulkDeleteFinanceResponse | null;
  /** "phiếu" hoặc "hóa đơn" */
  noun: string;
  onClose: () => void;
}

const TITLE = 'Kết quả xóa hàng loạt';

/** Tóm tắt và bảng các dòng bị bỏ qua (kèm lý do do server trả về) */
export function BulkDeleteResultDrawer({ result, noun, onClose }: Props) {
  return (
    <Drawer isOpen={result !== null} onClose={onClose} label={TITLE} width={640}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      <DrawerBody>
        {result && (
          <div className="space-y-3 pt-4">
            <p className="text-sm text-slate-700">
              Đã xóa <strong className="text-emerald-700">{result.deletedCount}</strong> / {result.requestedCount} {noun}.{' '}
              {result.skippedCount > 0 && (
                <span>
                  <strong className="text-red-700">{result.skippedCount}</strong> {noun} bị bỏ qua, không bị thay đổi.
                </span>
              )}
            </p>
            {result.skipped.length > 0 && (
              <div className="overflow-x-auto rounded-block border border-slate-200/80 bg-white">
                <table className="w-full border-collapse text-xs">
                  <caption className="sr-only">{`Các ${noun} không xóa được`}</caption>
                  <thead className="bg-slate-50 text-left font-semibold text-slate-600">
                    <tr>
                      <th scope="col" className="px-2 py-2">{noun === 'phiếu' ? 'Số phiếu' : 'Hóa đơn'}</th>
                      <th scope="col" className="px-2 py-2">Lý do</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.skipped.map((s) => (
                      <tr key={s.id} className="border-t border-slate-100 align-top">
                        <td className="px-2 py-1.5 font-mono">{s.label ?? `#${s.id}`}</td>
                        <td className="px-2 py-1.5">
                          <div className="font-medium text-slate-800">{getFinanceCodeLabel(s.code)}</div>
                          <div className="text-slate-600">{s.message}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end">
          <Button onClick={onClose}>Đóng</Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
