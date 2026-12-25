'use client';

import { Alert } from '@/components';
import { TabState } from '@/components-remake';
import { getSettlementIssueText } from '@/config/finance-settlement';
import { useFreightWorkspace } from '@/hooks/finance';
import type { FreightWorkspace } from '@/types';
import { FreightEditor } from './freight-editor';
import { FreightFooter } from './freight-footer';
import { initialForm, toInput } from './freight-form';
import { FreightHistory } from './freight-history';

function Body({ workspace, dirtyRef }: { workspace: FreightWorkspace; dirtyRef: React.RefObject<boolean> }) {
  const { draft, invoice, history } = workspace;
  if (history.some((r) => r.status === 'posted')) {
    return <Alert variant="success">Đã ghi sổ xong. Muốn sửa thì bấm &quot;Hủy ghi&quot; ở phần lịch sử rồi ghi lại.</Alert>;
  }
  if (!workspace.blockedCode) {
    const saved = draft ? JSON.stringify(toInput(invoice.id, initialForm(draft))) : '';
    return (
      <>
        <p className="text-sm text-slate-700">
          Dùng khi bên vận chuyển xuất hóa đơn riêng cho chuyến chở hàng về kho. Chọn các phiếu nhập được chở, tiền cước sẽ cộng vào giá hàng.
          Phần cước của hàng đã xuất được tính vào chi phí công trình; không gắn công trình thì vào giá vốn. Cước nhỏ không muốn chia thì quay lại
          và ghi vào chi phí như hóa đơn dịch vụ.
        </p>
        <FreightEditor
          // Dựng lại khi nháp hoặc lịch sử đổi (đã lưu, ghi sổ, hủy)
          key={`${draft?.id ?? 'new'}-${saved}-${history[0]?.id ?? ''}-${history[0]?.status ?? ''}`}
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
      {draft && (
        <FreightFooter
          // Chỉ còn được xóa nháp
          draft={{ ...draft, _can: { delete: draft._can?.delete } }}
          input={toInput(invoice.id, initialForm(draft))}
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

export function FreightView({ invoiceId, dirtyRef }: { invoiceId: number; dirtyRef: React.RefObject<boolean> }) {
  const query = useFreightWorkspace(invoiceId);
  const workspace = query.data;
  return (
    <TabState loading={query.isLoading} error={query.isError && !workspace} onRetry={() => query.refetch()} empty={false} emptyText="">
      {workspace && (
        <>
          <Body workspace={workspace} dirtyRef={dirtyRef} />
          <FreightHistory history={workspace.history} />
        </>
      )}
    </TabState>
  );
}
