'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Paperclip } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { createDocumentVersion } from '@/actions';
import { Button, Tag } from '@/components-remake';
import { Input, Textarea } from '@/components';
import type { DocumentVersion } from '@/types';
import { formatBytes, showErrorToast } from '@/utils';
import { day } from './doc-info';

const MAX_MB = 50;

interface Props {
  documentId: number;
  versions: DocumentVersion[];
  /** Được tải lên phiên bản mới (người tạo hoặc người có quyền sửa) */
  canUpload: boolean;
  onChanged: () => void;
}

// Lịch sử phiên bản (kèm ghi chú thay đổi) và form tải lên phiên bản mới: số hiệu tùy chọn, ghi chú, tệp tối đa 50MB
export function DocVersions({ documentId, versions, canUpload, onChanged }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [number, setNumber] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const upload = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('file', file!);
      if (number.trim()) fd.append('version_number', number.trim());
      if (note.trim()) fd.append('change_summary', note.trim());
      return createDocumentVersion(documentId, fd);
    },
    onSuccess: () => {
      setFile(null);
      setNumber('');
      setNote('');
      toast.success('Đã tải lên phiên bản mới');
      onChanged();
    },
    onError: (e) => showErrorToast(e, 'Không thể tải lên phiên bản mới'),
  });

  const pick = (f?: File) => {
    if (!f) return;
    if (f.size > MAX_MB * 1024 * 1024) {
      setFile(null);
      setError(`Tệp lớn hơn ${MAX_MB}MB, vui lòng chọn tệp nhỏ hơn.`);
      return;
    }
    setError('');
    setFile(f);
  };

  return (
    <>
      {versions.length > 0 && (
        <section aria-label="Phiên bản">
          <h2 className="mb-2 text-sm font-semibold">Phiên bản ({versions.length})</h2>
          <ul className="divide-y divide-slate-200 rounded-block border border-slate-200/80 bg-white text-sm">
            {versions.map((x) => (
              <li key={x.id} className="flex flex-col gap-0.5 px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium tabular-nums">v{x.versionNumber}</span> · {x.fileName}
                  </span>
                  {x.isCurrent ? <Tag tone="green">Hiện hành</Tag> : <span className="flex-none text-xs text-slate-500">{day(x.createdAt)}</span>}
                </div>
                <span className="text-xs text-slate-500">{formatBytes(x.fileSize)}</span>
                {x.changeSummary && <span className="text-xs text-slate-600 [overflow-wrap:anywhere]">{x.changeSummary}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {canUpload && (
        <div className="flex flex-col gap-2">
          <label htmlFor="dv-file" className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-primary">
            <Paperclip size={16} className="flex-none" aria-hidden="true" />
            <span className="min-w-0 truncate">{file ? file.name : `Tải lên phiên bản mới (tối đa ${MAX_MB}MB)`}</span>
          </label>
          <input id="dv-file" type="file" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          {file && (
            <>
              <Input
                label="Số hiệu phiên bản (để trống thì tự tăng)"
                fullWidth
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="Ví dụ: 1.1, 2.0"
              />
              <Textarea rows={2} fullWidth value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú thay đổi của phiên bản" />
              <Button variant="outline" loading={upload.isPending} onClick={() => upload.mutate()}>
                Lưu phiên bản
              </Button>
            </>
          )}
        </div>
      )}
    </>
  );
}
