'use client';

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useCan } from '@/hooks/use-can';
import { useMeStore } from '@/stores';
import { NativeShare } from '@/utils/native-share';
import type { ShareBatch } from '@/types';
import { MAX_STAGED } from '../composer-staged';
import { ShareTargetDrawer } from './share-target-drawer';

/** Báo số tệp app đã bỏ; rỗng nếu không bỏ tệp nào */
const skippedText = ({ tooLarge, overLimit, unreadable }: ShareBatch['skipped']): string => {
  const parts = [
    tooLarge > 0 ? `${tooLarge} tệp quá 200MB` : '',
    overLimit > 0 ? `${overLimit} tệp vượt mức ${MAX_STAGED} tệp mỗi lần` : '',
    unreadable > 0 ? `${unreadable} tệp không đọc được` : '',
  ].filter(Boolean);
  return parts.length ? `Đã bỏ qua ${parts.join(', ')}.` : '';
};

/** Theo dõi tệp app khác chia sẻ vào (app Android), gắn một lần cho khu vực đã đăng nhập */
export function ShareIntake() {
  const { can, isReady } = useCan();
  const meStatus = useMeStore((s) => s.status);
  const [batch, setBatch] = useState<ShareBatch | null>(null);
  const [closedId, setClosedId] = useState<string | null>(null);
  const handledRef = useRef<string | null>(null);
  const allowed = can('chat:read') && can('chat:create');

  useEffect(() => {
    if (!NativeShare.isSupported()) return;
    let alive = true;
    const load = () =>
      void NativeShare.getPending().then((next) => {
        if (alive && next) setBatch((current) => (current?.id === next.id ? current : next));
      });
    load();
    const unsubscribe = NativeShare.onReceived(load);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  // Trang chưa tự tải quyền thì tải ở đây để còn biết có được nhắn tin không
  useEffect(() => {
    if (batch && meStatus === 'idle') void useMeStore.getState().load();
  }, [batch, meStatus]);

  useEffect(() => {
    if (!batch || !isReady || handledRef.current === batch.id) return;
    handledRef.current = batch.id;
    if (!allowed) {
      toast.error('Bạn chưa được phép nhắn tin.');
      void NativeShare.clear(batch.id);
      return;
    }
    const notice = skippedText(batch.skipped);
    if (notice) toast.error(notice);
    if (batch.files.length === 0) void NativeShare.clear(batch.id);
  }, [batch, isReady, allowed]);

  if (!batch || !isReady || !allowed || batch.files.length === 0) return null;
  return (
    <ShareTargetDrawer
      // Lần chia sẻ mới thay lần cũ: ngăn dựng lại từ đầu
      key={batch.id}
      batch={batch}
      isOpen={closedId !== batch.id}
      onClose={() => {
        setClosedId(batch.id);
        void NativeShare.clear(batch.id);
      }}
    />
  );
}
