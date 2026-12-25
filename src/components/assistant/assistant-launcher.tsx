'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import { ASSISTANT_NAME } from '@/config/assistant';
import { useAssistantStatus } from '@/hooks/use-assistant-status';
import { useStudioBridge } from '@/stores/useStudioBridge';
import type { AssistantStatus } from '@/types';
import { cn } from '@/utils/cn';
import { ApexMark } from './apex-mark';

// Chỉ nạp cửa sổ chat (kèm bộ dựng markdown) khi người dùng mở lần đầu
const AssistantDrawer = dynamic(() => import('./assistant-drawer').then((m) => m.AssistantDrawer), { ssr: false });

interface Props {
  status: AssistantStatus;
  userKey: string;
  onOpen: () => void;
  navSlot?: HTMLElement | null;
}

function AssistantWidget({ status, userKey, onOpen, navSlot }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Nút "Hỏi APEX" trong Studio cũng nạp cửa sổ chat (cùng cuộc trò chuyện)
  const studioPanel = useStudioBridge((s) => s.panelOpen);
  if (studioPanel && !loaded) setLoaded(true);

  const inNav = navSlot !== undefined;
  const trigger = (
    <button
      type="button"
      aria-label={`Mở ${ASSISTANT_NAME}`}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      title={ASSISTANT_NAME}
      data-tour-group="assistant"
      data-apex
      onClick={() => {
        setLoaded(true);
        setIsOpen(true);
        onOpen();
      }}
      className={cn(
        'group flex cursor-pointer items-center justify-center transition print:hidden',
        inNav
          ? 'absolute -top-4 left-1/2 size-16 -translate-x-1/2 rounded-full bg-white shadow-[0_2px_10px_rgb(4_88_99/0.25)] active:scale-92'
          : 'size-9 flex-none rounded-control hover:bg-primary/5 active:bg-primary/10',
      )}
    >
      {inNav ? (
        <>
          <span aria-hidden className="dock-glow pointer-events-none absolute inset-0 rounded-full" />
          <span className="relative transition-[rotate] duration-300 group-active:rotate-90">
            <ApexMark size="lg" />
          </span>
        </>
      ) : (
        <ApexMark ring={false} />
      )}
    </button>
  );

  return (
    <>
      {/* Máy tính: nút trên thanh đầu cạnh "Hỗ trợ". Điện thoại có thanh dưới: gắn vào giữa thanh */}
      {inNav ? navSlot && createPortal(trigger, navSlot) : trigger}
      {loaded && (
        <AssistantDrawer isOpen={isOpen} onOpen={() => setIsOpen(true)} onClose={() => setIsOpen(false)} status={status} userKey={userKey} />
      )}
    </>
  );
}

/** Ẩn hoàn toàn khi thiếu quyền `assistant:use`, doanh nghiệp chưa bật hoặc không gọi được trạng thái */
export function AssistantLauncher({ navSlot }: { navSlot?: HTMLElement | null }) {
  const { status, userKey, refetch } = useAssistantStatus();
  if (!status) return null;
  // Đổi tài khoản hoặc doanh nghiệp thì dựng lại từ đầu
  return <AssistantWidget key={userKey} status={status} userKey={userKey} onOpen={() => void refetch()} navSlot={navSlot} />;
}
