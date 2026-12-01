'use client';

import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { Briefcase, UserMinus } from 'lucide-react';
import { getEmployees, revokePositions } from '@/actions';
import { Avatar } from '@/components';
import { DrawerSection, IconAction, SearchField, SectionAdd, SideDrawer, Tag } from '@/components-remake';
import { useCan, useDebounce } from '@/hooks';
import type { Employee } from '@/types';
import { getFileUrl, showErrorToast, showSuccessToast } from '@/utils';
import { AddMemberSide } from './add-member-side';
import { ConfirmModal } from './confirm-modal';
import { MemberPositionSide } from './member-position-side';
import { inDept, membersKey, refreshMembers } from './member-utils';
import { SectionEmpty, SectionError, SectionSkeleton } from './section-states';

export function MembersSection({ departmentId }: { departmentId: number }) {
  const { can } = useCan();
  // Thêm thành viên cần chọn chức vụ nên phải đọc được danh sách chức vụ
  const canAssign = can('user:assign_position') && can('position:read');
  const [adding, setAdding] = useState(false);
  const [changing, setChanging] = useState<Employee | null>(null);
  const [removing, setRemoving] = useState<Employee | null>(null);
  const [search, setSearch] = useState('');
  const keyword = useDebounce(search.trim(), 300);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [...membersKey(departmentId), keyword],
    queryFn: () => getEmployees({ departmentId, search: keyword || undefined, limit: 200 }),
    placeholderData: keepPreviousData,
  });
  const items: Employee[] = data?.items ?? [];

  const remove = useMutation({
    mutationFn: (e: Employee) => revokePositions(String(e.id), inDept(e, departmentId).map((p) => Number(p.id))),
    onSuccess: () => {
      refreshMembers();
      showSuccessToast('Đã gỡ thành viên khỏi phòng ban');
      setRemoving(null);
    },
    onError: (e) => showErrorToast(e, 'Không gỡ được thành viên'),
  });

  return (
    <DrawerSection title={isLoading ? 'Thành viên' : `${items.length} thành viên`} action={canAssign && <SectionAdd label="Thêm thành viên" onClick={() => setAdding(true)} />}>
      <SearchField value={search} onChange={setSearch} placeholder="Tìm theo tên, email, CCCD..." label="Tìm thành viên" />
      {isLoading ? (
        <SectionSkeleton />
      ) : isError ? (
        <SectionError onRetry={refetch} />
      ) : items.length === 0 ? (
        <SectionEmpty>{keyword ? 'Không có thành viên nào khớp từ khóa.' : 'Phòng ban chưa có thành viên nào.'}</SectionEmpty>
      ) : (
        <ul className="-my-1 flex flex-col">
          {items.map((e) => {
            const name = e.fullName || e.username;
            const contact = [e.identifyCode && `CCCD ${e.identifyCode}`, e.phoneNumber].filter(Boolean).join(' · ');
            return (
              <li key={e.id} className="flex min-h-14 items-center gap-3 py-1">
                <Avatar src={getFileUrl(e.avatar) || undefined} name={name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900" title={name}>
                    {name}
                  </p>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    {inDept(e, departmentId).map((p) => (
                      <Tag key={p.id} tone="slate">
                        {p.name}
                      </Tag>
                    ))}
                  </div>
                  {contact && <p className="mt-0.5 truncate text-xs text-slate-500 tabular-nums">{contact}</p>}
                </div>
                {canAssign && (
                  <>
                    <IconAction label={`Đổi chức vụ của ${name}`} onClick={() => setChanging(e)}>
                      <Briefcase size={16} />
                    </IconAction>
                    <IconAction label={`Gỡ ${name} khỏi phòng ban`} danger onClick={() => setRemoving(e)}>
                      <UserMinus size={16} />
                    </IconAction>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <SideDrawer isOpen={adding} onClose={() => setAdding(false)} label="Thêm thành viên">
        {adding && <AddMemberSide departmentId={departmentId} onClose={() => setAdding(false)} />}
      </SideDrawer>
      <SideDrawer isOpen={!!changing} onClose={() => setChanging(null)} label="Đổi chức vụ">
        {changing && <MemberPositionSide departmentId={departmentId} employee={changing} onClose={() => setChanging(null)} />}
      </SideDrawer>
      <ConfirmModal
        isOpen={!!removing}
        title="Xác nhận gỡ thành viên"
        message={
          <>
            Gỡ <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{removing?.fullName || removing?.username}</strong> khỏi phòng ban? Các chức vụ của họ trong phòng ban sẽ bị hủy.
          </>
        }
        confirmText="Xác nhận gỡ"
        isPending={remove.isPending}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing)}
      />
    </DrawerSection>
  );
}
