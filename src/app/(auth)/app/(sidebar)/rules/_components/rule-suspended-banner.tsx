'use client';

import { useQuery } from '@tanstack/react-query';
import { getDocumentTimeline } from '@/actions/document';
import { DocumentSuspendedNotice } from '@/components/documents';
import { RULES_QUERY_KEYS } from '@/utils';

// Dải lý do tạm ngừng: lấy từ lần "suspended" gần nhất trong lịch sử xử lý (timeline sắp theo cũ -> mới)
export function RuleSuspendedBanner({ documentId }: { documentId: number }) {
  const { data: logs = [] } = useQuery({
    queryKey: RULES_QUERY_KEYS.timeline(documentId),
    queryFn: () => getDocumentTimeline(documentId),
  });
  const reason = logs.findLast((log) => log.action === 'suspended')?.note;

  return (
    <DocumentSuspendedNotice message={reason ? `Lý do: ${reason}` : undefined}>
      <p className="mt-0.5 text-sm">Người nhận không xem được văn bản cho đến khi ban hành lại.</p>
    </DocumentSuspendedNotice>
  );
}
