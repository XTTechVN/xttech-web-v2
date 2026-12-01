'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  addProjectPositionGroupMembers,
  deleteProjectPosition,
  deleteProjectPositionGroup,
  detachProjectPosition,
  duplicateProjectPositionGroup,
  updateProjectPosition,
} from '@/actions';
import { showErrorToast, type PositionGroup } from '@/utils';

/**
 * Trạng thái hộp thoại và thao tác trên card gộp (nhiều cửa cùng `doorGroupId`):
 * quản lý cửa trong nhóm, nhân bản card, xóa cả card, đổi mã/xóa/tách từng cửa.
 */
export function usePositionGroupActions(projectId: number, invalidate: () => void) {
  const [membersGroupId, setMembersGroupId] = useState<string | null>(null);
  const [duplicateGroupId, setDuplicateGroupId] = useState<string | null>(null);
  const [groupToDelete, setGroupToDelete] = useState<PositionGroup | null>(null);

  const duplicateGroupMutation = useMutation({
    mutationFn: ({ groupId, codes, floorId }: { groupId: string; codes: string[]; floorId?: number }) =>
      duplicateProjectPositionGroup(projectId, groupId, { codes, floorId }),
    onSuccess: (created) => {
      invalidate();
      toast.success(`Đã nhân bản card thành ${created.length} cửa mới`);
      setDuplicateGroupId(null);
    },
    onError: (err) => showErrorToast(err, 'Lỗi nhân bản card cửa'),
  });

  const deleteGroupMutation = useMutation({
    mutationFn: (groupId: string) => deleteProjectPositionGroup(projectId, groupId),
    onSuccess: (res) => {
      invalidate();
      toast.success(`Đã xóa ${res.deletedPositionIds.length} cửa (${res.deletedCodes.join(', ')})`);
    },
    onError: (err) => showErrorToast(err, 'Lỗi xóa card cửa'),
    onSettled: () => setGroupToDelete(null),
  });

  const addMembersMutation = useMutation({
    mutationFn: ({ groupId, codes }: { groupId: string; codes: string[] }) =>
      addProjectPositionGroupMembers(projectId, groupId, { codes }),
    onSuccess: (created) => {
      invalidate();
      toast.success(`Đã thêm ${created.length} cửa vào nhóm`);
    },
    onError: (err) => showErrorToast(err, 'Lỗi thêm cửa vào nhóm'),
  });

  const renameMemberMutation = useMutation({
    mutationFn: ({ posId, code, revision }: { posId: number; code: string; revision: number }) =>
      updateProjectPosition(projectId, posId, { code, revision }),
    onSuccess: (updated) => {
      invalidate();
      toast.success(`Đã đổi mã cửa thành ${updated.code}`);
    },
    onError: (err) => showErrorToast(err, 'Lỗi đổi mã cửa'),
  });

  const deleteMemberMutation = useMutation({
    mutationFn: (posId: number) => deleteProjectPosition(projectId, posId),
    onSuccess: () => {
      invalidate();
      toast.success('Đã xóa cửa khỏi nhóm');
    },
    onError: (err) => showErrorToast(err, 'Lỗi xóa cửa'),
  });

  const detachMutation = useMutation({
    mutationFn: (posId: number) => detachProjectPosition(projectId, posId),
    onSuccess: (detached) => {
      invalidate();
      toast.success(`Đã tách cửa ${detached.code} khỏi nhóm`);
    },
    onError: (err) => showErrorToast(err, 'Lỗi tách cửa khỏi nhóm'),
  });

  return {
    membersGroupId,
    setMembersGroupId,
    duplicateGroupId,
    setDuplicateGroupId,
    groupToDelete,
    setGroupToDelete,
    duplicateGroupMutation,
    deleteGroupMutation,
    addMembersMutation,
    renameMemberMutation,
    deleteMemberMutation,
    detachMutation,
  };
}

export type PositionGroupActions = ReturnType<typeof usePositionGroupActions>;
