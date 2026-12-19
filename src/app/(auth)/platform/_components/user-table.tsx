'use client';

import { useMemo, useState } from 'react';
import { Tag } from '@/components-remake';
import { DataTable, type Column } from '@/components-remake/data-table';
import type { PlatformGlobalUser, PlatformUser } from '@/types';
import { LoadMore } from './states';
import { UserDrawer } from './user-drawer';

type Row = PlatformUser | PlatformGlobalUser;

const nameOf = (u: Row) => u.fullName || u.username;
const sub = (u: Row) => [u.username, u.email && u.email !== u.username ? u.email : '', u.phoneNumber].filter(Boolean).join(' · ');
const statusTag = (u: Row) => <Tag tone={u.deletedAt ? 'red' : 'green'}>{u.deletedAt ? 'Đã xoá' : 'Hoạt động'}</Tag>;
const dateText = (u: Row) => (u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : '–');

type SortKey = 'name' | 'username' | 'email' | 'phoneNumber' | 'org' | 'roles' | 'createdAt' | 'status';

// Giá trị để so sánh theo từng cột; chuỗi so theo tiếng Việt, ngày so theo ngày thật
const SORT_VALUE: Record<SortKey, (u: Row) => string | number> = {
  name: nameOf,
  username: (u) => u.username,
  email: (u) => u.email ?? '',
  phoneNumber: (u) => u.phoneNumber ?? '',
  org: (u) => ('orgName' in u ? u.orgName : ''),
  roles: (u) => u.roles.join(', '),
  createdAt: (u) => (u.createdAt ? new Date(u.createdAt).getTime() : 0),
  status: (u) => (u.deletedAt ? 1 : 0),
};

interface Props {
  rows: Row[];
  total: number;
  loadingMore: boolean;
  onMore: () => void;
  /** Trang tìm toàn hệ thống có thêm cột doanh nghiệp */
  withOrg?: boolean;
}

// Danh sách người dùng dùng chung cho trang toàn hệ thống và tab của doanh nghiệp; bấm dòng mở ngăn kéo chi tiết
export function UserTable({ rows, total, loadingMore, onMore, withOrg }: Props) {
  const [selected, setSelected] = useState<Row | null>(null);
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' } | null>(null);
  // Sắp trên các dòng đã tải; bấm cột mới: tăng dần, bấm lại: đổi chiều
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const val = SORT_VALUE[sort.key];
    const sign = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      return sign * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'vi'));
    });
  }, [rows, sort]);
  const onSort = (key: string) =>
    setSort((s) => (s?.key === key ? { key: s.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: key as SortKey, dir: 'asc' }));

  const columns: Column<Row>[] = [
    {
      key: 'name',
      header: 'Họ tên',
      sortable: true,
      className: 'max-w-56',
      render: (u) => <span className="block truncate font-medium text-slate-900">{nameOf(u)}</span>,
    },
    {
      key: 'username',
      header: 'Tên đăng nhập',
      sortable: true,
      className: 'max-w-44',
      render: (u) => <span className="block truncate">{u.username}</span>,
    },
    { key: 'email', header: 'Email', sortable: true, className: 'max-w-56', render: (u) => <span className="block truncate">{u.email || '–'}</span> },
    {
      key: 'phoneNumber',
      header: 'Số điện thoại',
      sortable: true,
      className: 'max-w-40 whitespace-nowrap tabular-nums',
      render: (u) => <span className="block truncate">{u.phoneNumber || '–'}</span>,
    },
    ...(withOrg
      ? [
          {
            key: 'org',
            header: 'Doanh nghiệp',
            sortable: true,
            className: 'max-w-48',
            render: (u: Row) => <span className="block truncate">{'orgName' in u ? u.orgName : ''}</span>,
          },
        ]
      : []),
    {
      key: 'roles',
      header: 'Vai trò',
      sortable: true,
      wide: true,
      className: 'max-w-56',
      render: (u) => <span className="block truncate">{u.roles.join(', ') || '–'}</span>,
    },
    { key: 'createdAt', header: 'Ngày tạo', sortable: true, className: 'tabular-nums', render: dateText },
    { key: 'status', header: 'Trạng thái', sortable: true, render: statusTag },
  ];

  return (
    <div className="flex flex-col gap-3">
      <DataTable
        caption="Danh sách người dùng"
        rows={sorted}
        rowKey={(u) => u.id}
        columns={columns}
        sort={sort}
        onSort={onSort}
        onOpen={setSelected}
        card={(u) => (
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{nameOf(u)}</p>
              <p className="truncate text-xs text-slate-500">{sub(u)}</p>
              {'orgName' in u && <p className="truncate text-xs text-slate-500">{u.orgName}</p>}
            </div>
            {u.deletedAt && statusTag(u)}
          </div>
        )}
      />
      <LoadMore visible={rows.length} total={total} loading={loadingMore} onClick={onMore} />
      <UserDrawer user={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
