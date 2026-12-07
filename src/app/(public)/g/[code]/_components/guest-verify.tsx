'use client';

import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Button, CodeInput } from '@/components-remake';
import { guestErrorCode } from '@/actions/chat/guest';
import type { GuestInviteView } from '@/types';

interface Props {
  invite: GuestInviteView;
  /** Link có phần bí mật sau dấu #; thiếu thì không đọc được tin dù có OTP */
  hasSecret: boolean;
  onSendOtp: () => Promise<void>;
  onVerify: (otp: string) => Promise<void>;
}

const MESSAGES: Record<string, string> = {
  OTP_INVALID: 'Mã không đúng.',
  OTP_EXPIRED: 'Mã đã hết hạn, hãy gửi mã mới.',
  OTP_LOCKED: 'Nhập sai quá nhiều lần, hãy thử lại sau 15 phút.',
  OTP_COOLDOWN: 'Vui lòng chờ một phút trước khi gửi lại mã.',
  TOO_MANY_REQUESTS: 'Đã gửi quá nhiều mã, hãy thử lại sau.',
  OTP_DELIVERY_FAILED: 'Chưa gửi được mã. Thử lại sau.',
  SMS_NOT_CONFIGURED: 'Chưa gửi được mã. Thử lại sau.',
};

export function GuestVerify({ invite, hasSecret, onSendOtp, onVerify }: Props) {
  const [sent, setSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const fail = (e: unknown) => setError(e instanceof Error && e.message === 'NO_SECRET' ? '' : (MESSAGES[guestErrorCode(e)] ?? 'Có lỗi, thử lại sau.'));

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      await onSendOtp();
      setSent(true);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (otp.length !== 6 || busy) return;
    setBusy(true);
    setError('');
    try {
      await onVerify(otp);
    } catch (e) {
      fail(e);
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-5">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <KeyRound size={22} aria-hidden />
        </span>
        <h1 className="text-lg font-semibold text-slate-900">{invite.roomName || 'Phòng chat'}</h1>
        <p className="text-sm text-slate-600">
          Xin chào <strong>{invite.displayName}</strong>. Bạn được mời trao đổi trong phòng này. Tin nhắn được mã hóa, chỉ người trong phòng đọc được.
        </p>
      </div>
      {!hasSecret && (
        <p role="alert" className="rounded-control bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Link thiếu phần khóa đọc tin (sau dấu #). Hãy mở đúng link người mời gửi, hoặc nhờ họ cấp lại link.
        </p>
      )}
      {sent ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void verify();
          }}
        >
          <p className="text-sm text-slate-700">
            Nhập mã 6 số gửi tới số <span className="font-medium tabular-nums">{invite.phoneMasked}</span>.
          </p>
          <CodeInput value={otp} onChange={setOtp} disabled={busy} label="Mã xác thực 6 số" autoComplete="one-time-code" />
          <Button type="submit" className="w-full" disabled={otp.length !== 6 || !hasSecret} loading={busy}>
            Vào phòng
          </Button>
          <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={send}>
            Gửi lại mã
          </Button>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-slate-700">
            Để vào phòng, hãy xác nhận số điện thoại <span className="font-medium tabular-nums">{invite.phoneMasked}</span>. Chúng tôi chỉ dùng số này để gửi mã xác thực.
          </p>
          <Button className="w-full" disabled={!hasSecret} loading={busy} onClick={send}>
            Gửi mã OTP
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-center text-sm text-red-600">
          {error}
        </p>
      )}
    </main>
  );
}
