// Bộ khối vẽ wireframe khu /platform: vẽ ở ĐÚNG KÍCH THƯỚC app thật (máy tính 1250×880, điện thoại 390×844)
// rồi gallery thu nhỏ bằng zoom. Class chép từ trang thật; sửa trang thật thì sửa ở đây.
// Máy tính / điện thoại chọn bằng context, không dùng breakpoint: khung nằm trong cửa sổ rộng thì breakpoint không đổi.
import {
  createContext, useContext, type ReactNode } from 'react';
import {
  ArrowLeft, ChevronLeft, ChevronRight, ChevronsUpDown, LogOut, Menu, Plus, Search, SlidersHorizontal, X,
} from 'lucide-react';
import { XTLogo } from '@/components';
import { Tag } from '@/components-remake';
import './wireframe.css';
import { NAV } from '../_constants/data';

export { Tag };
export const PhoneContext = createContext(false);
export const usePhone = () => useContext(PhoneContext);
export const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

const BOX = 'rounded-block border border-slate-200/80 bg-white';


function Sidebar({ active }: { active: string }) {
  return (
    <div className="flex w-56 flex-none flex-col gap-1 py-3 pl-2 text-white/70">
      <div className="mb-3 flex items-center gap-2 pl-1.5 pr-2">
        <span className="grid size-9 flex-none place-items-center rounded-full bg-white"><XTLogo className="size-6" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block font-heading text-sm font-semibold text-white">XTTECH</span>
          <span className="block truncate text-xs">Quản trị nền tảng</span>
        </span>
        <span className="grid size-9 flex-none place-items-center rounded-full bg-white/10"><ChevronLeft size={16} /></span>
      </div>
      {NAV.map(([label, Icon]) => {
        const on = label === active;
        return (
          <div key={label} className={cx('relative flex min-h-11 flex-none items-center gap-2 pl-[15px] pr-3 text-sm', on ? 'font-medium text-primary' : 'mr-2')}>
            {on && <span className="wfp-notch absolute inset-0 rounded-l-full bg-white" />}
            <Icon size={18} className="relative flex-none" aria-hidden="true" />
            <span className="relative truncate">{label}</span>
          </div>
        );
      })}
      <div className="mt-auto mr-2 flex items-center gap-2 rounded-block bg-white/10 px-1.5 py-2">
        <span className="grid size-9 flex-none place-items-center rounded-full text-[10px] text-white" style={{ background: 'conic-gradient(var(--color-hero-accent) 50%, rgb(255 255 255 / 0.2) 0)' }}>
          <span className="grid size-7 place-items-center rounded-full bg-hero-bg-to">50%</span>
        </span>
        <span className="min-w-0 text-xs leading-tight">
          <span className="block text-white">Đang trả phí</span>
          <span className="block truncate">1/2 doanh nghiệp</span>
        </span>
      </div>
    </div>
  );
}

function Topbar() {
  const phone = usePhone();
  return (
    <div className={cx('h-14 flex-none items-center gap-2', phone ? 'flex px-3' : 'grid grid-cols-[minmax(15rem,1fr)_minmax(0,24rem)_minmax(15rem,1fr)] px-6')}>
      {phone ? <span className="grid size-11 place-items-center"><Menu size={20} /></span> : <span className="text-sm text-slate-500">Thứ Tư, 30/12</span>}
      <span className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-control bg-primary/5 px-3 text-sm text-slate-400">
        <Search size={16} className="flex-none" aria-hidden="true" />
        <span className="flex-1 truncate">Tìm người dùng…</span>
        {!phone && <span className="text-xs">Ctrl K</span>}
      </span>
      <span className="flex h-11 flex-none items-center gap-2 justify-self-end">
        {!phone && (
          <span className="text-right leading-tight">
            <span className="block text-sm font-medium">Quản trị nền tảng Demo</span>
            <span className="block text-xs text-slate-500">platform@demo.vn</span>
          </span>
        )}
        <span className="grid size-11 place-items-center rounded-full bg-primary/10 font-semibold text-primary">Q</span>
        <span className="grid size-11 place-items-center text-slate-500"><LogOut size={18} aria-label="Đăng xuất" /></span>
      </span>
    </div>
  );
}

