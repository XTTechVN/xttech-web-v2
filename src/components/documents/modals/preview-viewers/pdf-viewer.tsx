'use client';

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Document, pdfjs } from 'react-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { PDF_WORKER_SRC } from '@/utils/pdf/worker';
import { fetchPublicFile } from '@/utils/fetch-public-file';
import { AlertCircle, Download, ExternalLink, Loader2 } from 'lucide-react';
import { PdfPageSlot } from './pdf-page-slot';
import { PdfViewerToolbar } from './pdf-viewer-toolbar';
import { loadPdfPageSizes, useElementWidth, usePdfPageVisibility, type PdfPageSize } from './use-pdf-viewport';

// Worker đóng gói cùng ứng dụng (không phụ thuộc CDN, chạy ổn trên mạng di động)
pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;

interface PdfViewerProps {
  file: string | ArrayBuffer | Blob;
  downloadUrl: string | null;
  onDownload: () => void;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 1.2;
const MAX_FIT_SCALE = 1.25;
const MIN_FIT_SCALE = 0.2;

const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(zoom.toFixed(2))));

export const PdfViewer: React.FC<PdfViewerProps> = ({ file, downloadUrl, onDownload }) => {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [sizes, setSizes] = useState<PdfPageSize[] | null>(null);
  // Hệ số người dùng chỉnh (nút +/-) nhân trên mức vừa-chiều-rộng; đổi cỡ khung hay xoay màn hình vẫn fit lại
  const [userZoom, setUserZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [pageDraft, setPageDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [useIframe, setUseIframe] = useState(false);
  // Đọc theo URL (Range) lỗi, ví dụ MinIO chưa mở CORS Range: lùi một lần về nạp trọn tệp rồi hiển thị bằng buffer
  const [fallbackBuffer, setFallbackBuffer] = useState<ArrayBuffer | null>(null);
  const triedFallback = useRef(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollRatio = useRef(0);
  const loadToken = useRef(0);

  // Chuẩn bị nguồn 1 lần: ArrayBuffer được sao chép để pdfjs chuyển sang worker không làm hỏng bản trong cache,
  // và tham chiếu ổn định để Document không nạp lại khi re-render.
  const source = useMemo(
    () => {
      if (fallbackBuffer) return { data: new Uint8Array(fallbackBuffer.slice(0)) };
      if (file instanceof ArrayBuffer) return { data: new Uint8Array(file.slice(0)) };
      // URL công khai: đọc theo Range từng khúc 64KB, không gửi cookie
      if (typeof file === 'string') return { url: file, rangeChunkSize: 65536, disableAutoFetch: true, withCredentials: false };
      return file;
    },
    [file, fallbackBuffer],
  );

  const containerWidth = useElementWidth(scrollRef);
  const { nearPages, currentPage, register } = usePdfPageVisibility(scrollRef, Boolean(numPages && sizes));

  const swapped = rotation % 180 !== 0;
  // Mỗi trang vừa chiều rộng khung (trang ngang trong tài liệu dọc không bị tràn); userZoom nhân thêm cho mọi trang
  const fitScaleOf = (size: PdfPageSize) => {
    const pageWidth = swapped ? size.height : size.width;
    if (pageWidth <= 0 || containerWidth <= 0) return 1;
    return Math.min(MAX_FIT_SCALE, Math.max(MIN_FIT_SCALE, containerWidth / pageWidth));
  };
  const scale = (sizes?.[0] ? fitScaleOf(sizes[0]) : 1) * userZoom;

  // Giữ vị trí đọc (theo tỉ lệ cuộn) khi đổi mức phóng, xoay hoặc đổi chiều rộng
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = scrollRatio.current * el.scrollHeight;
  }, [containerWidth, userZoom, rotation]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (el && el.scrollHeight > 0) scrollRatio.current = el.scrollTop / el.scrollHeight;
  };

  // Trả true nếu đã chuyển sang nạp trọn tệp (không báo lỗi ngay)
  const retryWithBuffer = useCallback(() => {
    if (typeof file !== 'string' || triedFallback.current) return false;
    triedFallback.current = true;
    fetchPublicFile(file)
      .then(setFallbackBuffer)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Không thể tải tệp PDF từ máy chủ.'));
    return true;
  }, [file]);

  const handleLoadSuccess = useCallback((pdf: PDFDocumentProxy) => {
    const token = ++loadToken.current;
    setNumPages(pdf.numPages);
    setSizes(null);
    setError(null);
    setUserZoom(1);
    scrollRatio.current = 0;
    void loadPdfPageSizes(pdf, setSizes, () => token !== loadToken.current).catch((err: unknown) => {
      if (token === loadToken.current) setError(err instanceof Error ? err.message : 'Không thể đọc kích thước trang PDF.');
    });
  }, []);

  const scrollToPage = (pageNumber: number) => {
    const root = scrollRef.current;
    const el = root?.querySelector<HTMLElement>(`[data-page="${pageNumber}"]`);
    if (!root || !el) return;
    const padding = parseFloat(getComputedStyle(root).paddingTop) || 0;
    root.scrollTo({ top: root.scrollTop + el.getBoundingClientRect().top - root.getBoundingClientRect().top - padding });
  };

  const goToPage = (pageNumber: number) => {
    if (numPages) scrollToPage(Math.min(Math.max(pageNumber, 1), numPages));
  };

  const commitPageInput = () => {
    const value = parseInt(pageDraft ?? '', 10);
    if (!Number.isNaN(value)) goToPage(value);
    setPageDraft(null);
  };

  if (useIframe && downloadUrl) {
    return (
      <div className="mx-auto w-full h-full max-w-6xl flex flex-col items-center justify-center bg-white sm:rounded-xl overflow-hidden shadow-2xl sm:border border-slate-800 relative">
        <div className="absolute top-2 right-2 z-10">
          <button
            type="button"
            onClick={() => setUseIframe(false)}
            className="px-2.5 py-1 rounded bg-slate-800/80 hover:bg-slate-800 text-white text-[11px] font-medium border border-slate-700 transition-colors"
          >
            Quay lại chế độ xem chuẩn
          </button>
        </div>
        <iframe src={downloadUrl} className="w-full h-full border-0 bg-white" title="PDF Preview" />
      </div>
    );
  }

  const spinner = (
    <div className="my-auto flex flex-col items-center justify-center gap-3 text-slate-400 py-16">
      <Loader2 size={36} className="animate-spin text-rose-500" />
      <p className="text-xs font-medium text-slate-300">Đang nạp dữ liệu PDF...</p>
    </div>
  );

  return (
    <div className="mx-auto w-full h-full max-w-5xl flex flex-col bg-slate-900 sm:rounded-xl overflow-hidden shadow-2xl border-0 sm:border border-slate-800 select-none">
      <PdfViewerToolbar
        pageLabel={pageDraft ?? String(currentPage)}
        numPages={numPages}
        scale={scale}
        canZoomOut={userZoom > MIN_ZOOM}
        canZoomIn={userZoom < MAX_ZOOM}
        onPageInputChange={setPageDraft}
        onPageInputFocus={() => setPageDraft(String(currentPage))}
        onPageCommit={commitPageInput}
        onPrev={() => goToPage(currentPage - 1)}
        onNext={() => goToPage(currentPage + 1)}
        onZoomOut={() => setUserZoom((z) => clampZoom(z / ZOOM_STEP))}
        onZoomIn={() => setUserZoom((z) => clampZoom(z * ZOOM_STEP))}
        onFit={() => setUserZoom(1)}
        onRotate={() => setRotation((r) => (r + 90) % 360)}
      />

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 w-full overflow-auto overscroll-contain bg-slate-950/60 p-2 sm:p-4 flex flex-col"
      >
        {error ? (
          <div className="m-auto p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center max-w-md shadow-2xl flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/20">
              <AlertCircle size={28} />
            </div>
            <h4 className="font-semibold text-white text-sm">Không thể nạp tệp PDF</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">{error}</p>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
              {downloadUrl && (
                <button
                  type="button"
                  onClick={() => setUseIframe(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors cursor-pointer"
                >
                  <ExternalLink size={14} />
                  <span>Dùng trình xem ngoài</span>
                </button>
              )}
              <button
                type="button"
                onClick={onDownload}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-medium transition-colors cursor-pointer shadow-xs"
              >
                <Download size={14} />
                <span>Tải về máy</span>
              </button>
            </div>
          </div>
        ) : (
          <Document
            file={source}
            onLoadSuccess={handleLoadSuccess}
            onLoadError={(err) => !retryWithBuffer() && setError(err.message || 'Không thể hiển thị tệp PDF.')}
            onSourceError={(err) => !retryWithBuffer() && setError(err.message || 'Không thể kết nối hoặc tải tệp PDF từ máy chủ.')}
            error={null}
            suspense={false}
            loading={spinner}
            className="flex flex-col"
          >
            {numPages && sizes && containerWidth > 0 ? (
              <div className="mx-auto flex w-max min-w-full flex-col items-center gap-2">
                {Array.from({ length: numPages }, (_, i) => {
                  const size = sizes[i] ?? sizes[0];
                  const w = swapped ? size.height : size.width;
                  const h = swapped ? size.width : size.height;
                  const pageScale = fitScaleOf(size) * userZoom;
                  return (
                    <PdfPageSlot
                      key={i + 1}
                      pageNumber={i + 1}
                      width={Math.round(w * pageScale)}
                      height={Math.round(h * pageScale)}
                      scale={pageScale}
                      pageRotate={size.rotate}
                      rotation={rotation}
                      isNear={nearPages.has(i + 1)}
                      register={register}
                    />
                  );
                })}
              </div>
            ) : (
              spinner
            )}
          </Document>
        )}
      </div>
    </div>
  );
};

export default PdfViewer;
