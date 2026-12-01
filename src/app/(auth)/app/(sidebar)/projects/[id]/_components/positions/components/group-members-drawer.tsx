'use client';

import React, { useMemo, useState } from 'react';
import {
  Button,
  ConfirmDelete,
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerSection,
  InfoRow,
} from '@/components-remake';
import { Input } from '@/components';
import { POSITION_QUANTITY_MAX, POSITION_QUANTITY_MIN } from '@/config';
import { useCan } from '@/hooks';
import type { ProjectDoorPosition } from '@/types';
import { clampPositionQuantity, formatGroupCodes, hasPositionCodeErrors, type PositionGroup } from '@/utils';
import type { PositionGroupActions } from '../hooks/use-position-group-actions';
import { DoorCodeListInput } from './door-code-list-input';
import { GroupMemberRow } from './group-member-row';
import { PositionHistoryDrawer } from './position-history';

interface GroupMembersDrawerProps {
  /** Card đang quản lý; null = đóng (cũng tự đóng khi nhóm chỉ còn 1 cửa) */
  group: PositionGroup | null;
  /** Mã mọi cửa trong dự án, dùng kiểm trùng */
  existingCodes: string[];
  actions: PositionGroupActions;
  onClose: () => void;
  onMeasure: (pos: ProjectDoorPosition) => void;
  onQrCode: (pos: ProjectDoorPosition) => void;
  onSupplierQuote: (pos: ProjectDoorPosition) => void;
}

/** Thêm N cửa vào nhóm (sao chép thiết kế của nhóm, trạng thái bắt đầu lại từ đang thiết kế) */
function AddMembersSection({
  groupId,
  existingCodes,
  actions,
}: {
  groupId: string;
  existingCodes: string[];
  actions: PositionGroupActions;
}) {
  const [quantity, setQuantity] = useState(1);
  const [codes, setCodes] = useState<string[]>(['']);
  const validQty = clampPositionQuantity(quantity);
  const isValid = quantity >= POSITION_QUANTITY_MIN && !hasPositionCodeErrors(codes, validQty, existingCodes);

  return (
    <div className="flex flex-col gap-3">
      <Input
        type="number"
        label="Số cửa thêm"
        min={POSITION_QUANTITY_MIN}
        max={POSITION_QUANTITY_MAX}
        value={quantity || ''}
        onChange={(e) => {
          const raw = e.target.value;
          setQuantity(raw === '' ? 0 : Math.min(POSITION_QUANTITY_MAX, Math.max(0, Math.floor(Number(raw)))));
        }}
        fullWidth
      />
      <DoorCodeListInput quantity={quantity} codes={codes} onChangeCodes={setCodes} existingCodes={existingCodes} />
      <Button
        disabled={!isValid}
        loading={actions.addMembersMutation.isPending}
        onClick={() =>
          actions.addMembersMutation.mutate({
            groupId,
            codes: codes.slice(0, validQty).map((code) => code.trim()),
          })
        }
      >
        {`Thêm ${validQty} cửa vào nhóm`}
      </Button>
    </div>
  );
}

/** Drawer "Quản lý cửa trong nhóm": đổi mã, đo đạc, QR, báo giá, tách, xóa từng cửa; thêm cửa vào nhóm */
export function GroupMembersDrawer({
  group,
  existingCodes,
  actions,
  onClose,
  onMeasure,
  onQrCode,
  onSupplierQuote,
}: GroupMembersDrawerProps) {
  const { can } = useCan();
  const [memberToDelete, setMemberToDelete] = useState<ProjectDoorPosition | null>(null);
  const [historyId, setHistoryId] = useState<number | null>(null);
  const canUpdate = can('project_door_position:update');
  const canCreate = can('project_door_position:create');
  const canDelete = can('project_door_position:delete');

  const isOpen = Boolean(group && group.members.length > 1);
  const rep = group?.representative;
  const codeLabel = useMemo(() => formatGroupCodes(group?.members.map((p) => p.code) ?? []), [group]);
  // Tra theo id trong nhóm hiện tại: cửa bị tách hoặc xóa thì drawer lịch sử tự đóng
  const historyMember = group?.members.find((member) => member.id === historyId) ?? null;
  const close = () => {
    setHistoryId(null);
    onClose();
  };

  return (
    <>
      <Drawer isOpen={isOpen} onClose={close} label="Quản lý cửa trong nhóm" width={480}>
        {group && rep && (
          <>
            <DrawerHeader compact title={`Quản lý ${group.members.length} cửa trong nhóm`} onClose={close} />
            <DrawerBody>
              <div className="pt-4">
                <DrawerSection title="Thiết kế dùng chung">
                  <InfoRow label="Tên">{rep.description || '–'}</InfoRow>
                  <InfoRow label="Kích thước">
                    <span className="tabular-nums">
                      {rep.width} × {rep.height} mm
                    </span>
                  </InfoRow>
                  <InfoRow label="Các mã">{codeLabel.full}</InfoRow>
                </DrawerSection>

                <DrawerSection title="Danh sách cửa" hint={String(group.members.length)}>
                  <ul className="flex flex-col gap-2">
                    {group.members.map((member) => (
                      <GroupMemberRow
                        key={member.id}
                        position={member}
                        otherCodes={existingCodes.filter((code) => code !== member.code)}
                        canUpdate={canUpdate}
                        canDelete={canDelete}
                        isRenaming={actions.renameMemberMutation.isPending}
                        onRename={(code, onDone) =>
                          actions.renameMemberMutation.mutate(
                            { posId: member.id, code, revision: member.revision },
                            { onSuccess: onDone },
                          )
                        }
                        onMeasure={() => onMeasure(member)}
                        onQrCode={() => onQrCode(member)}
                        onSupplierQuote={() => onSupplierQuote(member)}
                        onHistory={() => setHistoryId(member.id)}
                        onDetach={() => actions.detachMutation.mutate(member.id)}
                        onDelete={() => setMemberToDelete(member)}
                      />
                    ))}
                  </ul>
                  <p className="text-xs text-slate-500">
                    Đo đạc ra kích thước khác nhóm thì cửa tự tách khỏi nhóm. Nhóm còn 1 cửa sẽ trở lại thành card đơn.
                  </p>
                </DrawerSection>

                {canCreate && group.groupId && (
                  <DrawerSection title="Thêm cửa vào nhóm">
                    <AddMembersSection
                      key={group.members.length}
                      groupId={group.groupId}
                      existingCodes={existingCodes}
                      actions={actions}
                    />
                  </DrawerSection>
                )}
              </div>
            </DrawerBody>
            <PositionHistoryDrawer position={historyMember} onClose={() => setHistoryId(null)} />
          </>
        )}
      </Drawer>

      <ConfirmDelete
        isOpen={Boolean(memberToDelete)}
        title="Xác nhận xóa cửa khỏi nhóm"
        pending={actions.deleteMemberMutation.isPending}
        onClose={() => setMemberToDelete(null)}
        onConfirm={() => {
          if (memberToDelete) {
            actions.deleteMemberMutation.mutate(memberToDelete.id, { onSettled: () => setMemberToDelete(null) });
          }
        }}
      >
        {`Xóa cửa ${memberToDelete?.code ?? ''} khỏi nhóm? Các cửa còn lại giữ nguyên.`}
      </ConfirmDelete>
    </>
  );
}
