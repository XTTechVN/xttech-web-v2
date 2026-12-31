'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getDocumentById } from '@/actions';
import { TabState } from '@/components-remake';
import { AccessDenied } from '@/components/access-denied';
import { useCan } from '@/hooks';
import { useAuthStore } from '@/stores';
import { RULES_QUERY_KEYS } from '@/utils';
import { RuleForm } from '../../_components/rule-form';
import { RulePageShell } from '../../_components/rule-page-shell';
import { getRuleActions } from '../../_utils/rule-permissions';

export default function EditRulePage() {
  const id = Number(useParams<{ id: string }>().id);
  const router = useRouter();
  const { can, isReady } = useCan();
  const user = useAuthStore((s) => s.user);
  const allowed = isReady && (can('document:create') || can('document:publish'));
  // Form chỉ nhận giá trị ban đầu một lần nên luôn chờ dữ liệu mới nhất
  const q = useQuery({ queryKey: RULES_QUERY_KEYS.detail(id), queryFn: () => getDocumentById(id), enabled: allowed, refetchOnMount: 'always' });

  if (!isReady) return null;
  if (!allowed) return <AccessDenied />;
  const d = q.data;
  const isSuspended = d?.status === 'suspended';
  const canEdit = d && getRuleActions(d, { currentUserId: user?.id ?? '', isManager: can('document:publish'), canApprove: can('document:approve') }).canEdit;
  // Sửa dự thảo cần document:create; sửa văn bản tạm ngừng chỉ cần document:publish (đã nằm trong canEdit)
  if (d && q.isFetchedAfterMount && (!canEdit || (!isSuspended && !can('document:create')))) return <AccessDenied />;
  const replaced = d?.supersedesDoc ? `Thay thế [${d.supersedesDoc.code}] ${d.supersedesDoc.title}` : undefined;
  return (
    <RulePageShell
      title={isSuspended ? 'Sửa văn bản tạm ngừng' : 'Sửa dự thảo'}
      subtitle={isSuspended ? 'Lưu xong, ban hành lại ở trang chi tiết để người nhận xem được.' : replaced}
    >
      <TabState loading={q.isLoading || !q.isFetchedAfterMount} error={q.isError} onRetry={() => q.refetch()} empty={false} emptyText="">
        {d && <RuleForm key={d.id} document={d} onSaved={() => router.push(isSuspended ? `/app/rules/${d.id}` : '/app/rules')} />}
      </TabState>
    </RulePageShell>
  );
}
