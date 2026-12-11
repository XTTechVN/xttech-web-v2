import { ASSISTANT_FIELD_LABEL_BY_KIND, VOUCHER_REASON_KINDS } from '@/config/assistant';
import { groupDraftFields } from '@/utils/assistant';
import type { AssistantDraft } from '@/types';
import { DraftFieldRow } from '../draft-field';
import { VoucherChangeRow } from './voucher-change-row';
import { VoucherLineGroup } from './voucher-line-group';
import { VoucherReasonBlock } from './voucher-reason-block';

interface Props {
  draft: AssistantDraft;
  requestType?: string | null;
  onNavigate: () => void;
}

/** Thay dòng định khoản kéo theo số dòng và tổng tiền đổi: tô cả hai theo `changedFields.lines` */
const LINE_DERIVED_KEYS = new Set(['lineCount', 'totalAmount']);

/**
 * Các trường của thẻ. Thẻ phiếu tài chính gom `line{N}…` thành nhóm "Dòng định khoản N" và tô các trường cần kiểm;
 * thẻ sửa phiếu hiện trường đã đổi dạng "cũ → mới".
 */
export function DraftBody({ draft, requestType, onNavigate }: Props) {
  const { blocks, needsCheck, changed } = groupDraftFields(draft.kind, draft.fields);
  const kindLabels = ASSISTANT_FIELD_LABEL_BY_KIND[draft.kind];
  const reasonProminent = VOUCHER_REASON_KINDS.includes(draft.kind);
  return (
    <div className="flex flex-col gap-2">
      {blocks.map((block) => {
        if (block.type === 'line') return <VoucherLineGroup key={`line-${block.number}`} block={block} needsCheck={needsCheck} />;
        if (block.type === 'change') {
          const key = block.field.key;
          return (
            <dl key={key}>
              <VoucherChangeRow
                field={block.field}
                previous={block.previous}
                kindLabels={kindLabels}
                needsCheck={needsCheck.has(key)}
                highlight={changed.has(key) || (changed.has('lines') && LINE_DERIVED_KEYS.has(key))}
              />
            </dl>
          );
        }
        if (reasonProminent && block.field.key === 'reason') {
          return <VoucherReasonBlock key={block.field.key} field={block.field} label={kindLabels?.reason} />;
        }
        return (
          <dl key={block.field.key}>
            <DraftFieldRow
              field={block.field}
              requestType={requestType}
              kindLabels={kindLabels}
              needsCheck={needsCheck.has(block.field.key)}
              onNavigate={onNavigate}
            />
          </dl>
        );
      })}
    </div>
  );
}
