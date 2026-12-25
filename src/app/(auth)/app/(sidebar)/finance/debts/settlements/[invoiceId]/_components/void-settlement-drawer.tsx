'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { previewVoidPurchaseSettlement, voidPurchaseSettlement } from '@/actions/finance';
import { Alert, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, TabState } from '@/components-remake';
import {
  getSettlementIssueText,
  SETTLEMENT_ISSUE_MAP,
  SETTLEMENT_NOTE_MIN_REASON,
  SETTLEMENT_RETURN_FIX_NOTE,
  SETTLEMENT_RETURN_FIX_STEPS,
} from '@/config/finance-settlement';
import type { PurchaseSettlement } from '@/types';
import { getErrorCode, showErrorToast, showSuccessToast } from '@/utils';
import { EntryList } from './settlement-entries';
import { settlementErrorText, useReloadSettlement } from './use-settlement-actions';

const TITLE = 'Hủy đối chiếu';
const VOUCHER_VOIDED = 'INVOICE_VOUCHER_VOIDED';
/** Cảnh báo này đã kèm lời khuyên hủy kết chuyển giá vốn trước */
const KEPT_BY_COGS = 'INVOICE_VOUCHER_KEPT_COGS';

function VoidForm({ round, onClose }: { round: PurchaseSettlement; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const reload = useReloadSettlement();
  const preview = useQuery({
    queryKey: ['purchase-settlement-void-preview', round.id],
    queryFn: () => previewVoidPurchaseSettlement(round.id),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const cancel = useMutation({
    mutationFn: (previewToken: string) => voidPurchaseSettlement(round.id, { reason: reason.trim(), previewToken }),
    onSuccess: async () => {
      showSuccessToast('Đã hủy đối chiếu');
      onClose();
      await reload();
    },
    onError: (e) => {
      if (getErrorCode(e) === 'SETTLEMENT_CHANGED') {
        showErrorToast(SETTLEMENT_ISSUE_MAP.SETTLEMENT_CHANGED);
        void preview.refetch();
      } else showErrorToast(settlementErrorText(e, 'Không thể hủy đối chiếu'));
    },
  });
  const data = preview.data;
  const blocked = !!data?.blockers.length;
  const ready = data && !preview.isFetching && !blocked && reason.trim().length >= SETTLEMENT_NOTE_MIN_REASON;

  return (
    <>
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <TabState loading={preview.isLoading} error={preview.isError} onRetry={() => preview.refetch()} empty={false} emptyText="">
            {data && (
              <div className="space-y-3">
                {blocked && (
                  <Alert variant="danger" title="Chưa hủy được">
                    {data.blockers.map((b, i) => (
                      <p key={i}>{getSettlementIssueText(b.code, b.message)}</p>
                    ))}
                    {data.blockers.some((b) => b.code === 'SETTLEMENT_HAS_RETURN') && (
                      <div className="mt-2">
                        <p className="font-semibold">Nếu phiếu trả lập nhầm (phiếu trả đã duyệt không hủy được):</p>
                        <ol className="list-decimal pl-5">
                          {SETTLEMENT_RETURN_FIX_STEPS.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                        <p className="mt-1">{SETTLEMENT_RETURN_FIX_NOTE}</p>
                      </div>
                    )}
                  </Alert>
                )}
                {data.warnings.some((w) => w.code !== VOUCHER_VOIDED) && (
                  <Alert variant="warning" title="Cần lưu ý">
                    {data.warnings.filter((w) => w.code !== VOUCHER_VOIDED).map((w, i) => (
                      <p key={i}>{getSettlementIssueText(w.code, w.message)}</p>
                    ))}
                  </Alert>
                )}
                {!blocked && (
                  <>
                    <h3 className="text-sm font-semibold text-slate-900">Bút toán đảo sẽ ghi</h3>
                    {data.warnings
                      .filter((w) => w.code === VOUCHER_VOIDED)
                      .map((w, i) => (
                        <Alert key={i} variant="danger" title={getSettlementIssueText(w.code, w.message)} />
                      ))}
                    <EntryList preview={data} />
                    {!data.warnings.some((w) => w.code === KEPT_BY_COGS) && data.entries.some((e) => e.creditAccountCode.startsWith('632')) && (
                      <Alert variant="info">
                        Nếu tháng đó chưa khóa, cách sạch hơn là hủy kết chuyển giá vốn, hủy đối chiếu, rồi kết chuyển lại.
                      </Alert>
                    )}
                  </>
                )}
              </div>
            )}
          </TabState>
          {!blocked && (
            <Textarea
              label={`Lý do hủy (tối thiểu ${SETTLEMENT_NOTE_MIN_REASON} ký tự) *`}
              rows={3}
              maxLength={1000}
              value={reason}
              disabled={cancel.isPending}
              onChange={(e) => setReason(e.target.value)}
              fullWidth
            />
          )}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={cancel.isPending}>
            Đóng
          </Button>
          <Button
            variant="danger"
            icon={<RotateCcw size={16} />}
            loading={cancel.isPending}
            disabled={!ready}
            onClick={() => data && cancel.mutate(data.previewToken)}
            className="flex-1 md:flex-none"
          >
            Xác nhận hủy
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

export function VoidSettlementDrawer({ round, onClose }: { round: PurchaseSettlement | null; onClose: () => void }) {
  return (
    <Drawer isOpen={round !== null} onClose={onClose} label={TITLE}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      {round && <VoidForm key={round.id} round={round} onClose={onClose} />}
    </Drawer>
  );
}
