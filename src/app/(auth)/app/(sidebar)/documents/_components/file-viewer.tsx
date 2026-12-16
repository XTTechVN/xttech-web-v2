'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Download } from 'lucide-react';
import { api, getFileExtension } from '@/utils';
import { cn } from '@/utils/cn';
import { BTN_PRIMARY } from './form';
import { WordViewer } from './word-viewer';

// Bộ xem PDF/Excel dùng chung với trang xem tài liệu nhanh và chat; tải khi cần để trang không kéo thư viện nặng
const PdfViewer = dynamic(() => import('@/components/documents/modals/preview-viewers/pdf-viewer').then((m) => m.PdfViewer), { ssr: false });
const ExcelViewer = dynamic(() => import('@/components/documents/modals/preview-viewers/excel-viewer').then((m) => m.ExcelViewer), { ssr: false });

interface Props {
  url: string;
  fileName: string;
  mimeType?: string;
  /** lấp đầy khung cha (xem toàn màn hình) thay vì chiều cao cố định */
  fill?: boolean;
}

export type Kind = 'image' | 'pdf' | 'html' | 'word' | 'excel' | 'video' | 'other';

export function kindOf(name: string, mime = ''): Kind {
  const ext = getFileExtension(name).toLowerCase();
  const m = mime.toLowerCase();
  if (m.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) return 'image';
  if (m.startsWith('video/') || ['mp4', 'webm', 'mov', 'm4v', 'ogv'].includes(ext)) return 'video';
  if (m.includes('pdf') || ext === 'pdf') return 'pdf';
  if (m.includes('html') || ext === 'html' || ext === 'htm') return 'html';
  if (m.includes('word') || ext === 'docx' || ext === 'doc') return 'word';
  if (m.includes('sheet') || m.includes('excel') || ['xlsx', 'xls', 'csv'].includes(ext)) return 'excel';
  return 'other';
}

// Xem trước tệp ngay trong trang: ảnh, PDF, HTML, Word, Excel; định dạng khác thì chỉ tải về.
export function FileViewer({ url, fileName, mimeType, fill }: Props) {
  const tall = fill ? 'h-full' : 'h-[70dvh]';
  const kind = kindOf(fileName, mimeType);
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [error, setError] = useState('');
  const [blobUrl, setBlobUrl] = useState('');

  useEffect(() => {
    if (kind === 'other' || kind === 'video') return;
    let live = true;
    let made = '';
    api
      .get(url, { responseType: 'arraybuffer' })
      .then((r) => {
        if (!live) return;
        if (!r.data?.byteLength) return setError('Tệp rỗng.');
        setBuffer(r.data);
        if (kind === 'image') {
          made = URL.createObjectURL(new Blob([r.data], { type: mimeType || 'image/*' }));
          setBlobUrl(made);
        }
      })
      .catch(() => live && setError('Không tải được nội dung tệp.'));
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [url, kind, mimeType]);

  const html = useMemo(() => (kind === 'html' && buffer ? new TextDecoder().decode(buffer) : ''), [kind, buffer]);

  // Video phát thẳng từ URL (stream), không nạp cả tệp vào bộ nhớ.
  if (kind === 'video')
    return (
      <div className={cn('flex items-center justify-center bg-black', fill ? 'h-full' : 'h-[70dvh]')}>
        <video key={url} src={url} controls autoPlay playsInline preload="metadata" className="max-h-full max-w-full" />
      </div>
    );
  if (kind === 'other')
    return (
      <div className="flex flex-col items-center gap-3 p-6 text-center">
        <p className="text-sm text-slate-500">Định dạng này chưa xem trước được.</p>
        <a href={url} target="_blank" rel="noreferrer" className={BTN_PRIMARY}>
          <Download size={18} aria-hidden="true" />
          Tải về
        </a>
      </div>
    );
  if (error)
    return (
      <p role="alert" className="p-4 text-sm text-red-600">
        {error}
      </p>
    );
  if (!buffer) return <div aria-busy="true" aria-label="Đang tải tệp" className="h-64 animate-pulse bg-slate-200" />;
  if (kind === 'image')
    return (
      <div className={cn('flex items-center justify-center bg-slate-50 p-2', fill && 'h-full')}>
        <img src={blobUrl} alt={fileName} className={cn('max-w-full object-contain', fill ? 'max-h-full' : 'max-h-[70dvh]')} />
      </div>
    );
  const openOriginal = () => window.open(url, '_blank', 'noopener,noreferrer');
  if (kind === 'pdf')
    return (
      <div className={cn(tall, 'bg-slate-900')}>
        <PdfViewer file={buffer} downloadUrl={url} onDownload={openOriginal} />
      </div>
    );
  if (kind === 'html') return <iframe title={fileName} srcDoc={html} sandbox="allow-same-origin" className={cn(tall, 'w-full border-0 bg-white')} />;
  if (kind === 'word') return <WordViewer buffer={buffer} fill={fill} />;
  return (
    <div className={cn(tall, 'bg-white')}>
      <ExcelViewer buffer={buffer} isLoading={false} error={null} onDownload={openOriginal} />
    </div>
  );
}
