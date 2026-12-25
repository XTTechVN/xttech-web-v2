'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { previewVoidPurchaseFreight, voidPurchaseFreight } from '@/actions/finance';
import { Alert, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, TabState } from '@/components-remake';
import { getSettlementIssueText, SETTLEMENT_NOTE_MIN_REASON } from '@/config/finance-settlement';
import type { PurchaseFreight } from '@/types';
import { getErrorCode, showErrorToast, showSuccessToast } from '@/utils';
import { EntryList } from '../settlement-entries';
import { settlementErrorText } from '../use-settlement-actions';
import { useReloadFreight } from './use-freight-actions';

const TITLE = 'Hủy ghi cước';

function VoidForm({ record, onClose }: { record: PurchaseFreight; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const reload = useReloadFreight();
  const preview = useQuery({
    queryKey: ['purchase-freight-void-preview', record.id],
    queryFn: () => previewVoidPurchaseFreight(record.id),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const cancel = useMutation({
    mutationFn: (previewToken: string) => voidPurchaseFreight(record.id, { reason: reason.trim(), previewToken }),
    onSuccess: async () => {
      showSuccessToast('Đã hủy ghi cước');
      onClose();
      await reload();
    },
    onError: (e) => {
      showErrorToast(settlementErrorText(e, 'Không thể hủy'));
      if (getErrorCode(e) === 'SETTLEMENT_CHANGED') void preview.refetch();
      // Người khác đã hủy: bản ghi trên màn đã cũ
      if (getErrorCode(e) === 'WRONG_STATE') {
        onClose();
        void reload();
      }
    },
  });
  const data = preview.data;
  const blocked = !!data?.blockers.length;
  const token = data?.previewToken ?? null;
  const ready = token && !preview.isFetching && !blocked && reason.trim().length >= SETTLEMENT_NOTE_MIN_REASON;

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
                  </Alert>
                )}
                {data.warnings.length > 0 && (
                  <Alert variant="warning" title="Cần lưu ý">
                    {data.warnings.map((w, i) => (
                      <p key={i}>{getSettlementIssueText(w.code, w.message)}</p>
                    ))}
                  </Alert>
                )}
                {!blocked && (
                  <>
                    <h3 className="text-sm font-semibold text-slate-900">Bút toán đảo sẽ ghi</h3>
                    <EntryList
                      preview={{ entries: data.entries, invoicePostingDate: data.vatPostingDate, goodsPostingDate: data.postingDate }}
                    />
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
            onClick={() => token && cancel.mutate(token)}
            className="flex-1 md:flex-none"
          >
            Xác nhận hủy
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

export function FreightVoidDrawer({ record, onClose }: { record: PurchaseFreight | null; onClose: () => void }) {
  return (
    <Drawer isOpen={record !== null} onClose={onClose} label={TITLE}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      {record && <VoidForm key={record.id} record={record} onClose={onClose} />}
    </Drawer>
  );
}
