'use client';

import React, { useState } from 'react';
import { Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { setAcceptanceRevenueSkip } from '@/actions';
import type { SourceQueueItem } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';

interface AcceptanceSkipDrawerProps {
  item: SourceQueueItem | null;
  onClose: () => void;
  onSkipped: () => Promise<void>;
}

function SkipForm({ item, onClose, onSkipped }: AcceptanceSkipDrawerProps & { item: SourceQueueItem }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setAcceptanceRevenueSkip(item.sourceId, reason.trim());
      showSuccessToast(`Đã bỏ qua ${item.sourceCode}`);
      onClose();
      await onSkipped();
    } catch (err) {
      showErrorToast(err, 'Không thể bỏ qua biên bản');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            Dùng khi doanh thu của biên bản này đã được ghi bằng chứng từ lập tay. Biên bản sẽ rời hàng chờ, có thể bỏ
            đánh dấu sau.
          </p>
          <Textarea
            label="Lý do *"
            rows={3}
            maxLength={500}
            placeholder="Ví dụ: đã ghi doanh thu bằng phiếu tổng hợp số..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            fullWidth
          />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button type="submit" loading={saving} disabled={!reason.trim()}>
            Bỏ qua, đã ghi tay
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

export function AcceptanceSkipDrawer({ item, onClose, onSkipped }: AcceptanceSkipDrawerProps) {
  return (
    <Drawer isOpen={Boolean(item)} onClose={onClose} label="Bỏ qua biên bản nghiệm thu" width={420}>
      <DrawerHeader
        title="Bỏ qua, đã ghi tay"
        description={item ? `${item.sourceCode} • ${item.title}` : undefined}
        onClose={onClose}
      />
      {item && <SkipForm key={item.sourceId} item={item} onClose={onClose} onSkipped={onSkipped} />}
    </Drawer>
  );
}
