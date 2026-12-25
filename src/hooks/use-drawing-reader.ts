// Bản vẽ PDF đang soạn ở ô nhập của trợ lý: bật/tắt "đọc như bản vẽ cửa", đọc tại máy rồi mới gửi tin
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  ASSISTANT_ATTACHMENT_MAX_DOC_BYTES,
  DRAWING_MAX_MODEL_PAGES,
  DRAWING_REATTACH_NOTE,
  drawingDefaultMessage,
  drawingNoDoorNotice,
  drawingRangeError,
  drawingReadRangeNotice,
  drawingSkippedNotice,
} from '@/config/assistant';
import type { AssistantAttachment } from '@/types';
import { assistantErrorMessage } from '@/utils/assistant';
import { defaultDrawingRange, isValidDrawingRange, type DrawingPageRange } from '@/utils/pdf/drawing-range';
import { inspectDrawing } from '@/utils/pdf/drawing-render';
import { DrawingConnectionError, readDrawing, type DrawingProgress } from '@/utils/pdf/read-drawing';
import { projectIdFromPath } from '@/utils/project-doors';
import type { useAssistantAttachments } from './use-assistant-attachments';
import type { AssistantSend } from './use-assistant-chat';

interface Candidate {
  file: File;
  /** Bỏ trống: chọn tệp ở ngoài dự án, chờ máy chủ xác định dự án */
  projectId?: number;
  /** Đã gửi tin, đang giữ tệp ở máy chờ biết dự án */
  waiting?: boolean;
  checking: boolean;
  /** Bật: đọc tại máy, không tải tệp lên. Tắt: là tệp đính kèm thường */
  on: boolean;
  /** Mã tệp đính kèm thường khi đang tắt */
  localId: string | null;
  /** Tổng số trang, khi đã xem được */
  numPages?: number;
  /** Khoảng trang sẽ đọc */
  range?: DrawingPageRange;
  /** Trang đã bỏ qua theo chữ ở lần đọc trước (chưa gửi tin) */
  skippedPages?: number[];
  /** Người dùng chọn đọc cả trang đã bỏ qua ở lần gửi tới */
  includeSkipped?: boolean;
}

const pendingOf = (file: File, numPages?: number) => ({
  pendingDrawing: { fileName: file.name.slice(0, 200), numPages: numPages ?? null },
});

