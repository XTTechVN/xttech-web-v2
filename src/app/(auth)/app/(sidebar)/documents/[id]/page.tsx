'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, ExternalLink } from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
  acknowledgeDocument,
  deleteDocument,
  getDocumentById,
  markDocumentAsRead,
  publishDocument,
  reviewDocument,
  submitDocument,
} from '@/actions';
import { useCan } from '@/hooks';
import { APPROVAL_STATUS_MAP, DOCUMENT_STATUS_MAP, DOCUMENT_TYPE_MAP, isRuleDocumentType } from '@/types';
import { getErrorCode, getFileUrl } from '@/utils';
import { Button, ConfirmDelete, Select, TabState, Tag } from '@/components-remake';
import { Textarea } from '@/components';
import { AccessDenied } from '@/components/access-denied';
import { DocumentSuspendedNotice } from '@/components/documents';
import { showErrorToast } from '@/utils';
import { FileViewer } from '../_components/file-viewer';
import { useShareOptions } from '../_components/use-share-options';
import { DocInfo } from './_components/doc-info';
import { DocRecipients } from './_components/doc-recipients';
import { DocVersions } from './_components/doc-versions';

const size = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

// Xem trước và chi tiết tài liệu: nội dung tệp, thông tin, phiên bản, người nhận đã đọc, và các thao tác theo quyền.
export default function DocumentPage() {
  const id = Number(useParams<{ id: string }>().id);
  const router = useRouter();
  const qc = useQueryClient();
  const { can, isWide, me, isReady } = useCan();
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const q = useQuery({ queryKey: ['document', id], queryFn: () => getDocumentById(id), enabled: isReady && can('document:read') });
  const d = q.data;
  const isRule = isRuleDocumentType(d?.documentType);
  const isSuspended = d?.status === 'suspended';
  const canSubmit = !!d && !isSuspended && (d.approvalStatus === 'draft' || d.approvalStatus === 'rejected') && (d.createdById === me?.user.id || isWide('document:submit'));
  // Gửi duyệt bắt buộc có người duyệt (Backend trả 400 nếu thiếu); văn bản cơ chế chỉ chọn người có quyền duyệt.
  const approverOpts = useShareOptions(canSubmit, d?.createdById, { ruleApprovers: isRule, departments: false }).approvers;
  // Backend không nhận shareScope=private khi ban hành (400); giữ hành vi cũ: private -> toàn công ty.
  const publishScope = d?.shareScope === 'department' || d?.shareScope === 'user' ? d.shareScope : 'all';
  const [pickedApprover, setPickedApprover] = useState<string | null>(null);
  const approverId = pickedApprover ?? (d?.approverId ? String(d.approverId) : '');

  useEffect(() => {
    if (d?.isRead === false) markDocumentAsRead(d.id).then(() => qc.invalidateQueries({ queryKey: ['documents'] }));
  }, [d?.id, d?.isRead, qc]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['document', id] });
    qc.invalidateQueries({ queryKey: ['documents'] });
    qc.invalidateQueries({ queryKey: ['rules'] });
  };
  const fail = (e: unknown) => showErrorToast(e, 'Có lỗi xảy ra');
  const flow = useMutation({
    mutationFn: async (step: 'submit' | 'approve' | 'reject' | 'publish' | 'approvePublish') => {
      if (step === 'submit') return submitDocument(id, { approverId });
      if (step === 'publish') return publishDocument(id, { shareScope: publishScope });
      if (step === 'approvePublish') {
        await reviewDocument(id, { approvalStatus: 'approved' });
        return publishDocument(id, { shareScope: publishScope });
      }
      return reviewDocument(id, {
        approvalStatus: step === 'approve' ? 'approved' : 'rejected',
        approvalNote: step === 'reject' ? rejecting?.trim() : undefined,
      });
    },
    onSuccess: (_, s) => {
      toast.success({ submit: 'Đã trình duyệt', approve: 'Đã duyệt', reject: 'Đã từ chối', publish: 'Đã ban hành', approvePublish: 'Đã duyệt và ban hành' }[s]);
      setRejecting(null);
      refresh();
    },
    onError: fail,
  });
  const ack = useMutation({
    mutationFn: () => acknowledgeDocument(id),
    onSuccess: () => {
      toast.success('Đã xác nhận đã đọc và hiểu');
      refresh();
    },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => deleteDocument(id),
    onSuccess: () => {
      toast.success('Đã chuyển vào thùng rác');
      refresh();
      router.push('/app/documents');
    },
    onError: fail,
  });

  if (!isReady) return null;
  if (!can('document:read')) return <AccessDenied />;

  const v = d?.currentVersion ?? d?.versions?.find((x) => x.isCurrent);
  const url = getFileUrl(v?.downloadUrl ?? v?.fileUrl ?? v?.filePath);
  const isCreator = !!d && d.createdById === me?.user.id;
  // Ban hành: người tạo hoặc người duyệt; văn bản cơ chế phạm vi toàn công ty cần quản trị (Backend kiểm lại).
  const canPublish =
    can('document:publish') || ((isCreator || d?.approverId === me?.user.id) && !(isRule && d?.shareScope === 'all'));
  const busy = flow.isPending || ack.isPending || remove.isPending;
  return (
    <div className="mx-auto max-w-4xl p-4 font-body md:p-6 [&_h1]:font-heading [&_h2]:font-heading">
      <Link href="/app/documents" className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm text-slate-500 md:hover:text-slate-900">
        <ArrowLeft size={16} aria-hidden="true" /> Tài liệu
      </Link>
      {getErrorCode(q.error) === 'DOCUMENT_SUSPENDED' ? (
        <DocumentSuspendedNotice message="Bạn sẽ xem lại được khi văn bản được ban hành lại." />
      ) : (
        <TabState loading={q.isLoading} error={q.isError} onRetry={() => q.refetch()} empty={!d} emptyText="Không tìm thấy tài liệu.">
        {d && (
          <div className="flex flex-col gap-5">
            <header>
              <h1 className="font-heading text-lg font-semibold [overflow-wrap:anywhere] md:text-xl">{d.title}</h1>
              <div className="mt-2 flex flex-wrap gap-2">
                <Tag tone="violet">{DOCUMENT_TYPE_MAP[d.documentType]?.label ?? d.documentType}</Tag>
                <Tag>{DOCUMENT_STATUS_MAP[d.status]?.label ?? d.status}</Tag>
                {d.approvalStatus !== d.status && <Tag tone="amber">{APPROVAL_STATUS_MAP[d.approvalStatus]?.label ?? d.approvalStatus}</Tag>}
              </div>
              {d.summary && <p className="mt-3 text-sm text-slate-500 [overflow-wrap:anywhere]">{d.summary}</p>}
            </header>

            {isSuspended && (
              <DocumentSuspendedNotice message="Người nhận chưa xem được văn bản này.">
                {can('rule:read') && (
                  <Link href={`/app/rules/${d.id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
                    Mở trang văn bản ban hành
                  </Link>
                )}
              </DocumentSuspendedNotice>
            )}

            {v && url ? (
              <section aria-label="Nội dung tệp" className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
                <div className="flex items-center gap-1 border-b border-slate-200 pl-3">
                  <p className="min-w-0 flex-1 truncate text-sm">
                    {v.fileName} · {size(v.fileSize)}
                  </p>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Mở trong tab mới"
                    className="flex size-11 items-center justify-center text-slate-500 active:bg-slate-50"
                  >
                    <ExternalLink size={18} />
                  </a>
                  <a href={url} download aria-label="Tải xuống" className="flex size-11 items-center justify-center text-primary active:bg-slate-50">
                    <Download size={18} />
                  </a>
                </div>
                <FileViewer key={v.id} url={url} fileName={v.fileName} mimeType={v.mimeType} />
              </section>
            ) : (
              <p className="rounded-block border border-slate-200/80 bg-white p-4 text-sm text-slate-500">Tài liệu chưa có tệp đính kèm.</p>
            )}

            <DocInfo d={d} />

            {(isCreator || isWide('document:update')) && <DocRecipients d={d} />}

            <DocVersions documentId={id} versions={d.versions ?? []} canUpload={isSuspended ? can('document:publish') : isCreator || isWide('document:update')} onChanged={refresh} />

            <div className="flex flex-col gap-2">
              {canSubmit && (
                <>
                  <Select
                    label="Người phê duyệt"
                    value={approverId}
                    options={approverOpts.map((o) => ({ value: o.value, label: o.label, hint: o.sub }))}
                    onChange={setPickedApprover}
                    placeholder="Chọn người phê duyệt"
                  />
                  <Button disabled={busy || !approverId} onClick={() => flow.mutate('submit')}>
                    Trình duyệt
                  </Button>
                </>
              )}
              {d.approvalStatus === 'pending' && (d.approverId === me?.user.id || isWide('document:approve')) && (
                <>
                  {rejecting !== null && (
                    <Textarea rows={2} fullWidth value={rejecting} onChange={(e) => setRejecting(e.target.value)} placeholder="Lý do từ chối" />
                  )}
                  <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3">
                    {rejecting === null ? (
                      <Button variant="outline" disabled={busy} onClick={() => setRejecting('')}>
                        Từ chối
                      </Button>
                    ) : (
                      <Button variant="danger" disabled={busy || !rejecting.trim()} onClick={() => flow.mutate('reject')}>
                        Gửi từ chối
                      </Button>
                    )}
                    <Button disabled={busy} onClick={() => flow.mutate('approve')}>
                      Duyệt
                    </Button>
                  </div>
                  {canPublish && rejecting === null && (
                    <Button variant="outline" disabled={busy} onClick={() => flow.mutate('approvePublish')}>
                      Duyệt và ban hành ngay
                    </Button>
                  )}
                </>
              )}
              {d.approvalStatus === 'approved' && d.status !== 'published' && !isSuspended && canPublish && (
                <Button disabled={busy} onClick={() => flow.mutate('publish')}>
                  Ban hành
                </Button>
              )}
              {d.canAcknowledge && d.isAcknowledged !== true && (
                <Button disabled={busy} onClick={() => ack.mutate()}>
                  Tôi đã đọc và hiểu
                </Button>
              )}
              {d.isOwner !== false && can('document:delete') && (
                <Button variant="danger" disabled={busy} onClick={() => setDeleting(true)}>
                  Xóa tài liệu
                </Button>
              )}
            </div>
          </div>
        )}
        </TabState>
      )}
      <ConfirmDelete isOpen={deleting} title="Xóa tài liệu" pending={remove.isPending} onClose={() => setDeleting(false)} onConfirm={() => remove.mutate()}>
        Chuyển <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{d?.title}</strong> vào thùng rác? Có thể khôi phục từ thùng rác.
      </ConfirmDelete>
    </div>
  );
}
