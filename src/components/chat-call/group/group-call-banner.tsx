'use client';

import { Phone, Video } from 'lucide-react';
import { Button } from '@/components-remake';
import type { ChatGroupCallState } from '@/types';

interface Props {
  call: NonNullable<ChatGroupCallState['call']>;
  onJoin: () => void;
}

/** Thanh dưới đầu đoạn chat khi nhóm đang có cuộc gọi mà mình chưa vào */
export function GroupCallBanner({ call, onJoin }: Props) {
  const Icon = call.video ? Video : Phone;
  return (
    <div className="flex flex-none items-center gap-2 border-b border-emerald-200 bg-emerald-50 px-3 py-1.5 md:px-4">
      <Icon size={16} className="flex-none text-emerald-700" aria-hidden />
      <p role="status" className="min-w-0 flex-1 truncate text-[13px] leading-5 text-emerald-900">
        Đang gọi nhóm{call.participantCount > 0 && ` · ${call.participantCount} người`}
      </p>
      <Button onClick={onJoin}>Tham gia</Button>
    </div>
  );
}
