import { FileText, Loader2, X } from 'lucide-react';
import { Button } from '@/components-remake';
import { ASSISTANT_ATTACHMENT_MAX_DOC_BYTES, DRAWING_PHASE_MAP, DRAWING_PRIVACY_HINT, DRAWING_TOGGLE_LABEL } from '@/config/assistant';
import type { useDrawingReader } from '@/hooks/use-drawing-reader';

/** Công tắc "đọc như bản vẽ cửa", tiến độ đọc và thông báo trang lỗi, đứng trên khung soạn tin */
export function DrawingCard({ drawing }: { drawing: ReturnType<typeof useDrawingReader> }) {
  const { candidate, progress, notice, wrongProject } = drawing;
  return (
    <>
      {notice && (
        <p role="alert" className="px-1 pb-1.5 text-sm text-amber-800">
          {notice}
        </p>
      )}
      {candidate && (
        <div className="mb-2 flex flex-col gap-1 rounded-control border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          <div className="flex items-center gap-2">
            <FileText size={16} className="flex-none" aria-hidden />
            <span className="min-w-0 flex-1 truncate" title={candidate.file.name}>
              {candidate.file.name}
            </span>
            {candidate.on && !progress && (
              <button
                type="button"
                aria-label={`Bỏ tệp ${candidate.file.name}`}
                onClick={drawing.discard}
                className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full text-slate-500 md:size-8 md:hover:bg-slate-200"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {candidate.checking ? (
            <p role="status" className="text-xs text-slate-500">
              Đang xem khổ trang...
            </p>
          ) : (
            <label className="flex min-h-11 cursor-pointer items-center gap-2 md:min-h-8">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={candidate.on}
                disabled={!!progress || (candidate.on && candidate.file.size > ASSISTANT_ATTACHMENT_MAX_DOC_BYTES)}
                onChange={drawing.toggle}
              />
              {DRAWING_TOGGLE_LABEL}
            </label>
          )}

          {candidate.on && !candidate.checking && <p className="text-xs text-slate-500">{DRAWING_PRIVACY_HINT}</p>}
          {wrongProject && <p className="text-xs text-amber-800">Mở lại đúng dự án lúc chọn tệp để đọc bản vẽ này.</p>}
          {progress && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p role="status" className="flex items-center gap-2 text-xs tabular-nums text-slate-600">
                <Loader2 size={14} className="animate-spin" aria-hidden />
                {DRAWING_PHASE_MAP[progress.phase]}
                {progress.total > 0 && ` ${progress.current}/${progress.total}`}
              </p>
              <Button variant="outline" onClick={drawing.stop}>
                Dừng đọc
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
