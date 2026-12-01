'use client';

import React, { useRef } from 'react';
import { Camera, ExternalLink, FileText, Trash2, Upload } from 'lucide-react';
import { Button, IconAction } from '@/components-remake';
import type { VoucherAttachment } from '@/types';
import { getFileUrl } from '@/utils/string';

export interface VoucherAttachmentsTabProps {
  existingAttachments: VoucherAttachment[];
  pendingFiles: File[];
  onAddFiles: (files: File[]) => void;
  onRemovePendingFile: (index: number) => void;
  onRemoveExistingAttachment: (index: number) => void;
  disabled?: boolean;
  compact?: boolean;
}

const formatBytes = (bytes?: number | null): string => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export function VoucherAttachmentsTab({
  existingAttachments,
  pendingFiles,
  onAddFiles,
  onRemovePendingFile,
  onRemoveExistingAttachment,
  disabled = false,
  compact = false,
}: VoucherAttachmentsTabProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    if (selected.length > 0) {
      onAddFiles(selected);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,application/pdf,.xml,.xlsx"
        onChange={handleFilePick}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFilePick}
        className="hidden"
      />

      <div
        className={
          compact
            ? 'flex flex-wrap items-center justify-between gap-2 rounded-block border border-dashed border-slate-300 bg-slate-50 p-3'
            : 'flex flex-col items-center justify-between gap-3 rounded-block border-2 border-dashed border-slate-300 bg-slate-50 p-4 sm:flex-row'
        }
      >
        <div className="text-xs text-slate-600">
          <div className="font-semibold text-slate-800">
            Ảnh hóa đơn, phiếu giao hàng, biên bản nghiệm thu
          </div>
          <div className="text-slate-500">
            Hỗ trợ ảnh chụp điện thoại, PDF, XML hóa đơn (tối đa 10MB/tệp).
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            disabled={disabled}
            icon={<Camera size={16} />}
            onClick={() => cameraInputRef.current?.click()}
          >
            Chụp ảnh
          </Button>
          <Button
            disabled={disabled}
            icon={<Upload size={16} />}
            onClick={() => fileInputRef.current?.click()}
          >
            Chọn tệp
          </Button>
        </div>
      </div>

      {(existingAttachments.length > 0 || pendingFiles.length > 0) && (
        <div className="space-y-1.5">
          {existingAttachments.map((att, idx) => (
            <div
              key={`${att.fileUrl}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-control border border-slate-200 bg-white px-3 py-1 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText size={15} className="text-primary shrink-0" />
                <span className="truncate font-medium text-slate-800">{att.fileName}</span>
                {att.fileSize ? (
                  <span className="text-slate-500 shrink-0">
                    ({formatBytes(att.fileSize)})
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={getFileUrl(att.fileUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex size-11 items-center justify-center rounded-full text-primary hover:bg-primary/10 md:size-9"
                  title="Xem chứng từ"
                  aria-label="Xem chứng từ"
                >
                  <ExternalLink size={14} />
                </a>
                {!disabled && (
                  <IconAction label="Gỡ tệp" danger onClick={() => onRemoveExistingAttachment(idx)}>
                    <Trash2 size={14} />
                  </IconAction>
                )}
              </div>
            </div>
          ))}

          {pendingFiles.map((file, idx) => (
            <div
              key={`${file.name}-${file.size}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-control border border-emerald-200 bg-emerald-50/50 px-3 py-1 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Upload size={14} className="text-emerald-600 shrink-0" />
                <span className="truncate font-medium text-emerald-900">{file.name}</span>
                <span className="text-emerald-700 shrink-0">
                  Chờ tải lên ({formatBytes(file.size)})
                </span>
              </div>
              {!disabled && (
                <IconAction label="Bỏ tệp này" danger onClick={() => onRemovePendingFile(idx)}>
                  <Trash2 size={14} />
                </IconAction>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
