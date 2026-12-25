'use client';

import { forwardRef, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { GlassField, type GlassFieldProps } from './glass-field';

// Ô mật khẩu kèm nút hiện/ẩn
export const GlassPasswordField = forwardRef<HTMLInputElement, Omit<GlassFieldProps, 'icon' | 'type' | 'trailing'>>((props, ref) => {
  const [visible, setVisible] = useState(false);

  return (
    <GlassField
      ref={ref}
      icon={Lock}
      type={visible ? 'text' : 'password'}
      placeholder="••••••••"
      trailing={
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          className="-mr-3 flex size-11 flex-none cursor-pointer items-center justify-center text-white/70 transition-colors hover:text-white"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      }
      {...props}
    />
  );
});

GlassPasswordField.displayName = 'GlassPasswordField';
