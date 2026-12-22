'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Undo2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getAccessoryReplacement, revertAccessoryReplacement } from '@/actions';
import { Button, ConfirmDelete, DrawerBody, DrawerFooter, DrawerSection, InfoRow, TabState, Tag } from '@/components-remake';
import { REPLACEMENT_ON_DUPLICATE_MAP, REPLACEMENT_RESULT_NOTICE, REPLACEMENT_STATUS_MAP, REPLACEMENT_STATUS_TONE } from '@/config';
import type { ReplacementDetail } from '@/types';
import queryClient from '@/utils/query';
import { formatDateTime, replacementErrorMessage } from './format';
import { ReplaceDetailCombo } from './replace-detail-combo';

interface Props {
  id: number;
  canRevert: boolean;
  onChanged: () => void;
}

function RevertSummary({ result }: { result: ReplacementDetail }) {
  const reverted = result.combos.filter((c) => c.status === 'reverted').length;
  const skipped = result.combos.filter((c) => c.status === 'skipped_conflict');
  return (
    <div className="mb-4 rounded-block border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800" role="status">
      <p>
        Đã hoàn tác <strong>{reverted}</strong> combo{skipped.length > 0 && <>, bỏ qua <strong>{skipped.length}</strong> combo do đã bị sửa tiếp</>}.
      </p>
      {skipped.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {skipped.map((c) => (
            <li key={c.comboId} className="text-xs text-amber-800 [overflow-wrap:anywhere]">
              <strong>{c.code}</strong>: {c.message || 'Combo đã bị sửa sau khi thay thế'}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Chi tiết một lần thay thế (từng combo trước → sau) và nút Hoàn tác
export function ReplaceDetail({ id, canRevert, onChanged }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [revertResult, setRevertResult] = useState<ReplacementDetail | null>(null);
  const q = useQuery({
    queryKey: ['accessory-replacements', 'detail', id],
    queryFn: () => getAccessoryReplacement(id),
  });
  const d = q.data;

  const revert = useMutation({
    mutationFn: () => revertAccessoryReplacement(id),
    onSuccess: (data) => {
      setConfirming(false);
      setRevertResult(data);
      queryClient.invalidateQueries({ queryKey: ['accessory-replacements'] });
      onChanged();
      toast.success('Đã hoàn tác thay thế');
    },
    onError: (e) => {
      setConfirming(false);
      toast.error(replacementErrorMessage(e, 'Không thể hoàn tác'));
      queryClient.invalidateQueries({ queryKey: ['accessory-replacements'] });
    },
  });

  const revertible = canRevert && !!d && d.status !== 'reverted';

  return (
    <>
      <DrawerBody>
        <div className="pt-4">
          <TabState loading={q.isLoading} error={q.isError} onRetry={() => q.refetch()} empty={!d} emptyText="Không tìm thấy lần thay thế này.">
            {d && (
              <>
                {revertResult && <RevertSummary result={revertResult} />}
                <DrawerSection title="Thông tin">
                  <InfoRow label="Trạng thái">
                    <Tag tone={REPLACEMENT_STATUS_TONE[d.status]}>{REPLACEMENT_STATUS_MAP[d.status]}</Tag>
                  </InfoRow>
                  <InfoRow label="Phụ kiện cũ">
                    {d.oldCode ? `${d.oldCode} · ` : ''}
                    {d.oldName}
                  </InfoRow>
                  <InfoRow label="Phụ kiện mới">
                    {d.newCode ? `${d.newCode} · ` : ''}
                    {d.newName}
                  </InfoRow>
                  <InfoRow label="Combo trùng">{REPLACEMENT_ON_DUPLICATE_MAP[d.onDuplicate]}</InfoRow>
                  <InfoRow label="Số combo">{d.comboCount}</InfoRow>
                  <InfoRow label="Lý do">{d.reason || '–'}</InfoRow>
                  <InfoRow label="Thực hiện">
                    {d.createdByName || '–'} · {formatDateTime(d.createdAt)}
                  </InfoRow>
                  {d.revertedAt && (
                    <InfoRow label="Hoàn tác">
                      {d.revertedByName || '–'} · {formatDateTime(d.revertedAt)}
                    </InfoRow>
                  )}
                </DrawerSection>
                <DrawerSection title="Từng combo" hint={`(${d.combos.length})`}>
                  <ul className="-mx-4 divide-y divide-slate-100">
                    {d.combos.map((c) => (
                      <ReplaceDetailCombo key={c.comboId} combo={c} oldCode={d.oldCode} newCode={d.newCode} />
                    ))}
                  </ul>
                </DrawerSection>
                <p className="mt-4 text-xs text-slate-500">{REPLACEMENT_RESULT_NOTICE}</p>
              </>
            )}
          </TabState>
        </div>
      </DrawerBody>
      {revertible && (
        <DrawerFooter>
          <div className="flex justify-end">
            <Button variant="danger" icon={<Undo2 size={16} />} onClick={() => setConfirming(true)}>
              Hoàn tác
            </Button>
          </div>
        </DrawerFooter>
      )}
      <ConfirmDelete
        isOpen={confirming}
        title="Hoàn tác thay thế"
        pending={revert.isPending}
        confirmLabel="Hoàn tác"
        warning=""
        onClose={() => setConfirming(false)}
        onConfirm={() => revert.mutate()}
      >
        Đưa các combo về như trước khi thay <strong className="font-semibold text-slate-900">{d?.oldName}</strong> bằng{' '}
        <strong className="font-semibold text-slate-900">{d?.newName}</strong>. Combo đã bị sửa tiếp sau đó sẽ được bỏ qua, không bị ghi đè.
      </ConfirmDelete>
    </>
  );
}
