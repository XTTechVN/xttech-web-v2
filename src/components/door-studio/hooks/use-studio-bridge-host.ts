// Studio của trang dự án đăng ký vào cầu nối APEX: chụp bản đang vẽ, áp và hoàn tác thiết kế nhận về
import { useEffect, useRef } from 'react';
import { APEX_STUDIO_BUSY_NOTE, APEX_STUDIO_CLOSED_NOTE, APEX_STUDIO_SKETCH_NOTE } from '@/config/assistant';
import { useStudioBridge, type StudioHost } from '@/stores/useStudioBridge';
import type { Door } from '@/types';
import type { StudioApexContext } from '../studio-modal-types';
import { applyApexDesign, type StudioEditorState } from '../utils/studio-state';
import type { useDoorStudioState } from './useDoorStudioState';

interface Applied {
  designId: string;
  before: StudioEditorState;
  /** Chữ ký bản vẽ ngay trước lần chạm đầu tiên sau khi áp; null = chưa ai chạm */
  baseline: string | null;
}

interface Params {
  isReady: boolean;
  apexContext?: StudioApexContext;
  sketchMode: boolean;
  door?: Door | null;
  defaultBrandId?: number | null;
  state: ReturnType<typeof useDoorStudioState>;
  markInteraction: () => void;
}

/** Chỉ phần người dùng quyết định: số bộ combo tự điền không tính là đã sửa */
function signatureOf(editor: StudioEditorState): string {
  const auto = new Set(editor.comboSettings.autoIds.map(String));
  const manual = Object.entries(editor.selectedComboQuantities).filter(([id]) => !auto.has(id));
  // `JSON.stringify` bỏ khóa `undefined`
  return JSON.stringify({ ...editor, history: undefined, historyIdx: undefined, override: undefined, selectedComboQuantities: manual });
}

export function useStudioBridgeHost(params: Params) {
  const latest = useRef(params);
  const applied = useRef<Applied[]>([]);
  // `stamp` = mã phiên + số lần bản vẽ đổi (đếm lúc hỏi tới)
  const counter = useRef({ session: '', signature: '', changes: 0 });
  const projectId = params.apexContext?.projectId;
  const active = params.isReady && projectId !== undefined;

  useEffect(() => {
    latest.current = params;
  });

  // Đổi cửa hoặc mẫu cửa giữa phiên: các lần áp trước không còn hoàn tác được
  useEffect(() => {
    applied.current = [];
  }, [params.door]);

  useEffect(() => {
    if (!active || projectId === undefined) return;
    counter.current = { session: crypto.randomUUID().slice(0, 8), signature: '', changes: 0 };
    applied.current = [];
    const stampOf = (editor: StudioEditorState) => {
      const current = counter.current;
      const signature = signatureOf(editor);
      if (signature !== current.signature) {
        current.signature = signature;
        current.changes += 1;
      }
      return `${current.session}:${current.changes}`;
    };

    const host: StudioHost = {
      projectId,
      snapshot: () => {
        const { state, apexContext } = latest.current;
        const design = state.studioDesign();
        return {
          ...design,
          stamp: stampOf(state.captureEditor()),
          positionId: apexContext?.positionId ?? null,
          revision: apexContext?.revision ?? null,
          glassId: design.glassId ?? apexContext?.glassId ?? null,
        };
      },
      apply: (design, force) => {
        const { state, apexContext, door, sketchMode, defaultBrandId, markInteraction } = latest.current;
        const sameSession = design.stamp.startsWith(`${counter.current.session}:`);
        if (!door || !sameSession || design.positionId !== (apexContext?.positionId ?? null)) {
          return { status: 'closed', message: APEX_STUDIO_CLOSED_NOTE };
        }
        if (sketchMode) return { status: 'rejected', message: APEX_STUDIO_SKETCH_NOTE };
        if (state.isBusy) return { status: 'rejected', message: APEX_STUDIO_BUSY_NOTE };
        const before = state.captureEditor();
        if (!force && design.stamp !== stampOf(before)) return { status: 'mismatch' };
        const result = applyApexDesign(before, design, door, {
          sketchMode,
          defaultBrandId,
          allAvailableSeries: state.allAvailableSeries,
          availableBrands: state.availableBrands,
          isSeriesOfBrand: state.isSeriesOfBrand,
          brandId: state.selectedBrandId,
          brandColors: state.availableBrandColors,
        });
        if ('error' in result) return { status: 'rejected', message: result.error };
        markInteraction(); // trước khi đổi state: để Studio tính đây là thay đổi chưa lưu
        state.restoreEditor(result.next);
        applied.current.push({ designId: design.designId, before, baseline: null });
        return { status: 'applied' };
      },
      undo: (designId, force) => {
        const index = applied.current.findIndex((item) => item.designId === designId);
        if (index < 0) return 'closed';
        const item = applied.current[index];
        const { state } = latest.current;
        const changed =
          index !== applied.current.length - 1 || (item.baseline !== null && item.baseline !== signatureOf(state.captureEditor()));
        if (changed && !force) return 'needs_confirm';
        state.restoreEditor(item.before);
        applied.current = applied.current.slice(0, index);
        return 'undone';
      },
    };

    useStudioBridge.getState().attach(host);
    return () => useStudioBridge.getState().detach(host);
  }, [active, projectId]);

  /** Gọi trước mỗi thao tác của người dùng trên Studio */
  return () => {
    const last = applied.current[applied.current.length - 1];
    if (last && last.baseline === null) last.baseline = signatureOf(latest.current.state.captureEditor());
  };
}
