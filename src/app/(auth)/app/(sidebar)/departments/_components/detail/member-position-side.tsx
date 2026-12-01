'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { setUserPositions } from '@/actions';
import { getDepartmentPositions } from '@/actions/department/position';
import { Button, DrawerBody, DrawerFooter, DrawerHeader, Select } from '@/components-remake';
import type { Employee, Position } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import { inDept, refreshMembers } from './member-utils';
import { positionsKey } from './positions-section';

// Đổi chức vụ của một thành viên ngay trong phòng ban (mỗi người giữ đúng 1 chức vụ)
export function MemberPositionSide({ departmentId, employee, onClose }: { departmentId: number; employee: Employee; onClose: () => void }) {
  const name = employee.fullName || employee.username;
  const current = inDept(employee, departmentId)[0];
  const [positionId, setPositionId] = useState(current ? String(current.id) : '');

  const positions = useQuery({ queryKey: positionsKey(departmentId), queryFn: () => getDepartmentPositions(departmentId, { limit: 100 }) });
  const options = useMemo(
    () => ((positions.data?.items ?? positions.data?.data ?? []) as Position[]).map((p) => ({ value: String(p.id), label: p.name })),
    [positions.data],
  );

  const save = useMutation({
    mutationFn: () => setUserPositions(String(employee.id), [Number(positionId)]),
    onSuccess: () => {
      refreshMembers();
      showSuccessToast(`Đã đổi chức vụ của ${name}`);
      onClose();
    },
    onError: (e) => showErrorToast(e, 'Không đổi được chức vụ'),
  });

  return (
    <>
      <DrawerHeader compact title="Đổi chức vụ" onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-4 md:w-80">
          <p className="text-sm text-slate-600">
            Chức vụ của <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{name}</strong> trong phòng ban này.
          </p>
          <Select label="Chức vụ" value={positionId} options={options} onChange={setPositionId} placeholder="Chọn chức vụ" loading={positions.isLoading} disabled={!options.length} />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={save.isPending} onClick={onClose}>
            Hủy
          </Button>
          <Button className="flex-1 md:flex-none" disabled={!positionId || positionId === String(current?.id ?? '')} loading={save.isPending} onClick={() => save.mutate()}>
            Lưu
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}
