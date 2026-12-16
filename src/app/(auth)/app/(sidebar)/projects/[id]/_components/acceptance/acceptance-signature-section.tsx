'use client';

import React from 'react';
import { Clock, Mail } from 'lucide-react';
import { Input } from '@/components';
import { DrawerSection } from '@/components-remake';
import { cn } from '@/utils/cn';
import type { SignatureInput } from '@/types';
import { SignatureFields } from '../shared';

export type SignMode = 'onsite' | 'link' | 'later';

const SIGN_MODE_OPTIONS: { value: SignMode; label: string; hint: string }[] = [
  { value: 'onsite', label: 'Ký tại công trình', hint: 'Khách ký ngay trên thiết bị này, biên bản hoàn tất ngay.' },
  { value: 'link', label: 'Gửi link ký online', hint: 'Gửi email cho khách ký từ xa; biên bản chờ khách ký.' },
  { value: 'later', label: 'Lưu, khách ký sau', hint: 'Tạo biên bản trước, gửi link cho khách ở lần sau.' },
];

interface AcceptanceSignatureSectionProps {
  mode: SignMode;
  onModeChange: (mode: SignMode) => void;
  recipientEmail: string;
  onRecipientEmailChange: (value: string) => void;
  onCompanySignatureChange: (signature: SignatureInput | null) => void;
  onCustomerSignatureChange: (signature: SignatureInput | null) => void;
}

export function AcceptanceSignatureSection({
  mode,
  onModeChange,
  recipientEmail,
  onRecipientEmailChange,
  onCompanySignatureChange,
  onCustomerSignatureChange,
}: AcceptanceSignatureSectionProps) {
  const activeHint = SIGN_MODE_OPTIONS.find((o) => o.value === mode)?.hint;

  return (
    <DrawerSection title="Chữ ký">
      <div className="space-y-1.5">
        <span id="sign-mode-label" className="text-xs font-semibold text-slate-700">
          Cách khách hàng ký
        </span>
        <div
          role="radiogroup"
          aria-labelledby="sign-mode-label"
          className="grid grid-cols-1 gap-0.5 rounded-control bg-slate-100 p-0.5 sm:grid-cols-3"
        >
          {SIGN_MODE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={mode === option.value}
              onClick={() => onModeChange(option.value)}
              className={cn(
                'min-h-9 cursor-pointer rounded-control px-2 text-xs font-semibold transition-colors',
                mode === option.value ? 'bg-white text-primary shadow-sm' : 'text-slate-600 hover:bg-white/60',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        {activeHint && <p className="text-xs text-slate-500">{activeHint}</p>}
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
        <SignatureFields bare title="Đại diện công ty" defaultTitle="Giám sát thi công" onChange={onCompanySignatureChange} />

        {mode === 'onsite' && (
          <SignatureFields bare title="Khách hàng" defaultTitle="Chủ nhà" onChange={onCustomerSignatureChange} />
        )}
        {mode === 'link' && (
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-800">Khách hàng</div>
            <Input
              label="Email nhận link (để trống = email khách hàng của dự án)"
              value={recipientEmail}
              onChange={(e) => onRecipientEmailChange(e.target.value)}
              fullWidth
            />
            <p className="flex items-start gap-1.5 text-xs text-slate-500">
              <Mail size={14} className="mt-px flex-none" />
              Khách mở link trong email để xem biên bản và ký xác nhận.
            </p>
          </div>
        )}
        {mode === 'later' && (
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-800">Khách hàng</div>
            <p className="flex items-start gap-1.5 rounded-control bg-slate-50 px-3 py-3 text-xs text-slate-500">
              <Clock size={14} className="mt-px flex-none" />
              Chưa cần chữ ký khách. Biên bản được lưu ở trạng thái chờ khách ký, gửi link sau trong tab Nghiệm thu.
            </p>
          </div>
        )}
      </div>
    </DrawerSection>
  );
}
