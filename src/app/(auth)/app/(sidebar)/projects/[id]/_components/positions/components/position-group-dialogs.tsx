'use client';

import React, { useMemo } from 'react';
import type { ProjectDoorPosition, ProjectFloor } from '@/types';
import { formatGroupCodes, type PositionGroup } from '@/utils';
import type { PositionGroupActions } from '../hooks/use-position-group-actions';
import { ConfirmDeleteModal } from '../modals/confirm-delete-modal';
import { GroupDuplicateDrawer } from './group-duplicate-drawer';
import { GroupMembersDrawer } from './group-members-drawer';

interface PositionGroupDialogsProps {
  floors: ProjectFloor[];
  allPositions: ProjectDoorPosition[];
  allCards: PositionGroup[];
  actions: PositionGroupActions;
  onMeasure: (pos: ProjectDoorPosition) => void;
  onQrCode: (pos: ProjectDoorPosition) => void;
  onSupplierQuote: (pos: ProjectDoorPosition) => void;
}

/** Các hộp thoại của card gộp: quản lý cửa trong nhóm, nhân bản card, xóa cả card */
export function PositionGroupDialogs({
  floors,
  allPositions,
  allCards,
  actions,
  onMeasure,
  onQrCode,
  onSupplierQuote,
}: PositionGroupDialogsProps) {
  const existingCodes = useMemo(() => allPositions.map((p) => p.code), [allPositions]);
  // Tra lại theo mã nhóm để drawer luôn thấy dữ liệu mới nhất sau khi thêm, xóa, tách cửa.
  // null = đóng: card cửa đơn cũng có groupId null nên không được đem đi so khớp
  const findCard = (groupId: string | null) => (groupId ? (allCards.find((card) => card.groupId === groupId) ?? null) : null);
  const membersGroup = findCard(actions.membersGroupId);
  const duplicateGroup = findCard(actions.duplicateGroupId);
  const groupToDelete = actions.groupToDelete;
  const deleteLabel = formatGroupCodes(groupToDelete?.members.map((p) => p.code) ?? []);

  return (
    <>
      <GroupMembersDrawer
        group={membersGroup}
        existingCodes={existingCodes}
        actions={actions}
        onClose={() => actions.setMembersGroupId(null)}
        onMeasure={onMeasure}
        onQrCode={onQrCode}
        onSupplierQuote={onSupplierQuote}
      />

      <GroupDuplicateDrawer
        group={duplicateGroup}
        floors={floors}
        existingCodes={existingCodes}
        isPending={actions.duplicateGroupMutation.isPending}
        onClose={() => actions.setDuplicateGroupId(null)}
        onSubmit={(codes, floorId) => {
          if (duplicateGroup?.groupId) {
            actions.duplicateGroupMutation.mutate({ groupId: duplicateGroup.groupId, codes, floorId });
          }
        }}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(groupToDelete)}
        title="Xác nhận xóa card cửa"
        description={
          <>
            Xóa <strong className="text-slate-900 font-semibold">cả {groupToDelete?.members.length} cửa</strong> của card này (
            <span title={deleteLabel.full}>{deleteLabel.full}</span>)? Hành động này không thể hoàn tác.
          </>
        }
        confirmLabel={`Xóa cả ${groupToDelete?.members.length ?? 0} cửa`}
        isPending={actions.deleteGroupMutation.isPending}
        onClose={() => actions.setGroupToDelete(null)}
        onConfirm={() => {
          if (groupToDelete?.groupId) actions.deleteGroupMutation.mutate(groupToDelete.groupId);
        }}
      />
    </>
  );
}
