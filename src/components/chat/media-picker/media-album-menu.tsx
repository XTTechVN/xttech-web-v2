'use client';

import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { MediaAlbums } from '@/types';
import { ALBUM_ALL, ALBUM_VIDEOS } from './use-media-library';

interface Props {
  albums: MediaAlbums | null;
  value: string;
  onChoose: (id: string) => void;
}

/** Danh sách album thay cho lưới khi bấm tên album: Tất cả, Video, rồi từng album của máy */
export function MediaAlbumMenu({ albums, value, onChoose }: Props) {
  const rows = [
    { id: ALBUM_ALL, name: 'Tất cả', count: albums?.total },
    { id: ALBUM_VIDEOS, name: 'Video', count: albums?.videos },
    ...(albums?.albums ?? []),
  ];
  return (
    <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1">
      {rows.map((row) => (
        <li key={row.id}>
          <button
            type="button"
            onClick={() => onChoose(row.id)}
            className={cn('flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left active:bg-slate-100 md:hover:bg-slate-50', row.id === value && 'font-medium text-primary')}
          >
            <span className="min-w-0 flex-1 truncate">{row.name}</span>
            {row.count !== undefined && <span className="flex-none text-sm tabular-nums text-slate-500">{row.count}</span>}
            {row.id === value && <Check size={18} className="flex-none" />}
          </button>
        </li>
      ))}
    </ul>
  );
}
