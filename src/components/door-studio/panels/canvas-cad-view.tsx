'use client';

import React, { useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { DoorCadRenderer, ResizeSplitParams } from '../cad-engine/door-cad-renderer';
import { getVerticalSlices, getHorizontalSlices } from '../cad-engine/cad-tree-traverser';
import { ensureRootCellDimensions, findNode, resolveAxisResizableCellId } from '../utils/door-tree-utils';
import { FrameShape, SceneCellNode, FrameConfig, SashConfig, MullionInfo } from '../studio-types';
import { ProfileBar } from '@/types/profile';
import { Plus, Minus, Target, Check, X, Box } from 'lucide-react';

const Door3DViewer = dynamic(() => import('../canvas-3d/door-3d-viewer'), { ssr: false });

interface CanvasCadViewProps {
  w: number;
  h: number;
  aluminumColor: string;
  hardwareColor: string;
  frameShape: FrameShape;
  rootCell: SceneCellNode;
  selectedCellId: string | null;
  onSelectCell: (cellId: string | null) => void;
  onSelectMullion?: (mullion: MullionInfo) => void;
  onSelectCoupling?: (nodeId: string) => void;
  selectedMullionId?: string | null;
  onUpdateDimension: (
    target: 'w' | 'h' | 'cell' | 'cell-w' | 'cell-h' | 'handleHeight',
    value: number,
    cellId?: string,
    isFinal?: boolean
  ) => void;
  onResizeSplit?: (params: ResizeSplitParams) => void;
  frameConfig?: FrameConfig;
  sashConfig?: SashConfig;
  availableProfiles?: ProfileBar[];
}

export const CanvasCadView: React.FC<CanvasCadViewProps> = ({
  w,
  h,
  aluminumColor,
  hardwareColor,
  frameShape,
  rootCell,
  selectedCellId,
  onSelectCell,
  onSelectMullion,
  onSelectCoupling,
  selectedMullionId,
  onUpdateDimension,
  onResizeSplit,
  frameConfig,
  sashConfig,
  availableProfiles,
}) => {
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasAreaRef = useRef<HTMLDivElement>(null);

  const dragStartRef = useRef<{
    startX: number;
    startY: number;
    panX: number;
    panY: number;
    hasMoved: boolean;
  }>({ startX: 0, startY: 0, panX: 0, panY: 0, hasMoved: false });

  // Dimension Edit Dialog State
  const [editTarget, setEditTarget] = useState<{
    type: 'w' | 'h' | 'cell' | 'cell-w' | 'cell-h' | 'handleHeight';
    cellId?: string;
    currentVal: number;
    nodeVal?: number;
    title: string;
  } | null>(null);
  const [inputVal, setInputVal] = useState<number>(0);
  const editInputRef = useRef<HTMLInputElement>(null);
  const normalizedRootCell = React.useMemo(
    () => ensureRootCellDimensions(rootCell, w, h),
    [rootCell, w, h]
  );

  React.useEffect(() => {
    if (!editTarget) return;
    const rafId = window.requestAnimationFrame(() => {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [editTarget]);

  const handleZoomIn = () => setZoom((prev) => Math.min(3.5, Number((prev + 0.15).toFixed(2))));
  const handleZoomOut = () => setZoom((prev) => Math.max(0.3, Number((prev - 0.15).toFixed(2))));
  const handleResetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Wheel zoom listener with non-passive support to prevent page scrolling
  React.useEffect(() => {
    const area = canvasAreaRef.current;
    if (!area) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
      setZoom((prev) => {
        const next = Number((prev * zoomFactor).toFixed(2));
        return Math.min(3.5, Math.max(0.3, next));
      });
    };

    area.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      area.removeEventListener('wheel', handleWheel);
    };
  }, []);

  // Pan (Click & drag on canvas background)
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only drag with left click or middle click
    if (e.button !== 0 && e.button !== 1) return;

    // Ignore clicks on buttons, inputs or dimension edit triggers
    const target = e.target as HTMLElement;
    if (target.closest('button, input, select, text[class*="cursor-pointer"]')) {
      return;
    }

    setIsDragging(true);
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      panX: pan.x,
      panY: pan.y,
      hasMoved: false,
    };
  };

  // Touch Gesture (Pan 1 ngón & Pinch-to-zoom 2 ngón cho Mobile/Tablet)
  const touchStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
    dist: number;
    zoom: number;
    hasMoved: boolean;
  }>({ x: 0, y: 0, panX: 0, panY: 0, dist: 0, zoom: 1, hasMoved: false });

  const handleTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input, select, text[class*="cursor-pointer"], g[class*="cursor-pointer"]')) {
      return;
    }
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        panX: pan.x,
        panY: pan.y,
        dist: 0,
        zoom: zoom,
        hasMoved: false,
      };
    } else if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      touchStartRef.current = {
        ...touchStartRef.current,
        dist,
        zoom: zoom,
        hasMoved: true,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const dx = touch.clientX - touchStartRef.current.x;
      const dy = touch.clientY - touchStartRef.current.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        touchStartRef.current.hasMoved = true;
      }
      setPan({
        x: touchStartRef.current.panX + dx,
        y: touchStartRef.current.panY + dy,
      });
    } else if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const newDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      if (touchStartRef.current.dist > 0) {
        touchStartRef.current.hasMoved = true;
        const scaleDelta = newDist / touchStartRef.current.dist;
        const nextZoom = Number((touchStartRef.current.zoom * scaleDelta).toFixed(2));
        setZoom(Math.min(3.5, Math.max(0.3, nextZoom)));
      }
    }
  };

  React.useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - dragStartRef.current.startX;
      const dy = e.clientY - dragStartRef.current.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        dragStartRef.current.hasMoved = true;
      }
      setPan({
        x: dragStartRef.current.panX + dx,
        y: dragStartRef.current.panY + dy,
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const handleOpenEdit = (
    target: 'w' | 'h' | 'cell' | 'cell-w' | 'cell-h' | 'handleHeight',
    cellId?: string,
    displayedVal?: number
  ) => {
    let initialVal = displayedVal ?? w;
    let nodeVal: number | undefined;
    let title = 'Tổng chiều rộng (W)';

    if (target === 'h') {
      initialVal = displayedVal ?? h;
      title = 'Tổng chiều cao (H)';
    } else if (target === 'handleHeight') {
      const cNode = cellId ? findNode(normalizedRootCell, cellId) : null;
      initialVal =
        displayedVal ??
        cNode?.handleHeight ??
        (cNode ? Math.round(cNode.h / 2) : Math.round(h / 2));
      title = `Cao độ tim khóa từ đáy (mm)`;
    } else if (target === 'cell-h' && cellId) {
      // Tìm row cell chịu trách nhiệm co giãn theo trục dọc và đồng bộ với số hiển thị trên thước
      const resizableId = resolveAxisResizableCellId(normalizedRootCell, cellId, 'h');
      const cNode = findNode(normalizedRootCell, resizableId) ?? findNode(normalizedRootCell, cellId);
      const sliceH = getHorizontalSlices(normalizedRootCell).find(
        (s) => s.id === resizableId || s.id === cellId
      )?.h;
      nodeVal = cNode?.h ?? sliceH;
      initialVal = displayedVal ?? sliceH ?? cNode?.h ?? Math.round(h / 2);
      title = 'Chiều cao ô / hàng';
    } else if ((target === 'cell' || target === 'cell-w') && cellId) {
      // Tìm cột/ô chịu trách nhiệm co giãn theo trục ngang và đồng bộ với số hiển thị trên thước
      const resizableId = resolveAxisResizableCellId(normalizedRootCell, cellId, 'w');
      const cNode = findNode(normalizedRootCell, resizableId) ?? findNode(normalizedRootCell, cellId);
      const sliceW = getVerticalSlices(normalizedRootCell).find(
        (s) =>
          (s.editableCellId || s.id) === resizableId ||
          (s.editableCellId || s.id) === cellId
      )?.w;
      nodeVal = cNode?.w ?? sliceW;
      initialVal = displayedVal ?? sliceW ?? cNode?.w ?? Math.round(w / 2);
      title = 'Chiều rộng cánh / ô';
    }

    setInputVal(initialVal);
    setEditTarget({ type: target, cellId, currentVal: initialVal, nodeVal, title });
  };

  const handleConfirmEdit = () => {
    if (editTarget && inputVal > 0) {
      const isCellDim =
        editTarget.type === 'cell-h' ||
        editTarget.type === 'cell-w' ||
        editTarget.type === 'cell';
      const nextVal =
        isCellDim && editTarget.nodeVal !== undefined
          ? Math.max(1, Math.round(editTarget.nodeVal + (inputVal - editTarget.currentVal)))
          : inputVal;
      onUpdateDimension(editTarget.type, nextVal, editTarget.cellId, true);
      setEditTarget(null);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 flex flex-col h-full bg-slate-50 overflow-hidden border-x border-gray-200 select-none"
    >
      {/* Top Floating Zoom & 2D/3D Toggle Controls */}
      <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/95 backdrop-blur p-1 rounded-lg shadow-2xs border border-slate-200 z-20">
        <button
          type="button"
          title={viewMode === '2d' ? 'Chuyển sang xem 3D trực tiếp' : 'Quay lại bản vẽ 2D CAD'}
          onClick={() => setViewMode((m) => (m === '2d' ? '3d' : '2d'))}
          className={`h-7 px-2 rounded flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer ${
            viewMode === '3d'
              ? 'bg-primary text-white shadow-2xs'
              : 'hover:bg-slate-100 text-slate-700'
          }`}
        >
          <Box size={14} />
          <span>{viewMode === '3d' ? '2D CAD' : '3D'}</span>
        </button>
        {viewMode === '2d' && (
          <>
            <div className="w-px h-3.5 bg-slate-200 mx-0.5" />
            <button
              type="button"
              title="Phóng to"
              onClick={handleZoomIn}
              className="w-7 h-7 rounded hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
            >
              <Plus size={15} />
            </button>
            <button
              type="button"
              title="Thu nhỏ"
              onClick={handleZoomOut}
              className="w-7 h-7 rounded hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
            >
              <Minus size={15} />
            </button>
            <div className="w-px h-3.5 bg-slate-200 mx-0.5" />
            <button
              type="button"
              title="Đặt lại góc nhìn"
              onClick={handleResetZoom}
              className="w-7 h-7 rounded hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
            >
              <Target size={14} />
            </button>
          </>
        )}
      </div>

      {viewMode === '3d' ? (
        <Door3DViewer
          w={w}
          h={h}
          aluminumColor={aluminumColor}
          hardwareColor={hardwareColor}
          frameShape={frameShape}
          rootCell={normalizedRootCell}
          frameConfig={frameConfig}
          sashConfig={sashConfig}
          availableProfiles={availableProfiles}
          compactMode={true}
        />
      ) : (
        <>

      {/* Centered Quick Dimension Edit Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 backdrop-blur-[1px] animate-in fade-in duration-150"
          onMouseDown={() => setEditTarget(null)}
        >
          <div
            className="bg-white px-4 py-3.5 rounded-2xl shadow-2xl border border-blue-200 flex flex-col gap-2.5 w-64 max-w-[calc(100vw-32px)] animate-in zoom-in-95 duration-150"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800">
              <span className="truncate" title={editTarget.title}>
                {editTarget.title}
              </span>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-0.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer transition-colors"
                title="Đóng (Esc)"
              >
                <X size={14} />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  ref={editInputRef}
                  key={`${editTarget.type}-${editTarget.cellId ?? 'root'}`}
                  type="number"
                  autoFocus
                  value={inputVal}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => setInputVal(Number(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmEdit();
                    if (e.key === 'Escape') setEditTarget(null);
                  }}
                  className="w-full h-9 pl-3 pr-8 font-mono font-bold text-sm text-slate-900 rounded-lg border border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 font-semibold select-none pointer-events-none">
                  mm
                </span>
              </div>
              <button
                type="button"
                onClick={handleConfirmEdit}
                className="h-9 w-9 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0 cursor-pointer shadow-xs transition-colors"
                title="Xác nhận (Enter)"
              >
                <Check size={15} />
              </button>
            </div>
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-slate-600 pt-1 border-t border-slate-100">
              {[-50, -10, 10, 50].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => {
                    setInputVal((prev) => Math.max(100, prev + delta));
                    editInputRef.current?.focus();
                    editInputRef.current?.select();
                  }}
                  className="flex-1 py-1 rounded-md bg-slate-50 hover:bg-slate-200/70 font-mono font-semibold text-slate-700 border border-slate-200/80 text-center cursor-pointer transition-colors"
                >
                  {delta > 0 ? `+${delta}` : delta}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CAD Canvas Area with Blueprint Grid */}
      <div
        ref={canvasAreaRef}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={() => {
          touchStartRef.current.dist = 0;
        }}
        onClick={(e) => {
          if (dragStartRef.current.hasMoved || touchStartRef.current.hasMoved) return;
          const target = e.target as HTMLElement;
          if (target.closest('g.cursor-pointer, button, input, text[class*="cursor-pointer"]')) {
            return;
          }
          onSelectCell(null);
        }}
        className={`flex-1 overflow-hidden flex items-center justify-center p-3 sm:p-5 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Khung nền trắng Artboard cố định */}
        <div className="relative w-full h-full bg-white rounded-xl shadow-2xs border border-slate-200 overflow-hidden flex items-center justify-center">
          {/* Lớp hiển thị & tương tác cửa CAD */}
          <div
            className="w-full h-full flex items-center justify-center will-change-transform p-4 sm:p-8"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
              transition: isDragging ? 'none' : 'transform 0.12s ease-out',
            }}
          >
            <div className="w-full h-full max-w-full max-h-full flex items-center justify-center">
              <DoorCadRenderer
                w={w}
                h={h}
                aluminumColor={aluminumColor}
                hardwareColor={hardwareColor}
                frameShape={frameShape}
                rootCell={normalizedRootCell}
                selectedCellId={selectedCellId}
                onSelectCell={onSelectCell}
                onSelectMullion={onSelectMullion}
                onSelectCoupling={onSelectCoupling}
                selectedMullionId={selectedMullionId}
                onEditDimension={handleOpenEdit}
                onUpdateDimension={onUpdateDimension}
                onResizeSplit={onResizeSplit}
                frameConfig={frameConfig}
                sashConfig={sashConfig}
                availableProfiles={availableProfiles}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Guide Bar */}
      <div className="h-8 shrink-0 z-10 bg-white/95 border-t border-slate-200 px-3 sm:px-4 flex items-center justify-between text-[11px] text-slate-500 font-medium">
        <div className="hidden sm:flex items-center gap-1.5 truncate">
          <span className="text-slate-400">Hướng dẫn:</span>
          <span>Click ô = chọn</span>
          <span className="text-slate-300">·</span>
          <span>Giữ & kéo khóa/đố = chỉnh vị trí</span>
          <span className="text-slate-300">·</span>
          {onSelectCoupling && (
            <>
              <span>Click khe nối khung = chọn thanh</span>
              <span className="text-slate-300">·</span>
            </>
          )}
          <span>Cuộn chuột = thu phóng</span>
          <span className="text-slate-300">·</span>
          <span className="text-primary font-semibold">Click số đo = sửa</span>
        </div>
        <div className="sm:hidden text-slate-400 font-medium flex items-center gap-1.5">
          <span>1 ngón: di chuyển</span>
          <span className="text-slate-300">·</span>
          <span>2 ngón: thu phóng</span>
        </div>
        <div className="text-slate-400 text-right ml-auto font-medium">
          {Math.round(zoom * 100)}%
        </div>
      </div>
        </>
      )}
    </div>
  );
};
