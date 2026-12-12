'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, ClipboardList, Clock, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteStaffTask, getProjectWarranty, getStaffTask, getStaffTaskSummary, getStaffTasks } from '@/actions';
import { CompleteVisitModal, Skeleton } from '@/components';
import { TASK_SOURCE_TYPE_OPTIONS } from '@/config';
import { Button, ConfirmDelete, FilterDrawer, SearchField, StatGrid, Tabs } from '@/components-remake';
import { useCan, useDebounce, useLinkedRecord } from '@/hooks';
import { useAuthStore } from '@/stores';
import type {
  StaffTask,
  StaffTaskCategory,
  StaffTaskDeadlineState,
  StaffTaskPriority,
  StaffTaskScope,
  StaffTaskSourceType,
  StaffTaskStatus,
  WarrantyVisit,
} from '@/types';
import { showErrorToast } from '@/utils';
import { BulkBar, BulkCompleteDrawer } from './bulk-complete';
import { TaskDateRangeFilters } from './date-range-filters';
import { TaskDrawer } from './detail-drawer';
import TaskFormDrawer from './form-drawer';
import { isOpenTask, refreshTasks } from './format';
import { TaskList } from './list';
import { QuickFilters, quickParams, type QuickKey } from './quick-filters';
import { UrgentBanner } from './urgent-banner';
import { useTaskFilterGroups } from './use-filter-groups';

const PAGE = 20;

const TAB_LABEL: Record<StaffTaskScope, string> = { all: 'Quản lý chung', mine: 'Việc của tôi' };

