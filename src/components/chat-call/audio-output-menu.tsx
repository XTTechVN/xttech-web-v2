'use client';

import { Bluetooth, Check, Headphones, Volume1, Volume2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { AudioOutputKind } from '@/types';
import type { AudioChoice } from './use-audio-output';

/** Biểu tượng theo loại thiết bị phát */
export function AudioOutputIcon({ kind, size = 24 }: { kind: AudioOutputKind; size?: number }) {
  if (kind === 'bluetooth') return <Bluetooth size={size} />;
  if (kind === 'wired') return <Headphones size={size} />;
  if (kind === 'earpiece') return <Volume1 size={size} />;
  return <Volume2 size={size} />;
}

interface Props {
  choices: AudioChoice[];
  onChoose: (id: string) => void;
  onClose: () => void;
}

/** Danh sách thiết bị phát tiếng (loa ngoài, loa trong, tai nghe…) nổi phía trên nút loa; bấm ra ngoài để đóng */
export function AudioOutputMenu({ choices, onChoose, onClose }: Props) {
  return (
    <>
      <button type="button" aria-label="Đóng danh sách thiết bị" tabIndex={-1} onClick={onClose} className="fixed inset-0 z-10 cursor-default" />
      <ul
        role="menu"
        aria-label="Thiết bị phát tiếng"
        className="absolute bottom-full left-1/2 z-20 mb-3 w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 overflow-hidden rounded-block bg-white py-1 text-left text-slate-900 shadow-xl ring-1 ring-slate-300"
      >
        {choices.map((c) => (
          <li key={c.id} role="none">
            <button
              type="button"
              role="menuitemradio"
              aria-checked={c.selected}
              onClick={() => {
                onChoose(c.id);
                onClose();
              }}
              className={cn('flex min-h-12 w-full items-center gap-3 px-4 text-sm active:bg-slate-100', c.selected && 'font-semibold text-primary')}
            >
              <AudioOutputIcon kind={c.kind} size={20} />
              <span className="min-w-0 flex-1 truncate">{c.label}</span>
              {c.selected && <Check size={18} aria-hidden />}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
