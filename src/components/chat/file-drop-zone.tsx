'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Upload } from 'lucide-react';

interface Props {
  /** false: không nhận tệp, nhưng vẫn chặn trình duyệt mở tệp đè lên trang */
  enabled: boolean;
  onFiles: (files: File[]) => void;
}

// Thư mục không gửi được (trình duyệt đưa nó ra như một tệp rỗng)
const droppedFiles = (data: DataTransfer): File[] =>
  Array.from(data.items)
    .filter((item) => item.kind === 'file' && item.webkitGetAsEntry?.()?.isDirectory !== true)
    .map((item) => item.getAsFile())
    .filter((file): file is File => !!file);

/** Kéo thả tệp từ máy vào khung chat, tức khối `data-drop-zone` gần nhất */
export function FileDropZone({ enabled, onFiles }: Props) {
  const [zone, setZone] = useState<HTMLElement | null>(null);
  const [over, setOver] = useState(false);
  const anchor = useCallback((el: HTMLSpanElement | null) => {
    if (el) setZone(el.closest<HTMLElement>('[data-drop-zone]'));
  }, []);
  const latest = useRef({ enabled, onFiles });
  useEffect(() => {
    latest.current = { enabled, onFiles };
  });

  useEffect(() => {
    if (!zone) return;
    // Kéo ảnh đang có trong trang cũng mang kiểu "Files": không tính là gửi tệp mới
    let internal = false;
    const onDragStart = () => (internal = true);
    const onDragEnd = () => (internal = false);
    const isFiles = (e: DragEvent) => !internal && !!e.dataTransfer?.types.includes('Files');
    const onDragOver = (e: DragEvent) => {
      if (!isFiles(e)) return;
      e.preventDefault();
      e.dataTransfer!.dropEffect = latest.current.enabled ? 'copy' : 'none';
      setOver(latest.current.enabled);
    };
    const onDragLeave = (e: DragEvent) => {
      if (!zone.contains(e.relatedTarget as Node | null)) setOver(false);
    };
    const onDrop = (e: DragEvent) => {
      setOver(false);
      if (!isFiles(e)) return;
      e.preventDefault();
      if (!latest.current.enabled) return;
      const files = droppedFiles(e.dataTransfer!);
      if (files.length) latest.current.onFiles(files);
    };
    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('dragend', onDragEnd);
    zone.addEventListener('dragenter', onDragOver);
    zone.addEventListener('dragover', onDragOver);
    zone.addEventListener('dragleave', onDragLeave);
    zone.addEventListener('drop', onDrop);
    return () => {
      document.removeEventListener('dragstart', onDragStart);
      document.removeEventListener('dragend', onDragEnd);
      zone.removeEventListener('dragenter', onDragOver);
      zone.removeEventListener('dragover', onDragOver);
      zone.removeEventListener('dragleave', onDragLeave);
      zone.removeEventListener('drop', onDrop);
    };
  }, [zone]);

  return (
    <>
      <span ref={anchor} hidden />
      {over &&
        zone &&
        createPortal(
          // Không bắt chuột để kéo qua lại không làm lớp phủ nhấp nháy
          <div role="status" className="pointer-events-none absolute inset-0 z-20 flex bg-white/85 p-3">
            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-block border-2 border-dashed border-primary/50 text-center">
              <Upload size={28} strokeWidth={1.5} aria-hidden className="text-primary" />
              <p className="text-sm font-medium text-slate-900">Thả tệp vào đây để gửi</p>
              <p className="text-xs text-slate-500">Ảnh, video hoặc tệp bất kỳ</p>
            </div>
          </div>,
          zone,
        )}
    </>
  );
}
