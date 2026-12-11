'use client';

import { useState } from 'react';
import { FileText, ImageOff } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getAssistantAttachmentBlob } from '@/actions/assistant';
import type { AssistantAttachment } from '@/types';

const formatSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/** Tệp có xác thực nên không trỏ thẳng vào thẻ img được: tải blob một lần, giữ URL tạm trong cache cho tới khi tải lại trang */
function useAttachmentUrl(id: string) {
  const { data } = useQuery({
    queryKey: ['assistant-attachment', id],
    queryFn: async () => URL.createObjectURL(await getAssistantAttachmentBlob(id)),
    staleTime: Infinity,
    retry: false,
  });
  return data ?? null;
}

function ImageThumb({ attachment }: { attachment: AssistantAttachment }) {
  const [broken, setBroken] = useState(false);
  const url = useAttachmentUrl(attachment.id);
  if (broken) {
    return (
      <span className="flex size-20 items-center justify-center rounded-control bg-white/20 text-white/80" title={attachment.fileName}>
        <ImageOff size={20} aria-hidden />
      </span>
    );
  }
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" title={attachment.fileName}>
      <img src={url} alt={attachment.fileName} onError={() => setBroken(true)} className="size-20 rounded-control object-cover" />
    </a>
  ) : (
    <span className="size-20 animate-pulse rounded-control bg-white/20" aria-hidden />
  );
}

function DocumentChip({ attachment }: { attachment: AssistantAttachment }) {
  const [busy, setBusy] = useState(false);
  const download = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const url = URL.createObjectURL(await getAssistantAttachmentBlob(attachment.id));
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      // tệp đã bị xóa hoặc hết hạn: không làm gì
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      onClick={() => void download()}
      className="flex max-w-full items-center gap-2 rounded-control bg-white/15 px-2.5 py-1.5 text-left text-xs text-white md:hover:bg-white/25"
    >
      <FileText size={16} className="flex-none" aria-hidden />
      <span className="min-w-0 truncate">{attachment.fileName}</span>
      <span className="flex-none tabular-nums text-white/70">{formatSize(attachment.sizeBytes)}</span>
    </button>
  );
}

/** Tệp đính kèm trong bong bóng của người dùng */
export function MessageAttachments({ attachments }: { attachments: AssistantAttachment[] }) {
  if (!attachments.length) return null;
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {attachments.map((attachment) =>
        attachment.kind === 'image' ? <ImageThumb key={attachment.id} attachment={attachment} /> : <DocumentChip key={attachment.id} attachment={attachment} />,
      )}
    </div>
  );
}
