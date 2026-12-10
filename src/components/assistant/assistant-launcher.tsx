'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Sparkles } from 'lucide-react';
import { ASSISTANT_NAME } from '@/config/assistant';
import { useAssistantStatus } from '@/hooks/use-assistant-status';
import type { AssistantStatus } from '@/types';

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
      {!isOpen && (
        // Điện thoại: nằm trên thanh đầu trang (không che nút trong nội dung); từ 768px: nút nổi góc dưới phải
        <button
          type="button"
          aria-label={`Mở ${ASSISTANT_NAME}`}
          title={ASSISTANT_NAME}
          onClick={() => {
            setLoaded(true);
            setIsOpen(true);
            onOpen();
          }}
          className="fixed right-2 top-0.5 z-20 flex size-11 cursor-pointer items-center justify-center rounded-full text-primary transition active:scale-95 active:bg-primary/10 md:bottom-4 md:right-4 md:top-auto md:bg-primary md:text-white md:shadow-lg md:active:bg-primary/90 md:hover:bg-primary/90 print:hidden"
        >
          <Sparkles size={20} />
        </button>
      )}
      {loaded && <AssistantDrawer isOpen={isOpen} onClose={() => setIsOpen(false)} status={status} userKey={userKey} />}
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
