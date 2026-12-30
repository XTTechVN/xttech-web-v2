'use client';

import { InfoRow } from '@/components-remake';
import { useCan } from '@/hooks';
import { Card, EditLink } from './ui';
import { useMyProfile } from './use-my-profile';

const GENDER: Record<string, string> = { male: 'Nam', female: 'Nữ', other: 'Khác' };
const EMPTY = <span className="text-slate-400">Chưa cập nhật</span>;

const formatDate = (iso?: string | null) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('vi-VN') : null);
// Che số giấy tờ, chỉ để lại 3 số cuối
const maskId = (code?: string | null) => (code ? `${'•'.repeat(Math.max(code.length - 3, 0))}${code.slice(-3)}` : null);

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? 'min-w-0 md:col-span-2' : 'min-w-0'}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-sm font-medium text-slate-900 [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

export function ProfileInfo() {
  const { data: user } = useMyProfile();
  const { can } = useCan();
  if (!user) return null;
  const canEdit = can('user:update');
  const positions = user.positions ?? [];
  return (
    <div className="flex flex-col gap-4">
      <Card title="Thông tin cá nhân" action={canEdit && <EditLink className="hidden border border-slate-200 text-slate-700 hover:bg-slate-50 lg:inline-flex" />}>
        <dl className="grid gap-x-8 gap-y-4 p-4 md:grid-cols-2">
          <Field label="Họ và tên">{user.fullName || EMPTY}</Field>
          <Field label="Tên đăng nhập">{user.username}</Field>
          <Field label="Email">{user.email || EMPTY}</Field>
          <Field label="Số điện thoại">{user.phoneNumber || EMPTY}</Field>
          <Field label="Giới tính">{GENDER[user.gender] ?? EMPTY}</Field>
          <Field label="Ngày sinh">{formatDate(user.birthday) ?? EMPTY}</Field>
          <Field label="Địa chỉ" wide>
            {user.address || EMPTY}
          </Field>
        </dl>
      </Card>
      <Card title="Thông tin công việc">
        <dl className="flex flex-col gap-3 p-4">
          <InfoRow label="Chức vụ">
            {positions.length > 0 ? (
              <ul className="flex flex-col gap-1">
                {positions.map((p) => (
                  <li key={p.id}>
                    {p.name}
                    {p.department?.name && <span className="text-slate-500"> · {p.department.name}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              EMPTY
            )}
          </InfoRow>
          <InfoRow label="Ngày vào làm">{formatDate(user.joinedAt) ?? EMPTY}</InfoRow>
          <InfoRow label="Số định danh">{maskId(user.identifyCode) ?? EMPTY}</InfoRow>
        </dl>
      </Card>
      {canEdit && (
        <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-col border-t border-slate-200 bg-white p-4 md:-mx-6 md:-mb-6 lg:hidden">
          <EditLink className="flex bg-primary text-white active:bg-primary/90" />
        </div>
      )}
    </div>
  );
}
