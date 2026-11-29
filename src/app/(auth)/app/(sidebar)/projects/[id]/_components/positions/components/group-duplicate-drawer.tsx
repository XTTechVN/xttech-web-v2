'use client';

import React, { useMemo, useState } from 'react';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { Select } from '@/components';
import type { ProjectFloor } from '@/types';
import { formatGroupCodes, hasPositionCodeErrors, suggestSequentialCodes, type PositionGroup } from '@/utils';
import { DoorCodeListInput } from './door-code-list-input';

interface GroupDuplicateDrawerProps {
  /** Card cần nhân bản; null = đóng */
  group: PositionGroup | null;
  floors: ProjectFloor[];
  /** Mã mọi cửa trong dự án, dùng kiểm trùng */
  existingCodes: string[];
  isPending: boolean;
  onClose: () => void;
  onSubmit: (codes: string[], floorId: number | undefined) => void;
}

interface FormProps extends Omit<GroupDuplicateDrawerProps, 'group'> {
  group: PositionGroup;
}

function DuplicateForm({ group, floors, existingCodes, isPending, onClose, onSubmit }: FormProps) {
  const count = group.members.length;
  const lastCode = group.members[count - 1].code;
  const [codes, setCodes] = useState<string[]>(() => suggestSequentialCodes(lastCode, count, existingCodes));
  const [floorId, setFloorId] = useState<string>(String(group.representative.floorId ?? ''));
  const isValid = !hasPositionCodeErrors(codes, count, existingCodes);
  const sourceLabel = useMemo(() => formatGroupCodes(group.members.map((p) => p.code)), [group]);

  return (
    <>
      <DrawerHeader compact title={`Nhân bản card (${count} cửa)`} onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-4">
          <p className="text-sm text-slate-600 [overflow-wrap:anywhere]" title={sourceLabel.full}>
            Tạo card mới gồm {count} cửa cùng thiết kế với <strong>{sourceLabel.text}</strong>. Nhập mã mới cho từng cửa.
          </p>
          {floors.length > 0 && (
            <Select
              label="Tầng bố trí"
              value={floorId}
              onChange={(e) => setFloorId(e.target.value)}
              options={floors.map((f) => ({ value: String(f.id), label: f.name }))}
              fullWidth
            />
          )}
          <DoorCodeListInput quantity={count} codes={codes} onChangeCodes={setCodes} existingCodes={existingCodes} />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Hủy
          </Button>
          <Button
            disabled={!isValid}
            loading={isPending}
            onClick={() => onSubmit(codes.map((code) => code.trim()), floorId ? Number(floorId) : undefined)}
          >
            {`Nhân bản ${count} cửa`}
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

/** Nhân bản cả card gộp: nhập N mã mới, tạo nhóm mới cùng thiết kế */
export function GroupDuplicateDrawer({ group, ...rest }: GroupDuplicateDrawerProps) {
  return (
    <Drawer isOpen={Boolean(group)} onClose={rest.onClose} label="Nhân bản card cửa" width={440}>
      {group && <DuplicateForm key={group.key} group={group} {...rest} />}
    </Drawer>
  );
}
