'use client';

import React from 'react';
import { cn } from '@/utils/cn';
import {
  VOUCHER_EDITOR_MODES,
  type VoucherEditorMode,
} from './voucher-editor.constants';

export interface VoucherModeSwitcherProps {
  mode: VoucherEditorMode;
  onChange: (mode: VoucherEditorMode) => void;
  disabled?: boolean;
}

export function VoucherModeSwitcher({
  mode,
  onChange,
  disabled = false,
}: VoucherModeSwitcherProps) {
  return (
    <div role="group" aria-label="Chế độ lập chứng từ" className="grid grid-cols-1 gap-1.5 rounded-block bg-slate-100 p-1 sm:grid-cols-2">
      {VOUCHER_EDITOR_MODES.map((item) => {
        const Icon = item.icon;
        const isActive = mode === item.value;
        return (
          <button
            key={item.value}
            type="button"
            disabled={disabled}
            aria-pressed={isActive}
            onClick={() => onChange(item.value)}
            className={cn(
              'flex min-h-11 cursor-pointer items-start gap-3 rounded-control p-2.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-50',
              isActive
                ? 'bg-white text-primary shadow-sm ring-1 ring-primary/25'
                : 'text-slate-600 hover:bg-white/60 hover:text-slate-900',
            )}
          >
            <div
              className={cn(
                'shrink-0 rounded-control p-2',
                isActive ? 'bg-primary text-white' : 'bg-slate-200/70 text-slate-600',
              )}
            >
              <Icon size={17} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold leading-tight">{item.label}</div>
              <div className="mt-0.5 text-xs leading-snug text-slate-500">
                {item.subtitle}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
