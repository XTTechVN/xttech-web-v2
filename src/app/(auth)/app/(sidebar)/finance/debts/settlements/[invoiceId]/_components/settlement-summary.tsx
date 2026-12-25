'use client';

import { Alert } from '@/components';
import { getSettlementIssueText } from '@/config/finance-settlement';
import type { SettlementPreview, SettlementWorkspace } from '@/types';
import { formatCurrency } from '@/utils';
import type { LineView } from './settlement-form';

function conclusion(views: LineView[], preview: SettlementPreview) {
  const source = views.some((v) => v.glassAmount !== null) ? 'hàng đã nhận' : 'phiếu kho';
  const matching = views.filter((v) => v.needsMatching);
  if (matching.length === 0) return 'Hóa đơn không có dòng hàng nhập kho nào cần khớp.';
  const matched = matching.filter((v) => v.matched).length;
  const diff = preview.varianceAmount;
  if (matched === matching.length && diff === 0 && preview.blockers.length === 0) return 'Khớp hoàn toàn, chỉ cần ghi sổ.';
  const partial = matching.filter((v) => v.progress);
  let partialText = '';
  if (partial.length === 1) partialText = ` ${partial[0].progress} (${partial[0].line.itemName}).`;
  else if (partial.length > 1) partialText = ` ${partial.length} dòng mới ghép một phần.`;
  const head = `Khớp ${matched}/${matching.length} dòng.${partialText}`;
  if (diff === 0) return head;
  return `${head} Hóa đơn ${diff > 0 ? 'cao' : 'thấp'} hơn ${source} ${formatCurrency(Math.abs(diff))}.`;
}

interface Props {
  workspace: SettlementWorkspace;
  views: LineView[];
  preview: SettlementPreview | undefined;
  stale: boolean;
  /** Có tiền đơn kính để trống hoặc vượt số còn lại */
  invalid: boolean;
}

export function SettlementSummary({ workspace, views, preview, stale, invalid }: Props) {
  return (
    <section className="space-y-3 rounded-block border border-slate-200/80 bg-white p-4" aria-busy={stale}>
      <p className="text-base font-semibold text-slate-900" role="status">
        {invalid ? 'Tiền đơn kính chưa hợp lệ, sửa rồi mới ghi sổ được.' : preview ? conclusion(views, preview) : 'Đang tính số liệu...'}
      </p>
      {stale && preview && <p className="text-xs text-slate-500">Đang tính lại...</p>}
      {workspace.pendingAmount > 0 && (
        <p className="text-sm text-slate-700">
          {workspace.pendingMode === 'claim'
            ? 'Đang tranh chấp với nhà cung cấp, chưa trả phần này: '
            : 'Phần hàng còn chờ từ lần đối chiếu trước: '}
          <strong className="tabular-nums">{formatCurrency(workspace.pendingAmount)}</strong>
          <span className="mt-1 block text-xs text-slate-600">
            Nhà cung cấp gửi hóa đơn giảm tiền cho phần này? Nhập ở Tài chính &gt; Thuế, chọn &quot;Điều chỉnh hóa đơn trước&quot;.
          </span>
        </p>
      )}
      {preview && preview.blockers.length > 0 && (
        <Alert variant="danger" title="Chưa ghi sổ được">
          <ul className="list-disc space-y-0.5 pl-4">
            {preview.blockers.map((b, i) => (
              <li key={`${b.code}-${i}`}>{getSettlementIssueText(b.code, b.message)}</li>
            ))}
          </ul>
        </Alert>
      )}
      {preview && preview.warnings.length > 0 && (
        <Alert variant="warning" title="Cần lưu ý">
          <ul className="list-disc space-y-0.5 pl-4">
            {preview.warnings.map((w, i) => (
              <li key={`${w.code}-${i}`}>{getSettlementIssueText(w.code, w.message)}</li>
            ))}
          </ul>
        </Alert>
      )}
      {preview && preview.missingVoucherReceiptCodes.length > 0 && (
        <p className="text-xs text-slate-600">
          Khi ghi sổ, hệ thống lập luôn chứng từ cho phiếu nhập:{' '}
          <span className="font-mono">{preview.missingVoucherReceiptCodes.join(', ')}</span>.
        </p>
      )}
    </section>
  );
}
