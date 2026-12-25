'use client';

import dayjs from 'dayjs';
import { Alert } from '@/components';
import { Button, TabState, Tag } from '@/components-remake';
import { ADJUSTMENT_REASON_MAP, getSettlementIssueText } from '@/config/finance-settlement';
import { useCan } from '@/hooks';
import { useAdjustmentWorkspace } from '@/hooks/finance';
import type { AdjustmentReason, AdjustmentWorkspace } from '@/types';
import { formatCurrency } from '@/utils';
import { AdjustmentEditor } from './adjustment-editor';
import { AdjustmentFooter } from './adjustment-footer';
import { AdjustmentHistory } from './adjustment-history';
import { initialForm, toInput } from './adjustment-form';

interface Props {
  invoiceId: number;
  dirtyRef: React.RefObject<boolean>;
  /** Rời sang trang khác, có hỏi lại nếu đang nhập dở */
  onLeave: (href: string) => void;
}

const DEFAULT_GUIDE =
  'Ghi phần chênh cho từng mặt hàng, giảm thì ghi số âm. Ghi sổ xong, giá hàng và tiền nợ nhà cung cấp được sửa theo hóa đơn này.';

const REASON_GUIDE: Partial<Record<AdjustmentReason, string>> = {
  missing_goods:
    'Nhà cung cấp giảm tiền cho hàng không giao. Số đã điền sẵn đúng phần còn thiếu, kiểm lại với hóa đơn rồi Lưu và Ghi sổ. Kho không đổi.',
  returned_goods:
    'Phần mềm chỉ ghi giảm thuế. Tiền hàng đã trừ khi lập phiếu trả. Ghi số âm theo hóa đơn, kiểm lại rồi Lưu và Ghi sổ. Kho không đổi.',
};

function Header({ workspace, onLeave }: { workspace: AdjustmentWorkspace; onLeave: Props['onLeave'] }) {
  const { can } = useCan();
  const { invoice, original } = workspace;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="font-heading text-lg font-semibold text-slate-900 [overflow-wrap:anywhere]">
          {`Hóa đơn ${invoice.invoiceSeries}-${invoice.invoiceNumber} điều chỉnh`}
          {original && ` hóa đơn ${original.invoiceSeries}-${original.invoiceNumber}`}
        </h1>
        <Tag tone="violet">{ADJUSTMENT_REASON_MAP[invoice.adjustmentReason]}</Tag>
      </div>
      <p className="text-sm text-slate-600 [overflow-wrap:anywhere]">
        {[invoice.supplierName, dayjs(invoice.invoiceDate).format('DD/MM/YYYY'), formatCurrency(invoice.totalAmount)].filter(Boolean).join(' · ')}
      </p>
      <div className="flex flex-wrap gap-2">
        {original && (
          <Button variant="outline" onClick={() => onLeave(`/app/finance/debts/settlements/${original.id}`)}>
            Xem hóa đơn gốc
          </Button>
        )}
        {can('finance_voucher:update') && (
          <Button variant="outline" onClick={() => onLeave(`/app/finance/tax?search=${encodeURIComponent(invoice.invoiceNumber)}`)}>
            Sửa hóa đơn
          </Button>
        )}
      </div>
    </div>
  );
}

function Body({ workspace, dirtyRef }: { workspace: AdjustmentWorkspace; dirtyRef: Props['dirtyRef'] }) {
  if (workspace.history.some((r) => r.status === 'posted')) {
    return <Alert variant="success">Đã ghi sổ xong. Muốn sửa thì bấm &quot;Hủy ghi&quot; ở phần lịch sử rồi ghi lại.</Alert>;
  }
  if (!workspace.blockedCode) {
    return (
      <>
        <p className="text-sm text-slate-700">
          {REASON_GUIDE[workspace.invoice.adjustmentReason] ?? DEFAULT_GUIDE}
        </p>
        <AdjustmentEditor
          key={`${workspace.draft?.id ?? 'new'}-${workspace.draft?.updatedAt ?? ''}-${workspace.history[0]?.id ?? ''}-${workspace.history[0]?.status ?? ''}`}
          workspace={workspace}
          dirtyRef={dirtyRef}
        />
      </>
    );
  }
  const message = getSettlementIssueText(workspace.blockedCode, workspace.blockedMessage);
  return (
    <>
      <Alert variant="warning">{message}</Alert>
      {workspace.draft && (
        <AdjustmentFooter
          // Chỉ còn được xóa nháp
          draft={{ ...workspace.draft, _can: { delete: workspace.draft._can?.delete } }}
          input={toInput(workspace.invoice.id, initialForm(workspace))}
          preview={undefined}
          stale
          dirty={false}
          editable={false}
          makerChecker={false}
          missing={message}
        />
      )}
    </>
  );
}

export function AdjustmentView({ invoiceId, dirtyRef, onLeave }: Props) {
  const query = useAdjustmentWorkspace(invoiceId);
  const workspace = query.data;
  return (
    <TabState loading={query.isLoading} error={query.isError && !workspace} onRetry={() => query.refetch()} empty={false} emptyText="">
      {workspace && (
        <>
          <Header workspace={workspace} onLeave={onLeave} />
          {workspace.declarationNotice && <Alert variant="warning">{workspace.declarationNotice}</Alert>}
          <Body workspace={workspace} dirtyRef={dirtyRef} />
          <AdjustmentHistory history={workspace.history} />
        </>
      )}
    </TabState>
  );
}
