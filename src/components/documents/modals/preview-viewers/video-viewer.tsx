'use client';

import React, { useState } from 'react';
import { AlertCircle, Download } from 'lucide-react';

interface VideoViewerProps {
  src: string;
  mimeType?: string;
  onDownload: () => void;
}

/** Phát video trực tiếp từ URL (stream, không nạp cả tệp vào bộ nhớ). */
export function VideoViewer({ src, mimeType, onDownload }: VideoViewerProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl">
        <AlertCircle size={24} className="text-slate-400" />
        <p className="text-sm font-semibold text-white">Không phát được video</p>
        <p className="text-xs text-slate-400">
          Trình duyệt không hỗ trợ định dạng này hoặc tệp không tải được. Hãy tải xuống để xem.
        </p>
        <button
          type="button"
          onClick={onDownload}
          className="flex cursor-pointer items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm text-white"
        >
          <Download size={16} /> Tải xuống
        </button>
      </div>
    );
  }

  return (
    <video
      key={src}
      controls
      autoPlay
      playsInline
      preload="metadata"
      className="max-h-full max-w-full rounded-md bg-black"
      onError={() => setFailed(true)}
    >
      <source src={src} type={mimeType || undefined} />
    </video>
  );
}
