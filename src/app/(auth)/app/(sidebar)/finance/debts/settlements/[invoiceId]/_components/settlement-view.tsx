'use client';

import { useState } from 'react';
import dayjs from 'dayjs';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Truck } from 'lucide-react';
import { getTaxInvoice } from '@/actions/finance';
import { Alert } from '@/components';
import { Button, ConfirmDiscard, TabState, Tag } from '@/components-remake';
import { InvoiceLinesDrawer, InvoiceReceiptForm } from '@/components/finance/invoice-lines';
import type { ReceiptPrefill } from '@/components/warehouse/receipt-form/receipt-rows';
import { getSettlementIssueText, SETTLEMENT_STATUS_MAP } from '@/config/finance-settlement';
import { useCan } from '@/hooks';
import { useFinanceAccounts, useSettlementWorkspace } from '@/hooks/finance';
import type { SettlementWorkspace } from '@/types';
import { formatCurrency } from '@/utils';
import { AdjustmentView, PostedAdjustments } from './adjustment';
import { FreightView } from './freight';
import { SettlementEditor } from './settlement-editor';
import { SettlementFooter } from './settlement-footer';
import { initialForm, toInput } from './settlement-form';
import { SettlementHistory } from './settlement-history';
import { useLeaveConfirm } from './use-leave-confirm';
import { useReloadSettlement } from './use-settlement-actions';

function Header({ invoice }: { invoice: SettlementWorkspace['invoice'] }) {
  const meta = invoice.settlementStatus ? SETTLEMENT_STATUS_MAP[invoice.settlementStatus] : null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <h1 className="font-heading text-lg font-semibold text-slate-900 [overflow-wrap:anywhere]">
        {`Hóa đơn ${invoice.invoiceSeries}-${invoice.invoiceNumber}`}
      </h1>
      <p className="text-sm text-slate-600 [overflow-wrap:anywhere]">
        {[invoice.supplierName, dayjs(invoice.invoiceDate).format('DD/MM/YYYY'), formatCurrency(invoice.totalAmount)].filter(Boolean).join(' · ')}
      </p>
      {meta && <Tag tone={meta.tone}>{meta.label}</Tag>}
    </div>
  );
}

/** Hóa đơn không đối chiếu tiếp được: nêu lý do, còn nháp thì cho xóa */
interface BlockedProps {
  workspace: SettlementWorkspace;
  code: string;
  onOpenLines: () => void;
  onEditInvoice: () => void;
  dirtyRef: React.RefObject<boolean>;
}

/** Bảng kê chưa có dòng hoặc lệch tiền: chỉ đúng chỗ để nhập, sửa */
function LinesProblem({ workspace, onOpenLines, onEditInvoice }: Pick<BlockedProps, 'workspace' | 'onOpenLines' | 'onEditInvoice'>) {
  const empty = workspace.lines.length === 0;
  const total = workspace.lines.reduce((sum, l) => sum + l.amount, 0);
  return (
    <Alert variant="warning" title={empty ? 'Hóa đơn chưa có dòng hàng nào' : 'Tổng các dòng lệch với đầu hóa đơn'}>
      <p>
        {empty
          ? 'Cần có bảng kê dòng hàng mới đối chiếu được: đọc lại từ tệp XML, hoặc sửa hóa đơn để tải XML lên.'
          : `Tổng dòng ${formatCurrency(total)}, tiền chưa thuế trên đầu hóa đơn ${formatCurrency(workspace.invoice.taxableAmount)}. Kiểm tra dòng hàng hoặc sửa số tiền của hóa đơn.`}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="outline" onClick={onOpenLines}>
          Xem dòng hàng
        </Button>
        <Button variant="outline" onClick={onEditInvoice}>
          Sửa hóa đơn
        </Button>
      </div>
    </Alert>
  );
}

function Blocked({ workspace, code, onOpenLines, onEditInvoice }: BlockedProps) {
  const { can } = useCan();
  const settled = workspace.invoice.settlementStatus === 'settled';
  const canVoid = can('finance_voucher:unpost') && workspace.history.some((r) => r.status === 'posted' && r._can?.unpost);
  return (
    <>
      {code === 'INVOICE_LINES_MISMATCH' ? (
        <LinesProblem workspace={workspace} onOpenLines={onOpenLines} onEditInvoice={onEditInvoice} />
      ) : (
      <Alert variant={settled ? 'success' : 'warning'}>
        {settled
          ? `Hóa đơn đã đối chiếu xong.${canVoid ? ' Muốn sửa thì hủy lần đối chiếu mới nhất ở phần lịch sử.' : ''}`
          : getSettlementIssueText(code)}
        {code === 'ORIGINAL_INVOICE_REQUIRED' && (
          <div className="mt-2">
            <Button variant="outline" onClick={onEditInvoice}>
              Sửa hóa đơn
            </Button>
          </div>
        )}
      </Alert>
      )}
      {workspace.draft && (
        <SettlementFooter
          // Chỉ còn được xóa nháp
          draft={{ ...workspace.draft, _can: { delete: workspace.draft._can?.delete } }}
          input={toInput(workspace.invoice.id, initialForm(workspace))}
          preview={undefined}
          stale
          dirty={false}
          editable={false}
          makerChecker={false}
          missing={getSettlementIssueText(code)}
        />
      )}
    </>
  );
}

