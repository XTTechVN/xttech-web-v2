import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, Info, Lock, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

/** Nhóm trong trang chi tiết: tiêu đề nhỏ phía trên, nội dung là thẻ bo góc (kiểu Messenger) */
export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="w-full text-left">
      <h4 className="mb-1.5 px-1 text-sm font-semibold text-slate-600">{title}</h4>
      {children}
    </section>
  );
}

/** Thẻ gom các hàng; đường kẻ mảnh giữa các hàng chừa chỗ cho biểu tượng */
export function InfoCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('overflow-hidden rounded-block bg-slate-100 [&>*+*]:border-t [&>*+*]:border-slate-200/80', className)}>{children}</div>;
}

interface RowProps {
  icon: ReactNode;
  label: string;
  /** Chữ phụ bên phải (giá trị hiện tại) */
  value?: string;
  /** Dòng mô tả nhỏ dưới nhãn */
  hint?: string;
  chevron?: boolean;
  onClick?: () => void;
  expanded?: boolean;
}

/** Một hàng: biểu tượng, nhãn, giá trị, mũi tên; có onClick thì là nút bấm */
export function InfoRow({ icon, label, value, hint, chevron, onClick, expanded }: RowProps) {
  const body = (
    <>
      <span className="flex size-5 flex-none items-center justify-center text-slate-700" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-slate-900">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
      </span>
      {value && <span className="flex-none text-sm text-slate-500">{value}</span>}
      {chevron && (
        <ChevronRight size={18} aria-hidden className={cn('flex-none text-slate-500 transition-transform duration-200', expanded && 'rotate-90')} />
      )}
    </>
  );
  const cls = 'flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left';
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      className={cn(cls, 'cursor-pointer transition active:bg-slate-200 md:hover:bg-slate-200/70')}
    >
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Mục gấp được của cột thông tin nhóm / phòng khách (kiểu Zalo): dải xám ngăn mục, bấm tiêu đề để thu gọn */
export function PanelSection({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="border-t-[6px] border-slate-100 px-4">
      <h4>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-left text-[15px] font-semibold text-slate-900"
        >
          {title}
          <ChevronDown
            size={16}
            strokeWidth={1.5}
            aria-hidden
            className={cn('flex-none text-slate-500 transition-transform duration-200', !open && '-rotate-90')}
          />
        </button>
      </h4>
      {/* Chỉ ẩn: giữ nguyên nội dung đã tải và trạng thái bên trong */}
      <div hidden={!open} className="pb-3">
        {children}
      </div>
    </section>
  );
}

/** Một hàng kèm nút (i): diễn giải dài chỉ hiện khi bấm */
function HintRow({ hint, about, children }: { hint?: string; about: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex items-center">
        <div className="min-w-0 flex-1">{children}</div>
        {hint && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={`Giải thích: ${about}`}
            aria-expanded={open}
            className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full text-slate-400 transition active:bg-slate-100 md:size-9 md:hover:bg-slate-100 md:hover:text-slate-600"
          >
            <Info size={16} strokeWidth={1.5} aria-hidden />
          </button>
        )}
      </div>
      {hint && open && (
        <p role="status" className="mb-1 rounded-control bg-slate-100 px-3 py-2 text-xs leading-5 text-slate-600">
          {hint}
        </p>
      )}
    </>
  );
}

/** Mục bảo mật chung của mọi cuộc trò chuyện (kể cả phòng khách: khóa nằm sau dấu # của link mời) */
export function SecuritySection() {
  return (
    <PanelSection title="Thiết lập bảo mật">
      <HintRow about="Mã hóa đầu cuối" hint="Chỉ người trong cuộc trò chuyện đọc được tin nhắn. Quản trị viên cũng không đọc được.">
        <p className="flex min-h-11 items-center gap-3 text-sm text-slate-700">
          <Lock size={18} strokeWidth={1.5} aria-hidden className="flex-none text-slate-500" />
          Được mã hóa đầu cuối
        </p>
      </HintRow>
    </PanelSection>
  );
}

/** Khối hành động cuối cột (xóa lịch sử, rời, xóa nhóm) */
export function DangerSection({ children }: { children: ReactNode }) {
  return <section className="border-t-[6px] border-slate-100 px-2 py-2">{children}</section>;
}

export function DangerRow({
  icon: Icon,
  label,
  hint,
  disabled,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  /** Lý do khi bị khóa */ hint?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <HintRow about={label} hint={hint}>
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-control px-2 text-left text-sm text-rose-500 transition active:bg-rose-50 disabled:cursor-not-allowed disabled:text-slate-400 md:hover:bg-rose-50"
      >
        <Icon size={18} strokeWidth={1.5} aria-hidden className="flex-none" />
        {label}
      </button>
    </HintRow>
  );
}
