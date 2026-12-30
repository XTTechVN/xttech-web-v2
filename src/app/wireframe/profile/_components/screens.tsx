// Các màn của wireframe: điện thoại dùng từng màn, máy tính ghép danh sách mục với một trang con.
import type { ReactNode } from 'react';
import { ArrowLeft, Building2, CalendarCheck, ChevronRight, Download, Eye, Lock, MessageCircle, Pencil, Sparkles, Trash2, type LucideIcon } from 'lucide-react';
import { Tag } from '@/components-remake';
import { MENU, PERSONAL, STATS, WORK, type PageId } from '../_constants/profile.constants';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const CARD = 'overflow-hidden rounded-block border border-slate-200 bg-white';
const EMPTY = <span className="text-slate-400">Chưa cập nhật</span>;

/** Danh sách mục: thẻ người dùng + các nhóm. Dùng chung cho màn điện thoại và cột trái máy tính. */
export function Menu({ active }: { active?: PageId }) {
  return (
    <div className="flex flex-col gap-4">
      <div className={cx(CARD, 'p-4')}>
        <div className="flex items-center gap-3">
          <span className="grid size-14 flex-none place-items-center rounded-full bg-primary/10 font-heading text-lg font-semibold text-primary">QD</span>
          <div className="min-w-0">
            <p className="truncate font-heading text-base font-semibold">Quản trị Demo</p>
            <p className="truncate text-xs text-slate-500">admin@demo.vn</p>
            <p className="mt-1">
              <Tag tone="teal">Quản trị viên</Tag>
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-3 text-center">
          {STATS.map(([value, label]) => (
            <div key={label}>
              <p className="text-sm font-semibold">{value}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      </div>
      {MENU.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 px-1 text-xs font-medium text-slate-500">{group.title}</p>
          <div className={cx(CARD, 'divide-y divide-slate-100')}>
            {group.items.map(({ label, icon: Icon, page }) => (
              <div key={label} className={cx('flex min-h-12 items-center gap-3 px-4 text-sm font-medium', page && page === active ? 'bg-primary/10 text-primary' : 'text-slate-600')}>
                <Icon size={18} strokeWidth={1.75} className="flex-none" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <ChevronRight size={16} className="flex-none opacity-50" aria-hidden="true" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const Btn = ({ children, ghost, danger, icon: Icon, wide }: { children: ReactNode; ghost?: boolean; danger?: boolean; icon?: LucideIcon; wide?: boolean }) => (
  <span
    className={cx(
      'flex h-11 flex-none items-center justify-center gap-2 rounded-control px-4 text-sm font-medium',
      danger ? (ghost ? 'border border-red-200 text-red-700' : 'bg-red-600 text-white') : ghost ? 'border border-slate-200 bg-white text-slate-700' : 'bg-primary text-white',
      wide && 'w-full',
    )}
  >
    {Icon && <Icon size={16} aria-hidden="true" />}
    {children}
  </span>
);

/** Thẻ có đầu đề, dòng phụ và nút bên phải. */
const Card = ({ title, sub, action, children }: { title: string; sub?: string; action?: ReactNode; children: ReactNode }) => (
  <section className={CARD}>
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold">{title}</h2>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

const Input = ({ label, value, locked, eye }: { label: string; value?: string; locked?: boolean; eye?: boolean }) => (
  <div>
    <p className="mb-1.5 text-xs font-medium text-slate-600">{label}</p>
    <span className={cx('flex h-11 items-center justify-between gap-2 rounded-control border border-slate-200 px-3 text-sm', locked ? 'bg-slate-100 text-slate-500' : 'bg-white')}>
      <span className="truncate">{value}</span>
      {locked && <Lock size={14} className="flex-none" aria-label="Không thể đổi" />}
      {eye && <Eye size={16} className="flex-none text-slate-400" aria-label="Hiện mật khẩu" />}
    </span>
  </div>
);

const Work = () => (
  <Card title="Thông tin công việc" sub="Do quản lý nhân sự cập nhật">
    <dl className="divide-y divide-slate-100 text-sm">
      {WORK.map(([label, value]) => (
        <div key={label} className="flex min-h-12 items-center justify-between gap-4 px-4 py-2">
          <dt className="flex-none text-xs text-slate-500">{label}</dt>
          <dd className="min-w-0 text-right">{value ?? EMPTY}</dd>
        </div>
      ))}
    </dl>
  </Card>
);

function Info({ phone }: { phone?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <Card title="Thông tin cá nhân" action={phone ? undefined : <Btn ghost icon={Pencil}>Chỉnh sửa</Btn>}>
        <dl className={cx('grid gap-x-8 gap-y-4 p-4 text-sm', phone ? 'grid-cols-1' : 'grid-cols-2')}>
          {PERSONAL.map(([label, value, full]) => (
            <div key={label} className={cx('min-w-0', full && !phone && 'col-span-2 border-t border-slate-100 pt-3')}>
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="font-medium [overflow-wrap:anywhere]">{value ?? EMPTY}</dd>
            </div>
          ))}
        </dl>
      </Card>
      {!phone && <Work />}
    </div>
  );
}

function EditForm({ phone }: { phone?: boolean }) {
  return (
    <div className={cx('grid gap-4', phone ? 'grid-cols-1' : 'grid-cols-2 p-4')}>
      <Input label="Họ và tên" value="Quản trị Demo" />
      <Input label="Tên đăng nhập" value="admin@demo.vn" locked />
      <Input label="Số điện thoại" />
      <Input label="Giới tính" />
      <Input label="Ngày sinh" />
      <Input label="Địa chỉ" />
    </div>
  );
}

const PasswordFields = () => (
  <>
    <Input label="Mật khẩu hiện tại" eye />
    <Input label="Mật khẩu mới" eye />
    <Input label="Xác nhận mật khẩu mới" eye />
  </>
);

const Danger = ({ phone, icon, title, text }: { phone?: boolean; icon: LucideIcon; title: string; text: string }) => (
  <div className={cx('flex gap-3 p-4', phone ? 'flex-col' : 'items-center justify-between')}>
    <div className="min-w-0">
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-slate-500">{text}</p>
    </div>
    <Btn ghost danger icon={icon} wide={phone}>
      {title}
    </Btn>
  </div>
);

function Security({ phone }: { phone?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <Card title="Đổi mật khẩu" sub="Tối thiểu 8 ký tự">
        <div className={cx('flex flex-col gap-4 p-4', !phone && 'max-w-md')}>
          <PasswordFields />
          <Btn wide={phone}>Cập nhật mật khẩu</Btn>
        </div>
      </Card>
      <section className={cx(CARD, 'divide-y divide-slate-100')}>
        <Danger phone={phone} icon={Trash2} title="Xóa tài khoản" text="Chỉ xóa tài khoản của bạn. Không thể hoàn tác." />
        <Danger phone={phone} icon={Building2} title="Xóa doanh nghiệp" text="Xóa toàn bộ dữ liệu và thành viên. Không thể hoàn tác." />
      </section>
    </div>
  );
}

function Install({ phone }: { phone?: boolean }) {
  return (
    <section className={cx(CARD, 'flex gap-3 p-4', phone ? 'flex-col' : 'items-center')}>
      <span className="grid size-10 flex-none place-items-center rounded-control bg-primary/10 text-primary">
        <Download size={18} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Cài đặt ứng dụng</p>
        <p className="text-xs text-slate-500">Tạo lối tắt trên màn hình chính để mở nhanh</p>
      </div>
      <Btn wide={phone}>Cài đặt ngay</Btn>
    </section>
  );
}

/** Trang con ở điện thoại: nội dung và nút chính nằm đáy màn. */
export const PHONE_PAGES = {
  info: { title: 'Hồ sơ cá nhân', action: 'Chỉnh sửa', body: <div className="flex flex-col gap-4"><Info phone /><Work /></div> },
  edit: { title: 'Sửa hồ sơ', action: 'Lưu thay đổi', body: <EditForm phone /> },
  security: { title: 'Mật khẩu & Bảo mật', action: undefined, body: <Security phone /> },
  install: { title: 'Cài đặt ứng dụng', action: undefined, body: <Install phone /> },
};

export const Primary = ({ children }: { children: string }) => <Btn wide>{children}</Btn>;

/** Khung điện thoại 390×844. Trang con có nút quay lại và ẩn cụm lối tắt đáy. */
export function Phone({ title, caption, back, action, overlay, children }: { title: string; caption: string; back?: boolean; action?: string; overlay?: ReactNode; children: ReactNode }) {
  return (
    <figure className="shrink-0">
      <figcaption className="mb-2 text-sm font-medium">{caption}</figcaption>
      <div className="relative flex h-[844px] w-[390px] flex-col overflow-hidden rounded-[44px] border-[10px] border-slate-900 bg-slate-50 [zoom:0.7]">
        <div className="relative flex h-14 flex-none items-center justify-center border-b border-slate-200 bg-white">
          {back && <ArrowLeft size={20} className="absolute left-4" aria-label="Quay lại" />}
          <p className="font-heading text-base font-semibold">{title}</p>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden p-4">{children}</div>
        {action && (
          <div className="border-t border-slate-200 bg-white p-4">
            <Primary>{action}</Primary>
          </div>
        )}
        {!back && (
          <div className="absolute bottom-3 left-1/2 grid h-16 w-64 -translate-x-1/2 grid-cols-3 place-items-center rounded-full border border-slate-200 bg-white/90 text-slate-600 shadow-lg" aria-hidden="true">
            <CalendarCheck size={22} />
            <Sparkles size={22} className="text-primary" />
            <MessageCircle size={22} />
          </div>
        )}
        {overlay}
      </div>
    </figure>
  );
}

export const LogoutConfirm = () => (
  <div className="absolute inset-0 grid place-items-center bg-slate-900/40 p-6">
    <div className="w-full rounded-block bg-white p-4">
      <p className="font-heading text-base font-semibold">Đăng xuất khỏi hệ thống?</p>
      <p className="mt-1 text-sm text-slate-500">Phiên làm việc trên thiết bị này sẽ kết thúc.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Btn ghost>Hủy</Btn>
        <Btn danger>Đăng xuất</Btn>
      </div>
    </div>
  </div>
);

/** Máy tính: tiêu đề trang, cột trái 310px là danh sách mục, cột phải là trang con. */
export function Desktop({ page, caption, editing }: { page: PageId; caption: string; editing?: boolean }) {
  return (
    <figure className="max-w-full overflow-x-auto">
      <figcaption className="mb-2 text-sm font-medium">{caption}</figcaption>
      <div className="flex w-[1280px] overflow-hidden rounded-block border border-slate-300 bg-slate-50 [zoom:0.6]">
        <div className="flex w-52 flex-none flex-col gap-3 border-r border-slate-200 bg-white p-4" aria-hidden="true">
          <span className="font-heading font-semibold text-primary">XTTECH</span>
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="h-4 rounded-control bg-slate-100" />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="h-14 border-b border-slate-200 bg-white" aria-hidden="true" />
          <div className="mx-auto max-w-[1120px] p-8">
            <p className="font-heading text-2xl font-semibold">Thông tin cá nhân</p>
            <p className="mt-1 mb-6 text-sm text-slate-500">Quản lý hồ sơ, bảo mật tài khoản và ứng dụng của bạn.</p>
            <div className="grid grid-cols-[310px_minmax(0,1fr)] items-start gap-6">
              <Menu active={page} />
              {page === 'info' && !editing && <Info />}
              {page === 'info' && editing && (
                <Card
                  title="Thông tin cá nhân"
                  action={
                    <span className="flex gap-2">
                      <Btn ghost>Hủy</Btn>
                      <Btn>Lưu thay đổi</Btn>
                    </span>
                  }
                >
                  <EditForm />
                </Card>
              )}
              {page === 'security' && <Security />}
              {page === 'install' && <Install />}
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
