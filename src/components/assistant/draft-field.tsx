import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { InfoRow } from '@/components-remake';
import { ASSISTANT_FIELD_LABEL, ASSISTANT_FIELD_LABEL_BY_REQUEST_TYPE } from '@/config/assistant';
import { formatDraftValue, safeAppPath } from '@/utils/assistant';
import type { AssistantDraftField } from '@/types';

interface Props {
  field: AssistantDraftField;
  requestType?: string | null;
  onNavigate?: () => void;
}

export function DraftFieldRow({ field, requestType, onNavigate }: Props) {
  const label = ASSISTANT_FIELD_LABEL_BY_REQUEST_TYPE[requestType ?? '']?.[field.key] ?? ASSISTANT_FIELD_LABEL[field.key] ?? field.key;
  const path = field.kind === 'link' ? safeAppPath(field.value ?? '') : '';
  return (
    <InfoRow label={label} className="tabular-nums">
      {path ? (
        <Link href={path} onClick={onNavigate} className="-my-3 inline-flex min-h-11 items-center gap-1 font-medium text-primary md:my-0 md:min-h-0 md:hover:underline">
          Mở để xem
          <ArrowRight size={14} aria-hidden />
        </Link>
      ) : (
        <span className="whitespace-pre-wrap">{formatDraftValue(field)}</span>
      )}
    </InfoRow>
  );
}
