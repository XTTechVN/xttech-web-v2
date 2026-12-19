// Bản vẽ PDF đang soạn ở ô nhập của trợ lý: bật/tắt "đọc như bản vẽ cửa", đọc tại máy rồi mới gửi tin
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ASSISTANT_ATTACHMENT_MAX_DOC_BYTES, DRAWING_MAX_PAGES, drawingDefaultMessage } from '@/config/assistant';
import type { AssistantAttachment } from '@/types';
import { assistantErrorMessage } from '@/utils/assistant';
import { isLargeSheet } from '@/utils/pdf/drawing-render';
import { DrawingConnectionError, readDrawing, type DrawingProgress } from '@/utils/pdf/read-drawing';
import { projectIdFromPath } from '@/utils/project-doors';
import type { useAssistantAttachments } from './use-assistant-attachments';

interface Candidate {
  file: File;
  projectId: number;
  checking: boolean;
  /** Bật: đọc tại máy, không tải tệp lên. Tắt: là tệp đính kèm thường */
  on: boolean;
  /** Mã tệp đính kèm thường khi đang tắt */
  localId: string | null;
}

type Send = (content: string, attachments: AssistantAttachment[]) => Promise<void>;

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
    const pdf = available && currentProject !== undefined && !visible ? list.find((file) => /\.pdf$/i.test(file.name)) : undefined;
    const others = list.filter((file) => file !== pdf);
    if (others.length) files.add(others);
    if (!pdf || currentProject === undefined) return;

    const ticket = ++pickRef.current;
    const base: Candidate = { file: pdf, projectId: currentProject, checking: false, on: true, localId: null };
    if (pdf.size > ASSISTANT_ATTACHMENT_MAX_DOC_BYTES) {
      setCandidate(base);
      return;
    }
    setCandidate({ ...base, checking: true });
    void isLargeSheet(pdf)
      .catch(() => false) // không mở được thì để máy chủ xử lý như tệp thường
      .then((large) => {
        if (ticket !== pickRef.current) return;
        if (large) return setCandidate(base);
        const [localId] = files.add([pdf]);
        setCandidate(localId ? { ...base, on: false, localId } : null);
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

  const stop = useCallback(() => controllerRef.current?.abort(), []);
  const clearNotice = useCallback(() => setNotice(''), []);

  /** Đọc hết rồi gửi tin. Trả `true` khi đã gửi; ngược lại giữ nguyên để bấm gửi lại (trang đã đọc không tốn lại) */
  const run = async (text: string, attachments: AssistantAttachment[], send: Send): Promise<boolean> => {
    if (!visible?.on || controllerRef.current) return false;
    const { file, projectId } = visible;
    const controller = new AbortController();
    controllerRef.current = controller;
    setNotice('');
    let reading = true;
    try {
      const outcome = await readDrawing(file, { projectId, signal: controller.signal, onProgress: setProgress });
      controller.signal.throwIfAborted();
      const notes: string[] = [];
      if (outcome.failedPages.length) notes.push(`Không đọc được trang ${outcome.failedPages.join(', ')}.`);
      if (outcome.totalPages > DRAWING_MAX_PAGES) notes.push(`Chỉ đọc ${DRAWING_MAX_PAGES} trang đầu trong ${outcome.totalPages} trang.`);
      setNotice(notes.join(' '));
      if (!outcome.readCount) return false;
      reading = false;
      await send(text || drawingDefaultMessage(file.name), attachments);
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

  return {
    candidate: visible,
    progress,
    notice,
    /** Đang soạn ở dự án khác với lúc chọn tệp: không đọc để khỏi ghi nhầm dự án */
    wrongProject: !!visible?.on && visible.projectId !== currentProject,
    add,
    toggle,
    discard,
    run,
    stop,
    clearNotice,
  };
}
