'use client';

import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, Play, X } from 'lucide-react';
import { uploadProgressEvidence } from '@/actions';
import { Button } from '@/components';
import { BASE_MINIO_URL } from '@/config';
import { showErrorToast } from '@/utils';
import type { EvidenceMediaItem } from '@/types';

interface EvidenceUploaderProps {
  projectId: number;
  value: EvidenceMediaItem[];
  onChange: (next: EvidenceMediaItem[]) => void;
  label?: string;
  required?: boolean;
}

const mediaUrl = (url: string): string =>
  url.startsWith('http') ? url : `${BASE_MINIO_URL}/${url.replace(/^\//, '')}`;

/** Chọn / chụp ảnh-video minh chứng, tải lên kho và trả về danh sách đường dẫn. */
export function EvidenceUploader({ projectId, value, onChange, label, required }: EvidenceUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    try {
      const results = await Promise.all(
        Array.from(files).map((file) => uploadProgressEvidence(projectId, file)),
      );
      onChange([...value, ...results.map((r) => ({ url: r.url, name: r.name, type: r.type }))]);
    } catch (error) {
      showErrorToast(error, 'Lỗi khi tải tệp lên');
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700">
          {label ?? 'Ảnh / video thực tế'}
          {required && <span className="text-red-500"> *</span>}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          hidden
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <Button
          size="xs"
          variant="outline"
          loading={isUploading}
          leftIcon={<Camera size={12} />}
          onClick={() => inputRef.current?.click()}
        >
          Chụp / chọn ảnh, video
        </Button>
      </div>
      {value.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {value.map((media, index) => (
            <div key={`${media.url}-${index}`} className="relative">
              {media.type === 'video' ? (
                <div className="relative h-20 w-20 overflow-hidden rounded-control border border-slate-200 bg-slate-900">
                  <video
                    src={mediaUrl(media.url)}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover opacity-80"
                  />
                  <span className="absolute bottom-0.5 left-0.5 flex items-center gap-0.5 rounded bg-black/60 px-1 text-xs font-semibold text-white">
                    <Play size={9} fill="currentColor" />
                    Video
                  </span>
                </div>
              ) : (
                <img
                  src={mediaUrl(media.url)}
                  alt={media.name ?? 'Minh chứng'}
                  className="h-20 w-20 rounded-control border border-slate-200 object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => onChange(value.filter((_, i) => i !== index))}
                className="absolute -right-2 -top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-red-500 text-white shadow-sm hover:bg-red-600"
                aria-label="Xóa tệp"
                title="Xóa tệp"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-control bg-slate-50 px-3 py-3 text-xs text-slate-500">
          <ImagePlus size={16} className="flex-none text-slate-400" />
          Chụp hoặc chọn ảnh, video nghiệm thu
        </div>
      )}
    </div>
  );
}
