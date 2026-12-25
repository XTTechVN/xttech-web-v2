import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface GlassFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon: LucideIcon;
  error?: string;
  /** Nút phụ ở cuối ô (vd: hiện mật khẩu) */
  trailing?: ReactNode;
}

// Ô nhập gạch chân trên nền kính tối. Chữ 16px ở điện thoại để iOS không tự phóng to trang.
export const GlassField = forwardRef<HTMLInputElement, GlassFieldProps>(({ label, icon: Icon, error, trailing, className, ...props }, ref) => {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="text-xs font-medium text-white/75">
        {label}
      </label>
      <div
        className={cn(
          'flex items-center gap-3 border-b transition-colors focus-within:border-white focus-within:shadow-[0_1px_0_0_#fff]',
          error ? 'border-red-300' : 'border-white/35 hover:border-white/60',
        )}
      >
        <Icon size={18} aria-hidden="true" className="flex-none text-white/70" />
        <input
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'h-11 min-w-0 flex-1 bg-transparent text-base text-white caret-white outline-none placeholder:text-white/45 md:text-sm',
            // Chrome tô nền ô tự điền: hoãn vô hạn để giữ nền kính
            'autofill:[-webkit-text-fill-color:#fff] autofill:[transition:background-color_99999s]',
            className,
          )}
          {...props}
        />
        {trailing}
      </div>
      {error && (
        <span id={errorId} className="mt-1.5 text-xs text-red-200">
          {error}
        </span>
      )}
    </div>
  );
});

GlassField.displayName = 'GlassField';