/** Khung một màn. `overlay`: ngăn kéo hoặc hộp xác nhận đè lên. `footer`: thanh nút dính đáy. */
export function Frame({ nav, children, overlay, footer }: { nav: string; children: ReactNode; overlay?: ReactNode; footer?: ReactNode }) {
  const phone = usePhone();
  return (
    <div className={cx('relative shrink-0 overflow-hidden text-left font-body text-slate-900', phone ? 'h-[844px] w-[390px] rounded-[44px] border-[10px] border-slate-900 bg-white' : 'wfp-frame flex h-[880px] w-[1250px] rounded-block py-2 pr-2')}>
      {!phone && <Sidebar active={nav} />}
      <div className={cx('flex min-w-0 flex-1 flex-col overflow-hidden bg-white', phone ? 'h-full' : 'rounded-block')}>
        <Topbar />
        <div className={cx('flex min-h-0 flex-1 flex-col overflow-hidden', phone ? 'gap-3 p-4' : 'gap-4 p-6')}>{children}</div>
        {footer && <div className={cx('flex flex-none justify-end gap-2 border-t border-slate-200 py-3', phone ? 'px-4' : 'px-6')}>{footer}</div>}
      </div>
      {overlay}
    </div>
  );
}

export function Heading({ eyebrow, title, sub }: { eyebrow?: string; title: string; sub?: string }) {
  const phone = usePhone();
  return (
    <div className="min-w-0">
      {eyebrow && <p className="text-xs font-medium text-primary">{eyebrow}</p>}
      <p className={cx('truncate font-heading font-semibold', phone ? 'text-xl' : 'text-2xl')}>{title}</p>
      {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
    </div>
  );
}

export const Back = ({ children }: { children: string }) => (
  <span className="flex min-h-11 flex-none items-center gap-1 text-sm font-medium text-slate-600">
    <ArrowLeft size={16} aria-hidden="true" />
    {children}
  </span>
);

export function Btn({ children, ghost, danger, off, wide, icon }: { children?: ReactNode; ghost?: boolean; danger?: boolean; off?: boolean; wide?: boolean; icon?: ReactNode }) {
  return (
    <span className={cx('inline-flex h-10 min-w-10 flex-none items-center justify-center gap-2 rounded-control px-4 text-sm font-medium', danger ? (ghost ? 'border border-red-200 text-red-600' : 'bg-red-600 text-white') : ghost ? 'border border-slate-200 bg-white text-slate-700' : 'bg-primary text-white', off && 'opacity-40', wide && 'flex-1')}>
      {icon}
      {children}
    </span>
  );
}

export function Tabs({ items, active = 0 }: { items: string[]; active?: number }) {
  const phone = usePhone();
  return (
    <div className={cx('flex flex-none overflow-hidden border-b border-slate-200', phone ? 'gap-3' : 'gap-5')}>
      {items.map((t, i) => (
        <span key={t} className={cx('-mb-px flex min-h-10 flex-none items-center whitespace-nowrap border-b-2 text-sm', i === active ? 'border-primary font-medium text-primary' : 'border-transparent text-slate-500')}>{t}</span>
      ))}
    </div>
  );
}

export const Input = ({ value, placeholder, className }: { value?: string; placeholder: string; className?: string }) => (
  <span className={cx('flex h-10 min-w-0 items-center gap-2 rounded-control border border-slate-200 bg-white px-3 text-sm', className)}>
    <Search size={16} className="flex-none text-slate-400" aria-hidden="true" />
    <span className={cx('truncate', !value && 'text-slate-400')}>{value ?? placeholder}</span>
  </span>
);

export const SelectBox = ({ value, className }: { value: string; className?: string }) => (
  <span className={cx('flex h-10 items-center justify-between gap-2 rounded-control bg-slate-100 px-3 text-sm', className)}>
    <span className="truncate">{value}</span>
    <ChevronRight size={14} className="flex-none rotate-90 text-slate-400" aria-hidden="true" />
  </span>
);

/** Ô tìm (rộng cố định ở máy tính) + Lọc + nút thêm. Điện thoại: nút chỉ còn icon. */
export function Toolbar({ search, value, filter, filterCount, extra, extraIcon, add }: { search: string; value?: string; filter?: boolean; filterCount?: number; extra?: string; extraIcon?: ReactNode; add?: string }) {
  const phone = usePhone();
  return (
    <div className="flex flex-none items-center gap-2">
      <Input value={value} placeholder={search} className={phone ? 'flex-1' : 'w-96'} />
      <span className="ml-auto flex flex-none gap-2">
        {filter && <Btn ghost icon={<SlidersHorizontal size={16} />}>{!phone && (filterCount ? `Lọc (${filterCount})` : 'Lọc')}</Btn>}
        {extra && <Btn ghost icon={extraIcon}>{!phone && extra}</Btn>}
        {add && <Btn icon={<Plus size={18} />}>{!phone && add}</Btn>}
      </span>
    </div>
  );
}

/** Máy tính là bảng; điện thoại là thẻ (`cards`, mỗi thẻ do màn tự dựng như app thật). */
export function Table({ head, rows, cards, open, sort }: { head: string[]; rows: ReactNode[][]; cards?: ReactNode[]; open?: boolean; sort?: boolean }) {
  const phone = usePhone();
  if (phone)
    return (
      <div className={cx(BOX, 'flex-none divide-y divide-slate-100 overflow-hidden')}>
        {(cards ?? rows.map((r) => r[0])).map((c, i) => (
          <div key={i} className="px-3 py-3 text-sm">{c}</div>
        ))}
      </div>
    );
  return (
    <div className={cx(BOX, 'flex-none overflow-hidden')}>
      <table className="w-full">
        <thead className="border-b border-slate-200/80 bg-slate-50">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1">{h}{sort && <ChevronsUpDown size={14} className="text-slate-400" aria-hidden="true" />}</span>
              </th>
            ))}
            {open && <th scope="col" className="w-10"><span className="sr-only">Chi tiết</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={cx('px-4 py-3 text-sm', j === 0 ? 'max-w-72 font-medium' : 'text-slate-600')}>{c}</td>
              ))}
              {open && <td className="pr-3 text-slate-400"><ChevronRight size={16} /></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Tiêu đề + dòng phụ: dùng cho thẻ ở điện thoại. `right`: nhãn bên phải. */
export const CardText = ({ title, lines, right }: { title: ReactNode; lines: ReactNode[]; right?: ReactNode }) => (
  <div className="flex items-center gap-3">
    <div className="min-w-0 flex-1">
      <p className="truncate font-medium">{title}</p>
      {lines.map((l, i) => (
        <p key={i} className="truncate text-xs text-slate-500">{l}</p>
      ))}
    </div>
    {right}
  </div>
);

/** Bốn thẻ số liệu nền nhạt. */
export function Stats({ items }: { items: [label: string, value: string, unit: string, delta?: string][] }) {
  const phone = usePhone();
  return (
    <div className={cx('grid flex-none gap-3', phone ? 'grid-cols-2' : 'grid-cols-4')}>
      {items.map(([label, value, unit, delta]) => (
        <div key={label} className="wfp-card min-w-0 rounded-block p-3">
          <p className="truncate text-xs text-slate-500">{label}</p>
          <p className="mt-1 flex items-baseline gap-1">
            <span className="font-heading text-2xl font-semibold tabular-nums">{value}</span>
            <span className="truncate text-xs text-slate-500">{unit}</span>
          </p>
          {delta && (
            <div className="mt-2 flex h-6 items-center justify-between gap-2">
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{delta}</span>
              {!phone && <span className="h-0.5 w-14 bg-primary" />}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export const Panel = ({ title, hint, children, className }: { title: string; hint?: string; children: ReactNode; className?: string }) => (
  <section className={cx('wfp-card min-w-0 flex-none rounded-block p-4', className)}>
    <h2 className="font-heading text-sm font-semibold">{title}</h2>
    {hint && <p className="text-xs text-slate-500">{hint}</p>}
    <div className="mt-3">{children}</div>
  </section>
);

export function Gauge({ legend }: { legend: [string, number][] }) {
  return (
    <>
      <svg viewBox="0 0 120 68" className="mx-auto w-40" aria-hidden="true">
        <path d="M10 60 A50 50 0 0 1 110 60" fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-primary/10" />
        <path d="M10 60 A50 50 0 0 1 110 60" fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-primary" pathLength={100} strokeDasharray="50 100" />
        <text x="60" y="55" textAnchor="middle" className="fill-slate-900 text-lg font-semibold">50%</text>
      </svg>
      <p className="text-center text-xs text-slate-500">đang trả phí</p>
      <dl className="mt-3 flex flex-col gap-1.5 text-xs">
        {legend.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-2">
            <dt className="truncate text-slate-600">{name}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** Khối trắng có đầu đề và các dòng ngăn bằng kẻ mảnh. */
export const Block = ({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children?: ReactNode; className?: string }) => (
  <section className={cx(BOX, 'min-w-0 flex-none overflow-hidden', className)}>
    {(title || action) && (
      <div className="flex min-h-11 items-center justify-between gap-2 border-b border-slate-100 px-4 py-1">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
    )}
    <div className="divide-y divide-slate-100">{children}</div>
  </section>
);

export const Row = ({ title, sub, right, className }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; className?: string }) => (
  <div className={cx('flex min-h-12 items-center justify-between gap-3 px-4 py-2 text-sm', className)}>
    <span className="min-w-0">
      <span className="block [overflow-wrap:anywhere]">{title}</span>
      {sub && <span className="block truncate text-xs text-slate-500">{sub}</span>}
    </span>
    {right && <span className="flex-none text-slate-600">{right}</span>}
  </div>
);

/** Dòng "Mức sử dụng": tên, đang dùng / hạn mức, thanh. */
export const Usage = ({ label, text, percent, over }: { label: string; text: string; percent: number; over?: boolean }) => (
  <div className="px-4 py-3 text-sm">
    <div className="mb-2 flex justify-between gap-2">
      <span className="text-slate-600">{label}</span>
      <span className={cx('tabular-nums', over && 'font-semibold text-red-700')}>{text}</span>
    </div>
    <div className="h-1.5 rounded-full bg-slate-100"><div className={cx('h-full rounded-full', over ? 'bg-red-500' : 'bg-primary')} style={{ width: `${percent}%` }} /></div>
  </div>
);

export const Field = ({ label, value, placeholder, select, tall }: { label: string; value?: string; placeholder?: string; select?: boolean; tall?: boolean }) => (
  <div className="min-w-0">
    <p className="mb-1.5 text-xs font-medium text-slate-700">{label}</p>
    {select ? (
      <SelectBox value={value ?? placeholder ?? ''} />
    ) : (
      <div className={cx('flex rounded-control border border-slate-200 px-3 text-sm', tall ? 'h-20 items-start py-2' : 'h-10 items-center')}>
        <span className={cx('whitespace-pre-line', !value && 'text-slate-400')}>{value ?? placeholder}</span>
      </div>
    )}
  </div>
);

export const Info = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex gap-3 text-sm">
    <span className="w-28 flex-none text-slate-500">{label}</span>
    <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
  </div>
);

export const Section = ({ title, children }: { title?: string; children: ReactNode }) => (
  <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 last:border-0">
    {title && <p className="text-xs font-medium text-slate-500">{title}</p>}
    {children}
  </div>
);

export function Drawer({ title, children, footer, actions }: { title: string; children: ReactNode; footer?: ReactNode; actions?: ReactNode }) {
  const phone = usePhone();
  return (
    <div className="absolute inset-0 flex justify-end bg-slate-900/40">
      <div className={cx('flex min-h-0 flex-col bg-white', phone ? 'w-full' : 'my-2 mr-2 w-[620px] rounded-block')}>
        <div className="flex h-14 flex-none items-center gap-3 border-b border-slate-200 px-4">
          <span className="flex-1 truncate font-heading font-semibold">{title}</span>
          {actions}
          <X size={18} aria-label="Đóng" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4">{children}</div>
        {footer && <div className="flex flex-none justify-end gap-2 border-t border-slate-200 p-3">{footer}</div>}
      </div>
    </div>
  );
}

export const Confirm = ({ title, children, action, off }: { title: string; children: ReactNode; action: string; off?: boolean }) => (
  <div className="absolute inset-0 grid place-items-center bg-slate-900/40 p-4">
    <div className="w-full max-w-[480px] rounded-block bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <p className="font-heading font-semibold">{title}</p>
        <X size={16} className="text-slate-400" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-3 p-4 text-sm">{children}</div>
      <div className="flex justify-end gap-2 px-4 pb-4">
        <Btn ghost>Hủy</Btn>
        <Btn danger off={off}>{action}</Btn>
      </div>
    </div>
  </div>
);

export const Loading = () => <div className="h-64 flex-none rounded-block bg-slate-100" aria-busy="true" />;

export const State = ({ text, action }: { text: string; action?: string }) => (
  <div className={cx(BOX, 'flex flex-none flex-col items-center gap-3 px-4 py-12 text-center')}>
    <p className="text-sm text-slate-600">{text}</p>
    {action && <Btn ghost>{action}</Btn>}
  </div>
);