export function useDrawingReader(files: ReturnType<typeof useAssistantAttachments>, available: boolean) {
  const currentProject = projectIdFromPath(usePathname());
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [progress, setProgress] = useState<DrawingProgress | null>(null);
  const [notice, setNotice] = useState('');
  const controllerRef = useRef<AbortController | null>(null);
  const pickRef = useRef(0);

  useEffect(() => () => controllerRef.current?.abort(), []);

  // Đã bỏ tệp đính kèm thường bằng nút X thì thẻ bản vẽ cũng hết
  const visible =
    candidate && (candidate.on || candidate.checking || files.items.some((item) => item.localId === candidate.localId)) ? candidate : null;

  const add = (list: File[]) => {
    if (progress) return;
    setNotice('');
    const pdf = available && !visible ? list.find((file) => /\.pdf$/i.test(file.name)) : undefined;
    const others = list.filter((file) => file !== pdf);
    if (others.length) files.add(others);
    if (!pdf) return;

    const ticket = ++pickRef.current;
    const base: Candidate = { file: pdf, projectId: currentProject, checking: false, on: true, localId: null };
    setCandidate({ ...base, checking: true });
    void inspectDrawing(pdf)
      .catch(() => null) // không mở được thì để máy chủ xử lý như tệp thường
      .then((info) => {
        if (ticket !== pickRef.current) return;
        const checked = { ...base, ...(info && { numPages: info.numPages, range: defaultDrawingRange(info.numPages) }) };
        if (info?.large || pdf.size > ASSISTANT_ATTACHMENT_MAX_DOC_BYTES) return setCandidate(checked);
        const [localId] = files.add([pdf]);
        setCandidate(localId ? { ...checked, on: false, localId } : null);
      });
  };

  const toggle = () => {
    if (!visible || progress) return;
    if (visible.on) {
      const [localId] = files.add([visible.file]);
      if (localId) setCandidate({ ...visible, on: false, localId });
      return;
    }
    if (visible.localId) files.remove(visible.localId);
    setCandidate({ ...visible, on: true, localId: null });
  };

  const discard = () => {
    pickRef.current += 1;
    if (visible?.localId) files.remove(visible.localId);
    setCandidate(null);
  };

  const setRange = (range: DrawingPageRange) => {
    if (visible) setCandidate({ ...visible, range });
  };
  // Chỉ hỏi khoảng trang khi tệp nhiều hơn số trang gửi model; ít hơn thì đọc cả tệp
  const needsRange = !!visible?.on && (visible.numPages ?? 0) > DRAWING_MAX_MODEL_PAGES;
  const rangeError =
    needsRange && visible?.range && visible.numPages && !isValidDrawingRange(visible.range, visible.numPages)
      ? drawingRangeError(visible.numPages)
      : '';

  /** Lần gửi tới đọc cả trang đã bỏ qua (trang đã đọc có sẵn ở máy chủ nên không tốn lại) */
  const readSkipped = () => {
    if (visible && !progress) setCandidate({ ...visible, includeSkipped: true });
  };

  const stop = useCallback(() => controllerRef.current?.abort(), []);
  const clearNotice = useCallback(() => setNotice(''), []);

  /** Đọc vào dự án `projectId` rồi gửi tin. Trả `true` khi đã gửi; ngược lại giữ nguyên để bấm gửi lại (trang đã đọc không tốn lại) */
  const readInto = async (projectId: number, text: string, attachments: AssistantAttachment[], send: AssistantSend): Promise<boolean> => {
    if (controllerRef.current) return false;
    if (!visible?.on) {
      setNotice(DRAWING_REATTACH_NOTE); // tải lại trang hoặc đã bỏ tệp
      return false;
    }
    const { file, range: pageRange, includeSkipped } = visible;
    if (rangeError) return false;
    const controller = new AbortController();
    controllerRef.current = controller;
    setNotice('');
    let reading = true;
    try {
      const outcome = await readDrawing(file, { projectId, signal: controller.signal, onProgress: setProgress, pageRange: needsRange ? pageRange : undefined, includeSkipped });
      controller.signal.throwIfAborted();
      const { range, pageTypeCounts, totalPages, failedPages, skippedPages } = outcome;
      const pagesRead = Object.values(pageTypeCounts).reduce((sum, count) => sum + count, 0);
      const hasDoorPages = pageTypeCounts.schedule + pageTypeCounts.detail > 0;
      const notes: string[] = [];
      if (hasDoorPages) notes.push(drawingReadRangeNotice(pagesRead, range.from, range.to, totalPages));
      else if (pagesRead) notes.push(drawingNoDoorNotice(pagesRead));
      if (failedPages.length) notes.push(`Không đọc được trang ${failedPages.join(', ')}.`);
      if (skippedPages.length) notes.push(drawingSkippedNotice(skippedPages.length));
      setNotice(notes.join(' '));
      if (!outcome.readCount || !hasDoorPages) {
        // không có trang cửa thì không gửi model; giữ danh sách trang bỏ qua để người dùng đọc thêm
        setCandidate((current) => (current ? { ...current, skippedPages, includeSkipped: false } : current));
        return false;
      }
      reading = false;
      await send(text || drawingDefaultMessage(file.name), attachments, { projectId });
      setCandidate(null);
      return true;
    } catch (error) {
      // Lỗi lúc gửi tin đã hiện ở dòng lỗi của khung chat
      if (reading) {
        if (controller.signal.aborted) setNotice('Đã dừng đọc bản vẽ.');
        else if (error instanceof DrawingConnectionError) setNotice(error.message);
        else setNotice(assistantErrorMessage(error, 'Không đọc được bản vẽ.'));
      }
      return false;
    } finally {
      controllerRef.current = null;
      setProgress(null);
    }
  };

  /** Lần gửi từ ô nhập. Chưa biết dự án thì gửi tin trước, tệp giữ lại ở máy */
  const run = async (text: string, attachments: AssistantAttachment[], send: AssistantSend): Promise<boolean> => {
    if (!visible?.on || controllerRef.current) return false;
    const projectId = visible.projectId ?? currentProject;
    if (projectId !== undefined) return readInto(projectId, text, attachments, send);
    const { file, numPages } = visible;
    await send(text || drawingDefaultMessage(file.name), attachments, pendingOf(file, numPages));
    setCandidate((current) => (current ? { ...current, waiting: true } : current));
    return true;
  };

  /** Tin gửi bằng nút chọn khi tệp còn chờ dự án cũng phải báo máy chủ là đang giữ bản vẽ */
  const waitingExtra = () =>
    visible?.on && visible.waiting && currentProject === undefined ? pendingOf(visible.file, visible.numPages) : undefined;

  /** Thẻ tạo dự án đã xác nhận: chỉ đọc tệp đang chờ dự án, không đọc bản vẽ chọn cho dự án khác */
  const readWaiting = async (projectId: number, send: AssistantSend): Promise<boolean> =>
    !!visible?.on && !!visible.waiting && visible.projectId === undefined && readInto(projectId, '', [], send);

  return {
    candidate: visible,
    progress,
    notice,
    /** Đang soạn ở dự án khác với lúc chọn tệp: không đọc để khỏi ghi nhầm dự án */
    wrongProject: !!visible?.on && visible.projectId !== undefined && visible.projectId !== currentProject,
    outsideProject: visible?.projectId === undefined && currentProject === undefined,
    add,
    toggle,
    discard,
    run,
    waitingExtra,
    readInto,
    readWaiting,
    stop,
    clearNotice,
    setRange,
    readSkipped,
    needsRange,
    rangeError,
  };
}
