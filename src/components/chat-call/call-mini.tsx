import { Maximize2, Mic, MicOff, MonitorUp, PhoneOff } from 'lucide-react';
import { Avatar } from '@/components';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';
import type { CallQuality } from '@/utils/chat-call-stats';
import type { CallInfo } from '@/hooks';
import { SignalBars } from './signal-bars';

interface Props {
  call: CallInfo;
  status: string | null;
  elapsed: React.ReactNode;
  quality: CallQuality;
  micOn: boolean;
  onToggleMic: () => void;
  onHangup: () => void;
  onExpand: () => void;
  /** Có khi mình đang chia sẻ màn hình */
  onStopShare?: () => void;
}

const BTN = 'inline-flex size-11 flex-none items-center justify-center rounded-full';

/** Thanh cuộc gọi thu nhỏ: tên, thời gian, tín hiệu, tắt micro, cúp máy, mở lại toàn màn hình. Hình người kia (nếu video) nằm phía trên, do màn cha vẽ */
export function CallMini({ call, status, elapsed, quality, micOn, onToggleMic, onHangup, onExpand, onStopShare }: Props) {
  const { peer, phase } = call;
  return (
    <>
      {onStopShare && (
        <div className="flex items-center gap-2 border-b border-slate-200 py-1 pl-3 pr-2">
          <MonitorUp size={16} aria-hidden className="flex-none text-emerald-600" />
          <span className="min-w-0 flex-1 truncate text-sm">Đang chia sẻ màn hình</span>
          <button type="button" onClick={onStopShare} className="min-h-11 flex-none rounded-control px-3 text-sm font-medium text-red-600">
            Dừng chia sẻ
          </button>
        </div>
      )}
      <div className="flex items-center gap-2 p-2">
        <button type="button" onClick={onExpand} aria-label="Mở lại màn cuộc gọi" className="flex min-w-0 flex-1 items-center gap-2 rounded-control text-left">
          <Avatar src={peer.avatar ? getFileUrl(peer.avatar) : undefined} name={peer.name} size="md" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{peer.name}</span>
            <span role="status" className="flex items-center gap-1.5 text-xs text-slate-500">
              {status ?? elapsed}
              {phase === 'active' && <SignalBars quality={quality} />}
            </span>
          </span>
        </button>
        {phase === 'active' && (
          <button type="button" onClick={onToggleMic} aria-pressed={!micOn} aria-label={micOn ? 'Tắt micro' : 'Bật micro'} className={cn(BTN, micOn ? 'bg-slate-100 text-slate-700' : 'bg-slate-900 text-white')}>
            {micOn ? <Mic size={18} /> : <MicOff size={18} />}
          </button>
        )}
        <button type="button" onClick={onExpand} aria-label="Phóng to cuộc gọi" className={cn(BTN, 'bg-slate-100 text-slate-700')}>
          <Maximize2 size={18} />
        </button>
        <button type="button" onClick={onHangup} aria-label="Kết thúc cuộc gọi" className={cn(BTN, 'bg-red-600 text-white')}>
          <PhoneOff size={18} />
        </button>
      </div>
    </>
  );
}
