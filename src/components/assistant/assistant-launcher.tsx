'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { ASSISTANT_NAME } from '@/config/assistant';
import { useAssistantStatus } from '@/hooks/use-assistant-status';
import type { AssistantStatus } from '@/types';
import { ApexMark } from './apex-mark';

// Chỉ nạp cửa sổ chat (kèm bộ dựng markdown) khi người dùng mở lần đầu
const AssistantDrawer = dynamic(() => import('./assistant-drawer').then((m) => m.AssistantDrawer), { ssr: false });

interface Props {
  status: AssistantStatus;
  userKey: string;
  onOpen: () => void;
}

function AssistantWidget({ status, userKey, onOpen }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {/* Nút trên thanh đầu trang, cạnh "Hỗ trợ" (không nổi trên nội dung nên không tranh góc với chat nhanh) */}
      <button
        type="button"
        aria-label={`Mở ${ASSISTANT_NAME}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title={ASSISTANT_NAME}
        data-tour-group="assistant"
        onClick={() => {
          setLoaded(true);
          setIsOpen(true);
          onOpen();
        }}
        className="group flex size-9 flex-none cursor-pointer items-center justify-center rounded-control transition hover:bg-primary/5 active:bg-primary/10 print:hidden"
      >
        <ApexMark ring={false} />
      </button>
      {loaded && (
        <AssistantDrawer isOpen={isOpen} onOpen={() => setIsOpen(true)} onClose={() => setIsOpen(false)} status={status} userKey={userKey} />
      )}
    </>
  );
}

/** Ẩn hoàn toàn khi thiếu quyền `assistant:use`, doanh nghiệp chưa bật hoặc không gọi được trạng thái */
export function AssistantLauncher() {
  const { status, userKey, refetch } = useAssistantStatus();
  if (!status) return null;
  // Đổi tài khoản hoặc doanh nghiệp thì dựng lại từ đầu
  return <AssistantWidget key={userKey} status={status} userKey={userKey} onOpen={() => void refetch()} />;
}
