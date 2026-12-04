'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getProjectPositionBomStatus, refreshProjectPositionBom } from '@/actions';
import type { BaseResponseWithPagination } from '@/components';
import { useCan } from '@/hooks';
import type { PositionBomStatus, ProjectDoorPosition } from '@/types';
import { showErrorToast } from '@/utils';
import queryClient from '@/utils/query';

const STATUS_STALE_MS = 60_000;

const statusKey = (projectId: number, position: ProjectDoorPosition | null) =>
  ['position_bom_status', projectId, position?.id, position?.revision] as const;

/** Chỉ đánh dấu cũ: các màn này tải lại khi được mở tới */
const markProjectDataStale = (projectId: number) => {
  const keys = [
    ['project', projectId],
    ['projects'],
    ['project_overview', projectId],
    ['project_quotation_active', projectId],
    ['project_quotation_sheet', projectId],
    ['project_quotations', projectId],
    ['progress_matrix', projectId],
    ['design_options', projectId],
    ['door_position_history', projectId],
    ['position_bom_status', projectId],
  ];
  for (const queryKey of keys) queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
};

const applyRefreshedPosition = (projectId: number, position: ProjectDoorPosition) => {
  const listKey = ['project_positions', projectId];
  // Cửa theo nhóm: backend đồng bộ cả nhóm nên phải tải lại danh sách
  queryClient.invalidateQueries({ queryKey: listKey, refetchType: position.doorGroupId ? 'active' : 'none' });
  queryClient.setQueryData<BaseResponseWithPagination<ProjectDoorPosition>>(listKey, (data) =>
    data ? { ...data, items: data.items.map((item) => (item.id === position.id ? position : item)) } : data,
  );
};

/** Kiểm tra nền BOM đã lưu của cửa đang mở trong Studio; chỉ tính lại khi người dùng bấm Đồng bộ. */
export function usePositionBomSync(
  projectId: number,
  position: ProjectDoorPosition | null,
  onSynced: (position: ProjectDoorPosition) => void,
) {
  const { can } = useCan();
  const enabled = Boolean(position && position.fulfillmentType !== 'outsourced' && can('project_door_position:update'));

  const { data } = useQuery({
    queryKey: statusKey(projectId, position),
    queryFn: () => getProjectPositionBomStatus(projectId, position!.id),
    enabled,
    staleTime: STATUS_STALE_MS,
    retry: false,
  });

  const { mutate, isPending, variables } = useMutation({
    mutationFn: (target: ProjectDoorPosition) =>
      refreshProjectPositionBom(projectId, target.id, { revision: target.revision }),
    onSuccess: (res) => {
      markProjectDataStale(projectId);
      applyRefreshedPosition(projectId, res.position);
      queryClient.setQueryData<PositionBomStatus>(statusKey(projectId, res.position), {
        isOutdated: false,
        blockedReason: null,
        isContracted: Boolean(res.position.isContracted),
        currentAluminumKg: res.position.aluminumKg,
        newAluminumKg: res.position.aluminumKg,
        revision: res.position.revision,
      });
      onSynced(res.position);
      toast.success(res.changed ? 'Đã đồng bộ BOM của cửa' : 'BOM không có thay đổi');
    },
    onError: (err) => {
      showErrorToast(err, 'Không đồng bộ được BOM, giữ nguyên BOM cũ');
      queryClient.invalidateQueries({ queryKey: ['position_bom_status', projectId] });
    },
  });

  return {
    staleStatus: enabled && data?.isOutdated ? data : null,
    isSyncing: isPending && variables?.id === position?.id,
    sync: () => {
      if (position && !isPending) mutate(position);
    },
  };
}
