'use client';

import { useEffect, useRef } from 'react';
import { Users } from 'lucide-react';
import { Button } from '@/components-remake';
import { startRingtone, stopRingtone } from '@/utils/chat-ringtone';

export interface IncomingGroupCall {
  conversationId: number;
  callId: string;
  video: boolean;
  fromName: string;
  conversationName: string;
}

interface Props {
  call: IncomingGroupCall;
  onJoin: () => void;
  onDismiss: () => void;
}

const RING_MS = 45_000;

/** Thông báo có cuộc gọi nhóm: đổ chuông tối đa 45 giây, không che màn đang làm việc */
export function GroupCallIncoming({ call, onJoin, onDismiss }: Props) {
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });
  useEffect(() => {
    startRingtone();
    const timer = setTimeout(() => dismiss.current(), RING_MS);
    return () => {
      clearTimeout(timer);
      stopRingtone();
    };
  }, [call.callId]);

  return (
    <div
      role="alertdialog"
      aria-label={`Cuộc gọi nhóm ${call.conversationName}`}
      className="fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[305] mx-auto max-w-sm rounded-block bg-white p-3 font-body text-slate-900 shadow-xl ring-1 ring-slate-300"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 flex-none items-center justify-center rounded-full bg-primary/10 text-primary">
          <Users size={22} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{call.conversationName}</p>
          <p className="truncate text-xs text-slate-600">
            {call.fromName} đang gọi nhóm {call.video ? 'video' : 'thoại'}
          </p>
        </div>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" onClick={onDismiss}>
          Bỏ qua
        </Button>
        <Button onClick={onJoin}>Tham gia</Button>
      </div>
    </div>
  );
}
