'use client';

import { useCan } from '@/hooks';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ClipboardCheck, Plus } from 'lucide-react';
import { Modal as AntdModal } from 'antd';
import toast from 'react-hot-toast';
import {
  cancelProjectAcceptance,
  getProjectAcceptances,
  getProjectPositions,
  sendAcceptanceSigningLink,
} from '@/actions';
import { Button, Skeleton } from '@/components';
import { showErrorToast } from '@/utils';
import queryClient from '@/utils/query';
import type { ProjectAcceptance } from '@/types';
import { AcceptanceFormDrawer } from './acceptance-form-drawer';
import { AcceptanceRecordCard } from './acceptance-record-card';
import { CustomerSignModal } from './modals/customer-sign-modal';

interface TabAcceptanceProps {
  projectId: number;
}

export function TabAcceptance({ projectId }: TabAcceptanceProps) {
  const { can } = useCan();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [signing, setSigning] = useState<ProjectAcceptance | null>(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);

  const { data: acceptances = [], isLoading } = useQuery({
    queryKey: ['project_acceptances', projectId],
    queryFn: () => getProjectAcceptances(projectId),
  });

  const { data: installedData } = useQuery({
    queryKey: ['project_positions', projectId, 'installed'],
    queryFn: () => getProjectPositions(projectId, { status: 'installed', limit: 200 }),
  });

  // Hình từng cửa trong biên bản: cửa đạt đã nghiệm thu (accepted) + cửa còn ở trạng thái đã lắp đặt (không đạt / chờ ký)
  const { data: acceptedData, isLoading: isAcceptedLoading } = useQuery({
    queryKey: ['project_positions', projectId, 'accepted'],
    queryFn: () => getProjectPositions(projectId, { status: 'accepted', limit: 1000 }),
  });
  const positionById = useMemo(
    () => new Map([...(acceptedData?.items ?? []), ...(installedData?.items ?? [])].map((p) => [p.id, p])),
    [acceptedData, installedData],
  );

  const pendingPositionIds = new Set(
    acceptances.filter((a) => a.status === 'awaiting_customer').flatMap((a) => a.positionIds),
  );
  const installedPositions = (installedData?.items ?? []).filter((p) => !pendingPositionIds.has(p.id));

  const sendLink = useMutation({
    mutationFn: (acceptanceId: number) => sendAcceptanceSigningLink(projectId, acceptanceId),
    onSuccess: async (result) => {
      await navigator.clipboard?.writeText(result.signingUrl).catch(() => undefined);
      toast.success(
        result.emailSent
          ? 'Đã gửi email link ký cho khách (đã sao chép link)'
          : 'Đã tạo link ký và sao chép — chưa gửi được email (thiếu email khách)',
      );
    },
    onError: (error) => showErrorToast(error, 'Không tạo được link ký'),
  });

  const cancel = useMutation({
    mutationFn: (acceptanceId: number) => cancelProjectAcceptance(projectId, acceptanceId),
    onSuccess: () => {
      [
        'project_acceptances',
        'progress_matrix',
        'project_positions',
        'project',
        'project_overview',
        'project_warranty',
      ].forEach((key) => queryClient.invalidateQueries({ queryKey: [key, projectId] }));
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Đã hủy biên bản nghiệm thu');
    },
    onError: (error) => showErrorToast(error, 'Không hủy được biên bản'),
  });

  if (isLoading) return <Skeleton className="h-48 w-full rounded-block" />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-slate-200 bg-white p-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
            <ClipboardCheck size={16} className="text-primary" /> Nghiệm thu bàn giao
          </div>
          <p className="text-xs text-slate-500">
            Biên bản cần ảnh thực tế + chữ ký số của đại diện công ty và khách hàng. Các cửa đánh dấu &ldquo;Không
            đạt&rdquo; sẽ giữ trạng thái Đã lắp đặt để lập biên bản nghiệm thu lại vào đợt sau.
          </p>
        </div>
        {can('acceptance:create') && (
          <Button
            size="sm"
            leftIcon={<Plus size={14} />}
            disabled={installedPositions.length === 0}
            onClick={() => setIsFormOpen(true)}
          >
            Lập biên bản ({installedPositions.length} cửa chờ nghiệm thu)
          </Button>
        )}
      </div>

      {acceptances.length === 0 && (
        <div className="rounded-control border border-dashed border-slate-300 py-10 text-center text-xs text-slate-400">
          Chưa có biên bản nghiệm thu nào.
        </div>
      )}

      {acceptances.map((acceptance, index) => (
        <AcceptanceRecordCard
          key={acceptance.id}
          acceptance={acceptance}
          defaultOpen={index === 0 || acceptance.status === 'awaiting_customer'}
          canSign={can('acceptance:sign')}
          canSend={can('acceptance:send')}
          canCancel={can('acceptance:cancel')}
          isSendingLink={sendLink.isPending && sendLink.variables === acceptance.id}
          onSign={() => setSigning(acceptance)}
          onSendLink={() => sendLink.mutate(acceptance.id)}
          onCancel={() => cancel.mutate(acceptance.id)}
          onPlayVideo={setPreviewVideoUrl}
          positionById={positionById}
          isPositionsLoading={isAcceptedLoading}
        />
      ))}

      <AcceptanceFormDrawer
        projectId={projectId}
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        installedPositions={installedPositions}
      />
      <CustomerSignModal projectId={projectId} acceptance={signing} onClose={() => setSigning(null)} />

      <AntdModal
        open={Boolean(previewVideoUrl)}
        onCancel={() => setPreviewVideoUrl(null)}
        footer={null}
        destroyOnHidden
        centered
        width={720}
        title="Video nghiệm thu thực tế"
      >
        {previewVideoUrl && (
          <video
            key={previewVideoUrl}
            src={previewVideoUrl}
            controls
            autoPlay
            className="max-h-[75vh] w-full rounded-control bg-black"
          />
        )}
      </AntdModal>
    </div>
  );
}
