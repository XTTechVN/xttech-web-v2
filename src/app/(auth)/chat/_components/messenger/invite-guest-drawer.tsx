'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Input } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onInvite: (name: string, phone: string) => Promise<void>;
  /** Có link (vừa mời hoặc vừa cấp lại) thì hiện link thay cho form */
  link: { name: string; url: string } | null;
}

const PHONE_PATTERN = /^(\+?84|0)[35789]\d{8}$/;

export function InviteGuestDrawer({ isOpen, onClose, onInvite, link }: Props) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const cleanPhone = phone.replace(/[\s.\-]/g, '');
  const ready = name.trim().length > 0 && PHONE_PATTERN.test(cleanPhone);

  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    try {
      await onInvite(name.trim(), cleanPhone);
      setName('');
      setPhone('');
    } catch {
      setError('Không mời được. Số này có thể đã được mời vào phòng.');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Không sao chép được, hãy chọn và sao chép link thủ công.');
    }
  };

  const close = () => {
    setError('');
    setCopied(false);
    onClose();
  };

  return (
    <Drawer isOpen={isOpen} onClose={close} label="Mời khách">
      <DrawerHeader compact title={link ? 'Link mời khách' : 'Mời khách'} onClose={close} />
      <DrawerBody>
        {link ? (
          <div className="flex flex-col gap-3 pt-3">
            <p className="text-sm text-slate-700">
              Gửi link này cho <strong>{link.name}</strong> qua Zalo hoặc tin nhắn riêng. Khách mở link, nhập mã OTP gửi về số điện thoại là chat được.
            </p>
            <textarea
              readOnly
              aria-label="Link mời khách"
              value={link.url}
              rows={4}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full resize-none rounded-control border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 [overflow-wrap:anywhere]"
            />
            <p className="text-xs text-slate-500">
              Link có chứa khóa đọc tin và chỉ hiện lần này (còn dùng được 7 ngày). Ai có link và nhận được mã OTP đều vào được, nên chỉ gửi riêng cho khách. Quên link thì dùng
              &quot;Cấp lại link&quot;.
            </p>
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
          </div>
        ) : (
          <form
            className="flex flex-col gap-3 pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <Input label="Tên khách" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} autoComplete="off" fullWidth />
            <Input label="Số điện thoại" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="off" fullWidth />
            {phone.length > 0 && !PHONE_PATTERN.test(cleanPhone) && <p className="text-xs text-red-600">Nhập số di động Việt Nam, ví dụ 0912345678.</p>}
            <p className="text-xs text-slate-500">Mã OTP chỉ gửi tới số này. Khách không cần tài khoản.</p>
          </form>
        )}
      </DrawerBody>
      <DrawerFooter>
        {!link && error && (
          <p role="alert" className="mb-2 text-sm text-red-600">
            {error}
          </p>
        )}
        {link ? (
          <div className="flex gap-2">
            <Button className="flex-1" icon={copied ? <Check size={16} /> : <Copy size={16} />} onClick={copy}>
              {copied ? 'Đã sao chép' : 'Sao chép link'}
            </Button>
            <Button variant="outline" onClick={close}>
              Xong
            </Button>
          </div>
        ) : (
          <Button className="w-full" disabled={!ready} loading={busy} onClick={submit}>
            Tạo link mời
          </Button>
        )}
      </DrawerFooter>
    </Drawer>
  );
}
