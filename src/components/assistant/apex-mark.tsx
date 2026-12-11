import { Sparkles } from 'lucide-react';
import { ASSISTANT_NAME } from '@/config/assistant';
import { cn } from '@/utils/cn';

// Khung, độ dày vòng màu (khoảng hở giữa nền và mép) và cỡ icon theo từng cỡ logo
const SIZES = {
  xs: { box: 'size-5', disc: 'inset-[1.5px]', icon: 10 },
  sm: { box: 'size-7', disc: 'inset-[2px]', icon: 14 },
  lg: { box: 'size-14', disc: 'inset-[3px]', icon: 26 },
} as const;

interface Props {
  size?: keyof typeof SIZES;
  /** `hover`: chỉ xoay khi rê chuột lên phần tử cha có class `group` */
  spin?: 'always' | 'hover';
  /** Quầng sáng mờ phía sau (dùng cho logo lớn) */
  glow?: boolean;
  className?: string;
}

/** Logo trợ lý APEX: một khối tròn gradient, vòng màu xoay ôm sát mép. Chỉ để trang trí (aria-hidden) */
export function ApexMark({ size = 'sm', spin = 'always', glow = false, className }: Props) {
  const s = SIZES[size];
  const spinning = spin === 'always' ? 'apex-spin' : 'group-hover:apex-spin';
  return (
    <span aria-hidden className={cn('relative inline-flex flex-none rounded-full', s.box, className)}>
      {glow && <span className={cn('apex-ring absolute -inset-1.5 rounded-full opacity-35 blur-md', spinning)} />}
      <span className={cn('apex-ring absolute inset-0 rounded-full', spinning)} />
      <span className={cn('apex-disc absolute flex items-center justify-center rounded-full text-white', s.disc)}>
        <Sparkles size={s.icon} strokeWidth={2.25} />
      </span>
    </span>
  );
}

/**
 * Huy hiệu APEX ở đầu cửa sổ trợ lý: icon và tên trên cùng một khối gradient, vòng màu xoay ôm sát mép.
 * Vòng màu là một hình vuông gradient conic lớn gấp đôi khối, xoay phía sau và bị cắt theo bo tròn.
 */
export function ApexBadge({ className }: { className?: string }) {
  return (
    <span className={cn('relative inline-flex overflow-hidden rounded-full p-[2px] align-middle', className)}>
      <span aria-hidden className="apex-ring apex-spin absolute left-1/2 top-1/2 aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2" />
      <span className="apex-disc relative flex items-center gap-1.5 rounded-full py-1 pl-2.5 pr-3 font-heading text-sm font-semibold tracking-wide text-white">
        <Sparkles size={14} strokeWidth={2.25} aria-hidden />
        {ASSISTANT_NAME}
      </span>
    </span>
  );
}
