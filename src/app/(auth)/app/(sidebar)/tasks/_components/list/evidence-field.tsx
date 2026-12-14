'use client';

import { useRef, useState } from 'react';
import { Image as AntdImage, Modal } from 'antd';
import { Camera, Loader2, Play, X } from 'lucide-react';
import { uploadStaffTaskEvidence } from '@/actions';
import { Button } from '@/components-remake';
import { BASE_MINIO_URL } from '@/config';
import type { EvidenceMediaItem } from '@/types';
import { showErrorToast } from '@/utils';
import toast from 'react-hot-toast';

/** Số tệp tối đa gửi kèm trong một lần xác nhận hoàn thành (khớp trần của backend) */
export const MAX_EVIDENCE_FILES = 10;

const mediaUrl = (url: string): string => (url.startsWith('http') ? url : `${BASE_MINIO_URL}/${url.replace(/^\//, '')}`);

interface FieldProps {
  value: EvidenceMediaItem[];
  onChange: (next: EvidenceMediaItem[]) => void;
  /** Báo cho form cha biết đang có tệp tải lên để khóa nút xác nhận */
  onBusyChange?: (busy: boolean) => void;
  /** Tổng số tệp tối đa trong danh sách */
  max?: number;
}

/** Ô chọn / chụp ảnh, video chứng thực (tùy chọn): tải từng tệp song song, có xem trước và xóa */
export function EvidenceField({ value, onChange, onBusyChange, max = MAX_EVIDENCE_FILES }: FieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const remaining = max - value.length;

  const handleFiles = async (list: FileList | null) => {
    const files = list ? Array.from(list) : [];
    if (inputRef.current) inputRef.current.value = '';
    if (files.length === 0) return;
    if (files.length > remaining) {
      toast.error(`Chỉ đính kèm tối đa ${max} tệp (còn thêm được ${remaining} tệp)`);
      return;
    }
    setUploading(true);
    onBusyChange?.(true);
    try {
      const results = await Promise.allSettled(files.map((file) => uploadStaffTaskEvidence(file)));
      const done: EvidenceMediaItem[] = [];
      let failed: unknown = null;
      for (const r of results) {
        if (r.status === 'fulfilled') done.push(r.value);
        else failed = r.reason;
      }
      if (done.length > 0) onChange([...value, ...done]);
      if (failed) showErrorToast(failed, 'Không tải được một số tệp lên');
    } finally {
      setUploading(false);
      onBusyChange?.(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-700">
          Ảnh / video chứng thực <span className="font-normal text-slate-400">(không bắt buộc)</span>
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/*"
          capture="environment"
          multiple
          hidden
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <Button
          variant="outline"
          icon={<Camera size={16} />}
          loading={uploading}
          disabled={remaining <= 0}
          onClick={() => inputRef.current?.click()}
        >
          Chụp / chọn
        </Button>
      </div>
      {value.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {value.map((m, i) => (
            <li key={`${m.url}-${i}`} className="relative aspect-square overflow-hidden rounded-control border border-slate-200 bg-slate-100">
              {m.type === 'video' ? (
                <>
                  <video src={`${mediaUrl(m.url)}#t=0.1`} preload="metadata" muted playsInline className="size-full object-cover" />
                  <span className="absolute bottom-1 left-1 rounded bg-slate-900/70 px-1.5 py-0.5 text-xs text-white">Video</span>
                </>
              ) : (
                <img src={mediaUrl(m.url)} alt={m.name ?? 'Ảnh chứng thực'} className="size-full object-cover" />
              )}
              <button
                type="button"
                aria-label={`Xóa tệp ${m.name ?? i + 1}`}
                disabled={uploading}
                onClick={() => onChange(value.filter((_, idx) => idx !== i))}
                className="absolute right-0.5 top-0.5 flex size-9 cursor-pointer items-center justify-center rounded-full bg-slate-900/70 text-white active:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50 md:hover:bg-slate-900"
              >
                <X size={14} />
              </button>
            </li>
          ))}
          {uploading && (
            <li className="flex aspect-square items-center justify-center rounded-control border border-dashed border-slate-300 text-slate-400">
              <Loader2 size={18} className="animate-spin" />
            </li>
          )}
        </ul>
      ) : (
        <p className="text-xs text-slate-500">
          {uploading ? 'Đang tải tệp lên...' : `Chưa có tệp nào. Tối đa ${max} tệp.`}
        </p>
      )}
    </div>
  );
}

/** Xem lại ảnh / video chứng thực (chỉ đọc): ảnh dùng Antd Image.PreviewGroup, video mở modal xem trước */
export function EvidenceViewer({ items }: { items: EvidenceMediaItem[] }) {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  return (
    <>
      <AntdImage.PreviewGroup>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {items.map((m, i) => {
            const url = mediaUrl(m.url);
            return (
              <li
                key={`${m.url}-${i}`}
                className="aspect-square overflow-hidden rounded-control border border-slate-200 bg-slate-100 [&_.ant-image]:block [&_.ant-image]:size-full"
              >
                {m.type === 'video' ? (
                  <button
                    type="button"
                    onClick={() => setVideoUrl(url)}
                    aria-label={`Xem video ${m.name ?? i + 1}`}
                    className="group relative flex size-full cursor-pointer items-center justify-center bg-slate-900 text-white"
                  >
                    <video
                      src={`${url}#t=0.1`}
                      preload="metadata"
                      muted
                      playsInline
                      className="size-full object-cover opacity-75"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/10">
                      <Play size={22} className="fill-white text-white drop-shadow" />
                    </span>
                  </button>
                ) : (
                  <AntdImage
                    src={url}
                    alt={m.name ?? 'Ảnh chứng thực'}
                    className="!h-full !w-full object-cover"
                  />
                )}
              </li>
            );
          })}
        </ul>
      </AntdImage.PreviewGroup>

      <Modal
        open={!!videoUrl}
        onCancel={() => setVideoUrl(null)}
        footer={null}
        destroyOnHidden
        centered
        width={720}
        title="Video chứng thực"
      >
        {videoUrl && (
          <video
            src={videoUrl}
            controls
            autoPlay
            playsInline
            className="max-h-[70vh] w-full rounded-control bg-black object-contain"
          >
            Trình duyệt của bạn không hỗ trợ phát video.
          </video>
        )}
      </Modal>
    </>
  );
}