export function SettlementView({ invoiceId }: { invoiceId: number }) {
  const { dirtyRef, leave, switchView, confirmProps } = useLeaveConfirm();
  const { can } = useCan();
  const [freightMode, setFreightMode] = useState(false);
  const accounts = useFinanceAccounts();
  const reload = useReloadSettlement();
  const query = useSettlementWorkspace(invoiceId);
  const [mapping, setMapping] = useState(false);
  const [mappingChanged, setMappingChanged] = useState(false);
  const [receiptPrefill, setReceiptPrefill] = useState<ReceiptPrefill | null>(null);
  const invoice = useQuery({
    queryKey: ['purchase-settlement-invoice', invoiceId],
    queryFn: () => getTaxInvoice(invoiceId),
    enabled: mapping,
    gcTime: 0,
  });
  const workspace = query.data;
  const freightBlocked = workspace?.blockedCode === 'INVOICE_IS_FREIGHT';
  // Chỉ mời ghi cước khi hóa đơn chưa đi đường đối chiếu hàng
  const canStartFreight =
    can('finance_voucher:create') && workspace && !workspace.draft && workspace.history.length === 0 && workspace.adjustments.length === 0;

  const closeMapping = () => {
    setMapping(false);
    // Chỉ tải lại khi ghép mã đã đổi, để không mất phần đang sửa
    if (mappingChanged) void reload();
    setMappingChanged(false);
  };

  return (
    <div className="flex w-full flex-col gap-4 p-4 pb-0 text-slate-800">
      <div>
        <Button variant="outline" icon={<ArrowLeft size={16} />} onClick={() => leave('/app/finance/debts?view=settlement')}>
          Danh sách đối chiếu
        </Button>
      </div>
      <TabState loading={query.isLoading} error={query.isError && !workspace} onRetry={() => query.refetch()} empty={false} emptyText="">
          {workspace?.invoice.adjustmentReason ? (
            <AdjustmentView invoiceId={invoiceId} dirtyRef={dirtyRef} onLeave={leave} />
          ) : workspace && (
          <>
            <Header invoice={workspace.invoice} />
            {mapping && invoice.isError && (
              <Alert variant="danger" title="Không tải được hóa đơn để ghép mã">
                <Button variant="outline" onClick={() => invoice.refetch()}>
                  Thử lại
                </Button>
              </Alert>
            )}
            {freightMode || freightBlocked ? (
              <>
                {!freightBlocked && (
                  <div>
                    <Button variant="outline" onClick={() => switchView(() => setFreightMode(false))}>
                      Quay lại đối chiếu hàng
                    </Button>
                  </div>
                )}
                <FreightView invoiceId={invoiceId} dirtyRef={dirtyRef} />
              </>
            ) : (
              <>
              {(canStartFreight || workspace.hasFreightHistory) && (
                <div>
                  <Button variant="outline" icon={<Truck size={16} />} onClick={() => switchView(() => setFreightMode(true))}>
                    {canStartFreight ? 'Đây là hóa đơn cước chở hàng' : 'Xem các lần ghi cước'}
                  </Button>
                </div>
              )}
              {workspace.blockedCode ? (
                <Blocked
                  workspace={workspace}
                  code={workspace.blockedCode}
                  dirtyRef={dirtyRef}
                  onOpenLines={() => setMapping(true)}
                  onEditInvoice={() => leave(`/app/finance/tax?search=${encodeURIComponent(workspace.invoice.invoiceNumber)}`)}
                />
              ) : (
                <SettlementEditor
                  // Dựng lại khi nháp hoặc lịch sử đổi (đã lưu, ghi sổ, hủy); tải lại danh sách phiếu thì giữ phần đang nhập
                  key={`${workspace.draft?.id ?? 'new'}-${workspace.draft?.updatedAt ?? ''}-${workspace.history[0]?.id ?? ''}-${workspace.history[0]?.status ?? ''}`}
                  workspace={workspace}
                  onMap={() => setMapping(true)}
                  dirtyRef={dirtyRef}
                />
              )}
              <PostedAdjustments adjustments={workspace.adjustments} onOpen={(id) => leave(`/app/finance/debts/settlements/${id}`)} />
              </>
            )}
            <SettlementHistory history={workspace.history} />
          </>
        )}
      </TabState>
      <div className="h-4" />
      <InvoiceLinesDrawer
        invoice={mapping ? (invoice.data ?? null) : null}
        accounts={accounts}
        onClose={closeMapping}
        onChanged={() => setMappingChanged(true)}
        onCreateReceipt={(prefill) => {
          closeMapping();
          setReceiptPrefill(prefill);
        }}
      />
      {receiptPrefill && (
        <InvoiceReceiptForm prefill={receiptPrefill} onClose={() => setReceiptPrefill(null)} onSaved={() => void reload()} />
      )}
      <ConfirmDiscard {...confirmProps} />
    </div>
  );
}