export default function TaskTable() {
  const { can, isWide } = useCan();
  const meId = useAuthStore((s) => s.user?.id);
  const canManage = isWide('staff_task:update');
  const canUpdate = can('staff_task:update');

  const tabs = useMemo(
    () => (canManage ? (['all', 'mine'] as const) : (['mine'] as const)).map((value) => ({ value, label: TAB_LABEL[value] })),
    [canManage],
  );
  const [scope, setScope] = useState<StaffTaskScope>(canManage ? 'all' : 'mine');
  const showUser = canManage && scope === 'all';

  // Giữ chữ đang gõ trong state cục bộ, trễ 300ms mới gọi API (tránh mất dấu tiếng Việt)
  const [search, setSearch] = useState('');
  const keyword = useDebounce(search.trim(), 300);
  // Liên kết từ màn bảo hành: /app/tasks?sourceType=warranty
  const initialSource = useSearchParams().get('sourceType');
  const [filters, setFilters] = useState<Record<string, string>>((): Record<string, string> => {
    const valid = TASK_SOURCE_TYPE_OPTIONS.some((o) => o.value === initialSource);
    return valid && initialSource ? { sourceType: initialSource } : {};
  });
  const [quick, setQuick] = useState<QuickKey>('all');
  const [picked, setPicked] = useState<number[]>([]);
  const [completing, setCompleting] = useState(false);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<StaffTask | null>(null);
  const [warranty, setWarranty] = useState<{ projectId: number; visit: WarrantyVisit } | null>(null);

  const groups = useTaskFilterGroups(showUser);

  const assigneeId = showUser ? filters.assignee || undefined : undefined;
  const departmentId = showUser && filters.department ? Number(filters.department) : undefined;

  const list = useInfiniteQuery({
    queryKey: ['staff-tasks', scope, keyword, filters, quick],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      getStaffTasks({
        scope,
        offset: pageParam,
        limit: PAGE,
        search: keyword || undefined,
        status: (filters.status as StaffTaskStatus) || undefined,
        openOnly: quickParams(quick).openOnly,
        deadlineState: (filters.deadline as StaffTaskDeadlineState) || quickParams(quick).deadlineState,
        priority: (filters.priority as StaffTaskPriority) || undefined,
        category: (filters.category as StaffTaskCategory) || undefined,
        sourceType: (filters.sourceType as StaffTaskSourceType) || undefined,
        assigneeId,
        departmentId,
        createdFrom: filters.createdFrom || undefined,
        createdTo: filters.createdTo || undefined,
        dueFrom: filters.dueFrom || undefined,
        dueTo: filters.dueTo || undefined,
      }),
    getNextPageParam: (last) => (last?.meta?.next ? (last.meta.offset ?? 0) + (last.meta.limit ?? PAGE) : undefined),
  });
  const rows = useMemo(() => list.data?.pages.flatMap((p) => p?.items ?? []) ?? [], [list.data]);
  const total = list.data?.pages[0]?.meta?.total ?? rows.length;
  // ?id= từ chuông / thông báo đẩy: lấy bằng API chi tiết, việc có thể không nằm trong trang đang tải
  const linked = useLinkedRecord({ queryKey: ['staff-tasks', 'linked'], fetcher: getStaffTask });
  const selected = useMemo(() => linked.record ?? rows.find((r) => r.id === selectedId) ?? null, [linked.record, rows, selectedId]);
  const closeTask = () => {
    setSelectedId(null);
    linked.close();
  };

  const summary = useQuery({
    queryKey: ['staff-tasks-summary', scope, assigneeId, departmentId],
    queryFn: () => getStaffTaskSummary({ scope, assigneeId, departmentId }),
  });
  const stats = useMemo(() => {
    const s = summary.data;
    return [
      { label: 'Cần thực hiện', value: s?.openCount ?? 0, icon: ClipboardList },
      { label: 'Sắp hết hạn', value: s?.dueSoonCount ?? 0, icon: Clock },
      { label: 'Quá hạn', value: s?.overdueCount ?? 0, icon: AlertTriangle },
      { label: 'Đã hoàn thành', value: (s?.completedOnTimeCount ?? 0) + (s?.completedLateCount ?? 0), icon: CheckCircle2 },
    ];
  }, [summary.data]);

  const { mutate: remove, isPending } = useMutation({
    mutationFn: (id: number) => deleteStaffTask(id),
    onSuccess: () => {
      refreshTasks();
      toast.success('Đã xóa công việc');
      setDeleting(null);
      closeTask();
    },
    onError: (e) => showErrorToast(e, 'Không xóa được công việc'),
  });

  const openWarranty = async (t: StaffTask) => {
    if (!t.projectId || !t.warrantyVisitId) return;
    try {
      const visit = (await getProjectWarranty(t.projectId)).visits.find((v) => v.id === t.warrantyVisitId);
      if (!visit) return void toast.error('Không tìm thấy phiếu bảo hành tương ứng');
      closeTask();
      setWarranty({ projectId: t.projectId, visit });
    } catch (e) {
      showErrorToast(e, 'Không tải được thông tin phiếu bảo hành');
    }
  };

  const filtered = !!keyword || quick !== 'all' || Object.values(filters).some(Boolean);
  // Giao việc cho người khác cần quyền tạo phạm vi phòng ban/toàn doanh nghiệp (API từ chối nếu chỉ có phạm vi "của mình")
  const canCreate = isWide('staff_task:create');
  const canAct = (t: StaffTask) => canUpdate && (canManage || t.assigneeId === meId);
  const selectable = (t: StaffTask) => isOpenTask(t) && canAct(t);
  const chosen = rows.filter((t) => picked.includes(t.id) && selectable(t));
  const toggle = (id: number) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const toggleAll = (on: boolean) => setPicked(on ? rows.filter(selectable).map((t) => t.id) : []);

  let body;
  if (list.isLoading) {
    body = (
      <div className="flex flex-col gap-2" aria-busy="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-block" />
        ))}
      </div>
    );
  } else if (list.isError) {
    body = (
      <div className="flex flex-col items-center gap-3 rounded-block border border-slate-200/80 bg-white py-12 text-center">
        <p className="text-sm text-slate-600">Không tải được danh sách công việc.</p>
        <Button variant="outline" onClick={() => list.refetch()}>
          Thử lại
        </Button>
      </div>
    );
  } else if (rows.length === 0) {
    body = (
      <div className="flex flex-col items-center gap-3 rounded-block border border-slate-200/80 bg-white py-12 text-center">
        <p className="text-sm text-slate-600">{filtered ? 'Không có công việc khớp bộ lọc.' : 'Chưa có công việc.'}</p>
        {!filtered && canCreate && (
          <Button icon={<Plus size={18} />} onClick={() => setAdding(true)}>
            Giao việc
          </Button>
        )}
      </div>
    );
  } else {
    body = (
      <>
        <TaskList
          rows={rows}
          showUser={showUser}
          onOpen={(t) => setSelectedId(t.id)}
          selectable={selectable}
          selected={chosen.map((t) => t.id)}
          onToggle={toggle}
          onToggleAll={toggleAll}
        />
        {list.hasNextPage && (
          <div className="flex flex-col items-center gap-1 pt-1">
            <Button variant="outline" loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
              {`Xem thêm (${total - rows.length})`}
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {!summary.isError && <StatGrid items={stats} />}
      {!summary.isError && (
        <UrgentBanner
          overdueCount={summary.data?.overdueCount ?? 0}
          dueSoonCount={summary.data?.dueSoonCount ?? 0}
          onShowOverdue={() => {
            setQuick('overdue');
            setFilters((f) => ({ ...f, deadline: '' }));
          }}
        />
      )}

      <div className="flex flex-col gap-2">
        {tabs.length > 1 && (
          <Tabs
            tabs={tabs}
            value={scope}
            onChange={(v) => {
              setScope(v);
              setFilters({});
              setQuick('all');
              setPicked([]);
            }}
            label="Nhóm công việc"
            className="px-0"
          />
        )}
        <div className="flex items-center gap-2">
          <SearchField value={search} onChange={setSearch} label="Tìm công việc" placeholder="Tìm mã, tiêu đề, nhân sự..." />
          <div className="ml-auto flex flex-none items-center gap-2">
            <FilterDrawer
              groups={groups}
              value={filters}
              onChange={(next) => {
                setFilters(next);
                if (next.deadline) setQuick('all');
              }}
              after={<TaskDateRangeFilters value={filters} onChange={setFilters} />}
            />
            {canCreate && (
              <Button data-guide="task.add" icon={<Plus size={18} />} iconOnly="mobile" onClick={() => setAdding(true)}>
                Giao việc
              </Button>
            )}
          </div>
        </div>
      </div>

      <QuickFilters
        value={quick}
        summary={summary.data}
        onChange={(k) => {
          setQuick(k);
          setFilters((f) => ({ ...f, deadline: '' }));
        }}
      />
      {chosen.length > 0 && <BulkBar count={chosen.length} onClear={() => setPicked([])} onComplete={() => setCompleting(true)} />}

      {body}

      <BulkCompleteDrawer tasks={chosen} isOpen={completing} onClose={() => setCompleting(false)} onDone={() => setPicked([])} />
      <TaskDrawer
        task={selected}
        canEdit={canManage}
        canDelete={canManage && can('staff_task:delete')}
        canAct={canAct}
        onClose={closeTask}
        onDelete={setDeleting}
        onWarranty={openWarranty}
      />
      <TaskFormDrawer isOpen={adding} onClose={() => setAdding(false)} />
      <ConfirmDelete
        isOpen={!!deleting}
        title="Xác nhận xóa công việc"
        pending={isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove(deleting.id)}
      >
        Xóa công việc{' '}
        <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{deleting ? `${deleting.code} · ${deleting.title}` : ''}</strong>?
      </ConfirmDelete>
      {warranty && (
        <CompleteVisitModal
          projectId={warranty.projectId}
          visit={warranty.visit}
          onClose={() => {
            setWarranty(null);
            refreshTasks();
          }}
        />
      )}
    </div>
  );
}
