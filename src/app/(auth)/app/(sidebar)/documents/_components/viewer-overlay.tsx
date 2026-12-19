'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Download, ExternalLink, Printer } from 'lucide-react';
import { markDocumentAsRead } from '@/actions';
import type { DocumentItem } from '@/types';
import { toast } from 'react-hot-toast';
import { api, getFileUrl } from '@/utils';
import { fetchPublicFile, isPublicFileUrl } from '@/utils/fetch-public-file';
import { FileViewer, kindOf } from './file-viewer';

const ICON_BTN = 'flex size-11 flex-none items-center justify-center rounded-full text-slate-500 active:bg-slate-200 md:hover:bg-slate-200';
const size = (n?: number) => (n ? (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`) : '');

// Xem tài liệu toàn màn hình như Google Drive: thanh trên (quay lại, tên, in, tải, mở tab mới) + nội dung tệp.
export function ViewerOverlay({ doc, onClose, onDetail }: { doc: DocumentItem | null; onClose: () => void; onDetail: () => void }) {
  const id = doc?.id;
  const unread = doc?.isRead === false;
  useEffect(() => {
    if (!id) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [id, onClose]);
  useEffect(() => {
    if (id && unread) markDocumentAsRead(id).catch(() => {});
  }, [id, unread]);

  if (!doc) return null;
  const v = doc.currentVersion;
  const url = getFileUrl(v?.downloadUrl ?? v?.fileUrl ?? v?.filePath);

  // In đúng nội dung đang xem: tải tệp về blob cùng nguồn rồi in trong khung ẩn (mở thẳng URL sẽ in trang trống hoặc sai nội dung).
  // Word / Excel không in trực tiếp được nên mở tab mới để người dùng in từ ứng dụng của họ.
  const print = async () => {
    const kind = kindOf(v?.fileName ?? '', v?.mimeType);
    if (kind !== 'html' && kind !== 'pdf' && kind !== 'image') return void window.open(url, '_blank', 'noopener,noreferrer');
    try {
      const data = isPublicFileUrl(url)
        ? await fetchPublicFile(url)
        : (await api.get<ArrayBuffer>(url, { responseType: 'arraybuffer' })).data;
      const type = kind === 'html' ? 'text/html;charset=utf-8' : kind === 'pdf' ? 'application/pdf' : v?.mimeType || 'image/*';
      const blobUrl = URL.createObjectURL(new Blob([data], { type }));
      const frame = document.createElement('iframe');
      frame.setAttribute('aria-hidden', 'true');
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
      frame.onload = () => {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        setTimeout(() => {
          frame.remove();
          URL.revokeObjectURL(blobUrl);
        }, 60_000);
      };
      frame.src = blobUrl;
      document.body.appendChild(frame);
    } catch {
      toast.error('Không in được tài liệu này');
    }
  };

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={doc.title} className="fixed inset-0 z-50 flex flex-col bg-slate-50 font-body text-slate-900">
      <header className="flex h-14 flex-none items-center gap-1 border-b border-slate-200 bg-white pr-1 pl-1">
        <button type="button" onClick={onClose} aria-label="Đóng" className={ICON_BTN}>
          <ArrowLeft size={20} />
        </button>
        <div className="min-w-0 flex-1 px-1">
          <h1 className="truncate text-sm font-medium">{doc.title}</h1>
          {v && (
            <p className="truncate text-xs text-slate-500">
              {/* tên tệp trùng tiêu đề thì không lặp lại */}
              {[v.fileName !== doc.title && v.fileName, size(v.fileSize)].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onDetail}
          className="h-9 flex-none rounded-control px-3 text-sm text-primary active:bg-primary/10 md:hover:bg-primary/10"
        >
          Chi tiết
        </button>
        {url && (
          <>
            <span className="hidden md:contents">
              <button type="button" onClick={() => void print()} aria-label="In" className={ICON_BTN}>
                <Printer size={18} />
              </button>
              <a href={url} target="_blank" rel="noreferrer" aria-label="Mở trong tab mới" className={ICON_BTN}>
                <ExternalLink size={18} />
              </a>
            </span>
            <a href={url} download aria-label="Tải xuống" className={ICON_BTN}>
              <Download size={18} />
            </a>
          </>
        )}
      </header>
      <main className="min-h-0 flex-1 overflow-auto">
        {v && url ? (
          <div className="h-full bg-white">
            <FileViewer key={v.id} url={url} fileName={v.fileName} mimeType={v.mimeType} fill />
          </div>
        ) : (
          <p className="p-6 text-center text-sm text-slate-500">Tài liệu chưa có tệp đính kèm.</p>
        )}
      </main>
    </div>,
    document.body,
  );
}
