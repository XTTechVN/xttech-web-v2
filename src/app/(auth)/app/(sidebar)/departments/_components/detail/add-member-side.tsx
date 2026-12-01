'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { TriangleAlert } from 'lucide-react';
import { assignPositions, getEmployees, setUserPositions } from '@/actions';
import { getDepartmentPositions } from '@/actions/department/position';
import { Avatar, Input } from '@/components';
import { Button, DrawerBody, DrawerFooter, DrawerHeader, Select } from '@/components-remake';
import { useDebounce } from '@/hooks';
import type { Employee, Position } from '@/types';
import { getFileUrl, showErrorToast, showSuccessToast } from '@/utils';
import { cn } from '@/utils/cn';
import { currentPlace, inDept, refreshMembers } from './member-utils';
import { positionsKey } from './positions-section';

// Chọn một người (kể cả đang ở phòng khác) rồi chọn chức vụ: việc ngắn nên mở drawer con
export function AddMemberSide({ departmentId, onClose }: { departmentId: number; onClose: () => void }) {
  const [search, setSearch] = useState('');
  const [userId, setUserId] = useState('');
  const [positionId, setPositionId] = useState('');
  const keyword = useDebounce(search.trim(), 300);

  const users = useQuery({ queryKey: ['employees', 'add-to-department', keyword], queryFn: () => getEmployees({ limit: 100, search: keyword || undefined }) });
  const positions = useQuery({ queryKey: positionsKey(departmentId), queryFn: () => getDepartmentPositions(departmentId, { limit: 100 }) });

  // Người đã thuộc phòng ban này thì không thêm lại; người ở phòng khác vẫn chọn được (sẽ chuyển sang)
  const candidates: Employee[] = useMemo(() => (users.data?.items ?? []).filter((u: Employee) => inDept(u, departmentId).length === 0), [users.data, departmentId]);
  const options = useMemo(
    () => ((positions.data?.items ?? positions.data?.data ?? []) as Position[]).map((p) => ({ value: String(p.id), label: p.name })),
    [positions.data],
  );
  const chosen = candidates.find((u) => String(u.id) === userId);
  const moving = chosen ? currentPlace(chosen) : '';

  const add = useMutation({
    // Mỗi nhân sự chỉ giữ 1 chức vụ: người đang có chức vụ ở phòng khác thì thay thế (chuyển phòng), người chưa có thì gán mới
    mutationFn: () => (moving ? setUserPositions(userId, [Number(positionId)]) : assignPositions(userId, [Number(positionId)])),
    onSuccess: () => {
      refreshMembers();
      showSuccessToast(moving ? 'Đã chuyển nhân sự sang phòng ban' : 'Đã thêm thành viên');
      onClose();
    },
    onError: (e) => showErrorToast(e, 'Không thêm được thành viên'),
  });

  return (
    <>
      <DrawerHeader compact title="Thêm thành viên" onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-4 md:w-80">
          <Input label="Tìm nhân sự" placeholder="Tên, email, CCCD..." fullWidth value={search} onChange={(e) => setSearch(e.target.value)} />
          <ul className="-mx-1 max-h-64 overflow-y-auto">
            {users.isLoading ? (
              <li className="px-1 py-3 text-sm text-slate-400">Đang tìm...</li>
            ) : candidates.length === 0 ? (
              <li className="px-1 py-3 text-sm text-slate-400">{keyword ? 'Không có nhân sự phù hợp.' : 'Mọi nhân sự đều đã thuộc phòng ban này.'}</li>
            ) : (
              candidates.map((u) => {
                const on = String(u.id) === userId;
                const place = currentPlace(u);
                return (
                  <li key={u.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setUserId(String(u.id))}
                      className={cn(
                        'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-control px-1 text-left transition active:bg-slate-100 md:hover:bg-slate-50',
                        on && 'bg-primary/5 md:hover:bg-primary/5',
                      )}
                    >
                      <Avatar src={getFileUrl(u.avatar) || undefined} name={u.fullName || u.username} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-900">{u.fullName || u.username}</span>
                        <span className="block truncate text-xs text-slate-500">{place || u.email}</span>
                      </span>
                      <span className={cn('size-2 flex-none rounded-full', on ? 'bg-primary' : 'bg-transparent')} aria-hidden />
                    </button>
                  </li>
                );
              })
            )}
          </ul>
          {moving && (
            <p className="flex items-start gap-2 rounded-control bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              <TriangleAlert size={16} className="mt-0.5 flex-none text-amber-600" aria-hidden />
              <span>
                Nhân sự này đang giữ chức vụ <strong className="font-semibold">{moving}</strong>. Thêm vào đây sẽ chuyển họ sang phòng ban này.
              </span>
            </p>
          )}
          <Select label="Chức vụ" value={positionId} options={options} onChange={setPositionId} placeholder={options.length ? 'Chọn chức vụ' : 'Phòng ban chưa có chức vụ'} loading={positions.isLoading} disabled={!options.length} />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={add.isPending} onClick={onClose}>
            Hủy
          </Button>
          <Button className="flex-1 md:flex-none" disabled={!userId || !positionId} loading={add.isPending} onClick={() => add.mutate()}>
            {moving ? 'Chuyển vào' : 'Thêm'}
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}
