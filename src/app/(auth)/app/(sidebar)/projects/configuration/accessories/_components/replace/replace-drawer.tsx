'use client';

import { useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import toast from 'react-hot-toast';
import { createAccessoryReplacement, previewAccessoryReplacement } from '@/actions';
import { Skeleton } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { REPLACEMENT_PRICING_NOTICE_CODES } from '@/config';
import type { Accessory, ReplacementDetail, ReplacementOnDuplicate, ReplacementPreview, ReplacementRequest } from '@/types';
import { getErrorCode } from '@/utils';
import queryClient from '@/utils/query';
import { ReplaceComboList } from './replace-combo-list';
import { ReplaceConfirms } from './replace-confirms';
import { replacementErrorMessage } from './format';
import { ReplacePicker } from './replace-picker';
import { ReplacePreview } from './replace-preview';
import { ReplaceResult } from './replace-result';

interface Props {
  /** Phụ kiện cũ; null = đóng */
  accessory: Accessory | null;
  onClose: () => void;
  /** Sau khi áp dụng xong: làm mới danh sách phụ kiện và combo */
  onChanged: () => void;
  onOpenHistory: () => void;
}

type Step = 'pick' | 'preview';
const NONE: ReadonlySet<number> = new Set();
const isActiveCombo = (status: string) => status === 'ready' || status === 'conflict';

function PreviewSkeleton() {
  return (
    <div className="flex flex-col gap-3 pt-4" aria-busy="true">
      <Skeleton className="h-24 w-full rounded-block" />
      <Skeleton className="h-16 w-full rounded-block" />
      <Skeleton className="h-40 w-full rounded-block" />
    </div>
  );
}

function ReplaceContent({ accessory, onClose, onChanged, onOpenHistory }: Props & { accessory: Accessory }) {
  const [step, setStep] = useState<Step>('pick');
  const [newId, setNewId] = useState('');
  const [onDuplicate, setOnDuplicate] = useState<ReplacementOnDuplicate>('merge');
  const [reason, setReason] = useState('');
  const [unitConfirmed, setUnitConfirmed] = useState(false);
  const [pricingConfirmed, setPricingConfirmed] = useState(false);
  const [excluded, setExcluded] = useState<ReadonlySet<number>>(NONE);
  const [result, setResult] = useState<ReplacementDetail | null>(null);

  const resetChoices = () => {
    setExcluded(NONE);
    setUnitConfirmed(false);
    setPricingConfirmed(false);
  };

  const base: ReplacementRequest = {
    oldAccessoryId: accessory.id,
    newAccessoryId: Number(newId) || 0,
    unitMismatchConfirmed: unitConfirmed,
    onDuplicate,
    comboIds: null,
    reason: reason.trim() || null,
  };
  const inPreview = step === 'preview' && !!newId && !result;
  const previewOptions = { staleTime: 0, gcTime: 0, retry: false, placeholderData: keepPreviousData } as const;

  // Xem trước đủ mọi combo: nguồn của danh sách combo (bỏ chọn một combo thì combo đó vẫn còn trên màn hình)
  const full = useQuery<ReplacementPreview>({
    queryKey: ['accessory-replacement-preview', 'full', accessory.id, newId, onDuplicate, unitConfirmed],
    queryFn: () => previewAccessoryReplacement(base),
    enabled: inPreview,
    ...previewOptions,
  });

  const activeIds = useMemo(() => (full.data?.combos ?? []).filter((c) => isActiveCombo(c.status)).map((c) => c.comboId), [full.data]);
  const keepIds = useMemo(() => activeIds.filter((id) => !excluded.has(id)), [activeIds, excluded]);
  const hasExcluded = keepIds.length < activeIds.length;

  // Chỉ chọn một phần combo: xem trước lại đúng tập đó để có previewToken và tóm tắt khớp với thứ sẽ áp dụng
  const subset = useQuery<ReplacementPreview>({
    queryKey: ['accessory-replacement-preview', 'subset', accessory.id, newId, onDuplicate, unitConfirmed, keepIds.join(',')],
    queryFn: () => previewAccessoryReplacement({ ...base, comboIds: keepIds }),
    enabled: inPreview && hasExcluded && keepIds.length > 0,
    ...previewOptions,
  });

  const effective = hasExcluded ? (keepIds.length > 0 ? subset.data : undefined) : full.data;
  const fetching = full.isFetching || (hasExcluded && subset.isFetching);
  const comboIds = hasExcluded ? keepIds : null;

  const needsPricing = !!effective?.warnings.some((w) => REPLACEMENT_PRICING_NOTICE_CODES.includes(w.code));
  const hasUnitWarning = !!effective?.warnings.some((w) => w.code === 'UNIT_MISMATCH') || !!full.data?.warnings.some((w) => w.code === 'UNIT_MISMATCH');

  const apply = useMutation({
    mutationFn: () => {
      if (!effective) throw new Error('Chưa có bản xem trước');
      return createAccessoryReplacement({
        ...base,
        comboIds,
        previewToken: effective.previewToken,
        pricingNoticeConfirmed: pricingConfirmed,
      });
    },
    onSuccess: (data) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ['accessory-replacements'] });
      onChanged();
    },
    onError: (e) => {
      toast.error(replacementErrorMessage(e, 'Không thể áp dụng thay thế'));
      if (getErrorCode(e) === 'PREVIEW_STALE') {
        full.refetch();
        if (hasExcluded) subset.refetch();
      }
    },
  });

  const canApply =
    !!effective &&
    !fetching &&
    effective.blockers.length === 0 &&
    effective.summary.comboCount > 0 &&
    (!hasUnitWarning || unitConfirmed) &&
    (!needsPricing || pricingConfirmed);

  const toggle = (id: number) =>
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = (selectAll: boolean) => setExcluded(selectAll ? NONE : new Set(activeIds));

  const title = result ? 'Đã thay thế phụ kiện' : 'Thay thế phụ kiện';

  const renderPreview = () => {
    if (full.isError && !full.data) {
      return (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-block border border-red-200 bg-red-50 px-4 py-8 text-center" role="alert">
          <p className="text-sm text-red-800 [overflow-wrap:anywhere]">{replacementErrorMessage(full.error, 'Không xem trước được')}</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep('pick')}>
              Đổi lựa chọn
            </Button>
            <Button variant="outline" onClick={() => full.refetch()}>
              Thử lại
            </Button>
          </div>
        </div>
      );
    }
    if (!full.data) return <PreviewSkeleton />;
    return (
      <div className={`flex flex-col gap-4 pt-4 ${fetching ? 'opacity-60 transition-opacity' : ''}`} aria-busy={fetching}>
        {effective ? (
          <ReplacePreview preview={effective} />
        ) : (
          <p className="rounded-block border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {hasExcluded && keepIds.length === 0
              ? 'Chưa chọn combo nào để thay thế.'
              : subset.isError
                ? replacementErrorMessage(subset.error, 'Không xem trước được các combo đã chọn')
                : 'Đang tính lại bản xem trước...'}
          </p>
        )}
        {full.data.combos.length > 0 && (
          <ReplaceComboList combos={full.data.combos} excluded={excluded} onToggle={toggle} onToggleAll={toggleAll} />
        )}
        <ReplaceConfirms
          showUnit={hasUnitWarning}
          unitConfirmed={unitConfirmed}
          onUnitChange={setUnitConfirmed}
          showPricing={needsPricing}
          pricingConfirmed={pricingConfirmed}
          onPricingChange={setPricingConfirmed}
          disabled={apply.isPending}
        />
      </div>
    );
  };

  return (
    <>
      <DrawerHeader compact title={title} onClose={onClose} />
      <DrawerBody>
        {result ? (
          <ReplaceResult result={result} />
        ) : step === 'pick' ? (
          <div className="pt-4">
            <ReplacePicker
              oldAccessory={accessory}
              newId={newId}
              onNewChange={(id) => {
                setNewId(id);
                resetChoices();
              }}
              onDuplicate={onDuplicate}
              onDuplicateChange={(v) => {
                setOnDuplicate(v);
                resetChoices();
              }}
              reason={reason}
              onReasonChange={setReason}
            />
          </div>
        ) : (
          renderPreview()
        )}
      </DrawerBody>
      <DrawerFooter>
        <div className="flex flex-wrap justify-end gap-2">
          {result ? (
            <>
              <Button variant="outline" icon={<History size={16} />} onClick={onOpenHistory}>
                Xem lịch sử
              </Button>
              <Button onClick={onClose}>Đóng</Button>
            </>
          ) : step === 'pick' ? (
            <>
              <Button variant="outline" onClick={onClose}>
                Hủy
              </Button>
              <Button disabled={!newId} onClick={() => setStep('preview')}>
                Xem trước
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" disabled={apply.isPending} onClick={() => setStep('pick')}>
                Quay lại
              </Button>
              <Button disabled={!canApply} loading={apply.isPending} onClick={() => apply.mutate()}>
                Áp dụng thay thế
              </Button>
            </>
          )}
        </div>
      </DrawerFooter>
    </>
  );
}

// Thay thế một phụ kiện bằng phụ kiện khác trong mọi combo chứa nó: chọn, xem trước, áp dụng
export function ReplaceDrawer({ accessory, onClose, onChanged, onOpenHistory }: Props) {
  return (
    <Drawer isOpen={!!accessory} onClose={onClose} label="Thay thế phụ kiện" width={720}>
      {accessory && <ReplaceContent accessory={accessory} onClose={onClose} onChanged={onChanged} onOpenHistory={onOpenHistory} />}
    </Drawer>
  );
}
