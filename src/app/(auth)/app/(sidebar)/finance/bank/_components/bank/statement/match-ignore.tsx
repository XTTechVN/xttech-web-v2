'use client';

import { useState } from 'react';
import { Button, DrawerSection } from '@/components-remake';
import { Input } from '@/components';

export function MatchIgnore({ pending, onIgnore }: { pending: boolean; onIgnore: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  return (
    <DrawerSection title="Không cần chứng từ cho dòng này?">
      <div className="flex flex-col gap-2 md:flex-row md:items-end">
        <Input
          label="Lý do bỏ qua"
          fullWidth
          value={reason}
          maxLength={500}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Ví dụ: ngân hàng trừ rồi hoàn lại"
        />
        <Button variant="outline" loading={pending} disabled={!reason.trim()} onClick={() => onIgnore(reason.trim())}>
          Bỏ qua dòng này
        </Button>
      </div>
    </DrawerSection>
  );
}
