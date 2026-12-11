'use client';

import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Drawer, DrawerHeader } from '@/components-remake';
import { decryptFile } from '@/utils/chat-crypto';
import { previewKindOf } from '@/utils/chat-file';
import { downloadOrShareBlob } from '@/utils/file';
import type { AttachmentRef } from './use-attachment-url';

// Bộ xem trước dùng chung với trang Tài liệu; tải khi cần để khung chat không phải kéo thư viện Word/Excel/PDF
const WordViewer = dynamic(() => import('@/components/documents/modals/preview-viewers/word-viewer').then((m) => m.WordViewer), { ssr: false });
const ExcelViewer = dynamic(() => import('@/components/documents/modals/preview-viewers/excel-viewer').then((m) => m.ExcelViewer), { ssr: false });
const PdfViewer = dynamic(() => import('@/components/documents/modals/preview-viewers/pdf-viewer').then((m) => m.PdfViewer), { ssr: false });

interface Props extends AttachmentRef {
  isOpen: boolean;
  onClose: () => void;
}

/** Xem trước tệp Word, Excel, PDF của tin nhắn: giải mã ở máy rồi hiện trong ngăn kéo rộng, tải về sau cũng được */
export function FilePreviewDrawer({ attachmentId, file, load, isOpen, onClose }: Props) {
  const kind = previewKindOf(file.name, file.mime);
  const { data: buffer, isLoading, error } = useQuery({
    queryKey: ['chat', 'file-preview', attachmentId],
    queryFn: async () => decryptFile(await load(attachmentId), file.key, file.iv),
    enabled: isOpen,
    staleTime: Infinity,
    gcTime: 60_000,
  });
  const mime = file.mime || 'application/octet-stream';
  const onDownload = () => void downloadOrShareBlob(new Blob([buffer ?? new ArrayBuffer(0)], { type: mime }), file.name, mime);
  const message = error ? 'Không mở được tệp để xem trước.' : null;

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={`Xem trước ${file.name}`} width={920}>
      <DrawerHeader compact title={file.name} onClose={onClose} />
      <div className="flex min-h-0 flex-1 flex-col bg-slate-950 text-white">
        {kind === 'word' && <WordViewer buffer={buffer ?? null} isLoading={isLoading} error={message} onDownload={onDownload} />}
        {kind === 'excel' && <ExcelViewer buffer={buffer ?? null} isLoading={isLoading} error={message} onDownload={onDownload} />}
        {kind === 'pdf' &&
          (buffer ? (
            <PdfViewer file={buffer} downloadUrl={null} onDownload={onDownload} />
          ) : (
            <div className="m-auto flex items-center gap-2 text-sm text-slate-300">
              {isLoading && <Loader2 size={18} aria-hidden className="animate-spin" />}
              {isLoading ? 'Đang mở tệp…' : message}
            </div>
          ))}
      </div>
    </Drawer>
  );
}
