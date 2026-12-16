'use client';

import React from 'react';
import { Play } from 'lucide-react';
import { Image as AntdImage } from 'antd';
import { BASE_MINIO_URL } from '@/config';
import type { EvidenceMediaItem } from '@/types';

const mediaUrl = (url: string): string =>
  url.startsWith('http') ? url : `${BASE_MINIO_URL}/${url.replace(/^\//, '')}`;

const isVideoUrl = (url: string, type?: string): boolean => {
  if (type === 'video') return true;
  const cleanUrl = url.split('?')[0].toLowerCase();
  return ['.mp4', '.webm', '.mov', '.avi'].some((ext) => cleanUrl.endsWith(ext));
};

interface AcceptanceEvidenceProps {
  photos: EvidenceMediaItem[];
  onPlayVideo: (url: string) => void;
}

/** Dải ảnh / video nghiệm thu: ảnh bấm để phóng to (có lật qua lại), video bấm để phát. */
export function AcceptanceEvidence({ photos, onPlayVideo }: AcceptanceEvidenceProps) {
  if (photos.length === 0) {
    return <p className="text-xs text-slate-400">Không có ảnh / video.</p>;
  }
  return (
    <AntdImage.PreviewGroup>
      <div className="flex flex-wrap gap-2">
        {photos.map((photo, index) => {
          const url = mediaUrl(photo.url);
          if (isVideoUrl(photo.url, photo.type)) {
            return (
              <button
                key={photo.url || index}
                type="button"
                onClick={() => onPlayVideo(url)}
                title={photo.name ?? 'Xem video nghiệm thu'}
                aria-label={`Phát video ${photo.name ?? index + 1}`}
                className="group relative h-14 w-14 cursor-pointer overflow-hidden rounded-control border border-slate-200 bg-slate-900 transition hover:border-primary"
              >
                <video src={url} preload="metadata" muted className="h-full w-full object-cover opacity-70" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/10">
                  <Play size={16} className="fill-white text-white drop-shadow" />
                </span>
              </button>
            );
          }
          return (
            <div
              key={photo.url || index}
              className="h-14 w-14 overflow-hidden rounded-control border border-slate-200 [&_.ant-image]:h-full [&_.ant-image]:w-full"
            >
              <AntdImage
                src={url}
                alt={photo.name ?? 'Ảnh nghiệm thu'}
                width={56}
                height={56}
                className="!h-full !w-full object-cover"
              />
            </div>
          );
        })}
      </div>
    </AntdImage.PreviewGroup>
  );
}
