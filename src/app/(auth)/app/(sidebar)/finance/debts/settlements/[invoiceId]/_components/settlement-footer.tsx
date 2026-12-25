'use client';

import { useState } from 'react';
import { BookCheck, Save, Trash2 } from 'lucide-react';
import { Button, ConfirmDelete } from '@/components-remake';
import { useCan } from '@/hooks';
import type { PurchaseSettlementDetail, SettlementInput, SettlementPreview } from '@/types';
import { useSettlementActions } from './use-settlement-actions';

interface Props {
  draft: PurchaseSettlementDetail | null;
  input: SettlementInput;
  preview: SettlementPreview | undefined;
  stale: boolean;
  dirty: boolean;
  editable: boolean;
  makerChecker: boolean;
  /** Lý do chưa bấm ghi sổ được; null khi đủ điều kiện */
  missing: string | null;
  /** Số đang nhập sai, chưa lưu nháp được */
  invalid?: boolean;
}

export function SettlementFooter({ draft, input, preview, stale, dirty, editable, makerChecker, missing, invalid = false }: Props) {
  const { can } = useCan();
  const { save, post, remove } = useSettlementActions();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const busy = save.isPending || post.isPending || remove.isPending;
  const needsSave = !draft || dirty;

  const canSave = editable && needsSave;
  const canPostRecord = draft && !dirty ? Boolean(draft._can?.post) : editable && can('finance_voucher:post');
  // Bật tách quyền: chỉ ghi sổ nháp đã lưu và không sửa gì thêm
  const showPost = can('finance_voucher:post') && canPostRecord && (!makerChecker || (draft !== null && !dirty));
  const canDelete = Boolean(draft?._can?.delete);

  let note: string | null = null;
  if (makerChecker) {
    if (!draft) note = 'Đang bật tách quyền: lưu nháp rồi nhờ người khác mở và ghi sổ.';
    else if (dirty) note = 'Bạn đã sửa nháp nên sẽ không tự ghi sổ được, cần người khác ghi.';
    else if (!draft._can?.post && can('finance_voucher:post')) note = 'Người lập hoặc sửa nháp không tự ghi sổ được, nhờ người khác mở và ghi sổ.';
  }

  if (!canSave && !showPost && !canDelete && !note) return null;
  const hint = (showPost || invalid) && missing ? missing : note;

  return (
    <div className="sticky bottom-0 z-10 -mx-4 border-t border-slate-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {hint && <p className="mb-2 text-xs text-slate-600">{hint}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {canDelete && (
          <Button variant="outline" icon={<Trash2 size={16} />} iconOnly="mobile" disabled={busy} onClick={() => setConfirmDelete(true)}>
            Xóa nháp
          </Button>
        )}
        {canSave && (
          <Button variant={showPost ? 'outline' : 'primary'} icon={<Save size={16} />} loading={save.isPending} disabled={busy || invalid} onClick={() => save.mutate({ draft, input })}>
            Lưu nháp
          </Button>
        )}
        {showPost && (
          <Button
            icon={<BookCheck size={16} />}
            loading={post.isPending}
            disabled={busy || stale || !preview || missing !== null}
            onClick={() => preview && post.mutate({ draft, input, needsSave, previewToken: preview.previewToken })}
          >
            Ghi sổ
          </Button>
        )}
      </div>
      <ConfirmDelete
        isOpen={confirmDelete}
        title="Xóa nháp đối chiếu"
        pending={remove.isPending}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => draft && remove.mutate(draft.id, { onSettled: () => setConfirmDelete(false) })}
      >
        Xóa nháp đối chiếu của hóa đơn này?
      </ConfirmDelete>
    </div>
  );
}
