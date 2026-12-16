'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, ImageOff, MessageSquarePlus, XCircle } from 'lucide-react';
import { DoorThumbnail } from '@/components';
import { DrawerSection, SearchField, Select, Tag } from '@/components-remake';
import { cn } from '@/utils/cn';
import { resolvePositionVisual } from '@/utils';
import { includesSearchText } from '@/utils/string';
import type { AcceptanceItemResult, ProjectDoorPosition } from '@/types';

export interface DoorEvalState {
  checked: boolean;
  result: AcceptanceItemResult;
  note: string;
}

interface AcceptanceDoorPickerProps {
  positions: ProjectDoorPosition[];
  evalMap: Record<number, DoorEvalState>;
  onChange: (id: number, patch: Partial<DoorEvalState>) => void;
  /** Chọn / bỏ chọn một nhóm cửa (đang hiển thị theo bộ lọc) */
  onToggleMany: (ids: number[], checked: boolean) => void;
}

const DEFAULT_EVAL: DoorEvalState = { checked: true, result: 'passed', note: '' };
/** Từ ngưỡng này danh sách hiện ô tìm + lọc tầng và tự cuộn trong khung để không đẩy phần ký xuống quá xa */
const FILTER_FROM = 6;

export function AcceptanceDoorPicker({ positions, evalMap, onChange, onToggleMany }: AcceptanceDoorPickerProps) {
  const [search, setSearch] = useState('');
  const [floor, setFloor] = useState('');

  const floorOptions = useMemo(() => {
    const names = new Set<string>();
    positions.forEach((p) => p.floor?.name && names.add(p.floor.name));
    return Array.from(names)
      .sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }))
      .map((name) => ({ value: name, label: name }));
  }, [positions]);

  const visible = useMemo(
    () =>
      positions.filter(
        (p) =>
          (!floor || p.floor?.name === floor) &&
          (!search.trim() || includesSearchText(`${p.code} ${p.description ?? ''}`, search)),
      ),
    [positions, floor, search],
  );

  const selected = positions.filter((p) => (evalMap[p.id] ?? DEFAULT_EVAL).checked);
  const failedCount = selected.filter((p) => (evalMap[p.id] ?? DEFAULT_EVAL).result === 'failed').length;
  const passedCount = selected.length - failedCount;
  const isLong = positions.length > FILTER_FROM;
  const visibleIds = visible.map((p) => p.id);

  return (
    <DrawerSection
      title="Bộ cửa nghiệm thu"
      hint={`${selected.length}/${positions.length} đã chọn`}
      action={
        <div className="flex items-center gap-1 text-xs">
          <button
            type="button"
            onClick={() => onToggleMany(visibleIds, true)}
            className="min-h-11 cursor-pointer rounded-control px-2 font-semibold text-primary hover:bg-primary/5 md:min-h-8"
          >
            {visible.length < positions.length ? `Chọn ${visible.length} cửa` : 'Chọn tất cả'}
          </button>
          <button
            type="button"
            onClick={() => onToggleMany(visibleIds, false)}
            className="min-h-11 cursor-pointer rounded-control px-2 font-semibold text-slate-500 hover:bg-slate-100 md:min-h-8"
          >
            Bỏ chọn
          </button>
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Tag tone="green">{`${passedCount} Đạt`}</Tag>
        <Tag tone="red">{`${failedCount} Chưa đạt`}</Tag>
        {failedCount > 0 && <span className="text-xs text-slate-500">Cửa chưa đạt sẽ nghiệm thu lại lần sau</span>}
      </div>

      {isLong && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchField value={search} onChange={setSearch} placeholder="Tìm theo mã hoặc tên cửa" label="Tìm cửa nghiệm thu" className="md:max-w-none" />
          {floorOptions.length > 1 && (
            <div className="sm:w-44 sm:flex-none">
              <Select label="Tầng" value={floor} options={floorOptions} onChange={setFloor} clearLabel="Tất cả tầng" labelClassName="sr-only" />
            </div>
          )}
        </div>
      )}

      {visible.length === 0 ? (
        <p className="rounded-control bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">Không có cửa nào khớp bộ lọc</p>
      ) : (
        <ul
          className={cn(
            'divide-y divide-slate-100 rounded-control border border-slate-200',
            isLong && 'max-h-[26rem] overflow-y-auto overscroll-contain',
          )}
        >
          {visible.map((position) => (
            <DoorRow
              key={position.id}
              position={position}
              state={evalMap[position.id] ?? DEFAULT_EVAL}
              onChange={(patch) => onChange(position.id, patch)}
            />
          ))}
        </ul>
      )}
    </DrawerSection>
  );
}

interface DoorRowProps {
  position: ProjectDoorPosition;
  state: DoorEvalState;
  onChange: (patch: Partial<DoorEvalState>) => void;
}

/** Một cửa một dòng: hình nhỏ để nhận diện, thông tin chính, nút Đạt / Không đạt gọn bên phải. */
function DoorRow({ position, state, onChange }: DoorRowProps) {
  const [showNote, setShowNote] = useState(false);
  const isPassed = state.result === 'passed';
  const doorName = position.description || (position.doorType === 'window' ? 'Cửa sổ' : 'Cửa đi');
  const visual = resolvePositionVisual({
    visualMode: position.visualMode,
    customImagePath: position.customImagePath,
    catalogImagePath: position.supplierDoor?.imagePath ?? null,
    systemConfig: (position.systemConfig as Record<string, unknown> | undefined) ?? null,
  });
  const noteOpen = !isPassed || showNote || state.note.length > 0;

  return (
    <li className={cn('px-2.5 py-2 transition-colors', !state.checked ? 'bg-slate-50 opacity-60' : !isPassed && 'bg-red-50/40')}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <input
          type="checkbox"
          checked={state.checked}
          onChange={(e) => onChange({ checked: e.target.checked })}
          aria-label={`Chọn cửa ${position.code}`}
          className="h-5 w-5 flex-none cursor-pointer rounded border-slate-300 accent-primary"
        />
        <button
          type="button"
          onClick={() => onChange({ checked: !state.checked })}
          aria-label={`Bật hoặc tắt chọn cửa ${position.code}`}
          className="flex h-16 w-12 flex-none cursor-pointer items-center justify-center overflow-hidden rounded-control bg-slate-50 p-0.5"
        >
          {visual.systemConfig ? (
            <div className="pointer-events-none h-full w-full">
              <DoorThumbnail systemConfig={visual.systemConfig} hideDimensions className="h-full w-full" />
            </div>
          ) : visual.imageUrl ? (
            <img src={visual.imageUrl} alt={doorName} className="max-h-full max-w-full object-contain" />
          ) : (
            <ImageOff size={18} className="text-slate-300" aria-label="Chưa có hình" />
          )}
        </button>

        <div className="min-w-0 flex-1 basis-40">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-mono text-sm font-semibold text-primary" title={position.code}>
              {position.code}
            </span>
            {position.floor?.name && <Tag>{position.floor.name}</Tag>}
          </div>
          <p className="truncate text-xs text-slate-700" title={doorName}>
            {doorName}
          </p>
          <p className="text-xs tabular-nums text-slate-500">
            {position.width} × {position.height} mm
          </p>
        </div>

        {state.checked && (
          <div className="flex flex-none items-center gap-1.5">
            <div className="grid grid-cols-2 gap-0.5 rounded-control bg-slate-100 p-0.5" role="group" aria-label={`Kết quả cửa ${position.code}`}>
              <button
                type="button"
                aria-pressed={isPassed}
                onClick={() => onChange({ result: 'passed' })}
                className={cn(
                  'inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-control px-2.5 text-xs font-semibold transition-colors',
                  isPassed ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-white',
                )}
              >
                <CheckCircle2 size={13} />
                Đạt
              </button>
              <button
                type="button"
                aria-pressed={!isPassed}
                onClick={() => onChange({ result: 'failed' })}
                className={cn(
                  'inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-control px-2.5 text-xs font-semibold transition-colors',
                  !isPassed ? 'bg-red-600 text-white' : 'text-slate-600 hover:bg-white',
                )}
              >
                <XCircle size={13} />
                Không đạt
              </button>
            </div>
            {isPassed && !noteOpen && (
              <button
                type="button"
                onClick={() => setShowNote(true)}
                aria-label={`Thêm ghi chú cho cửa ${position.code}`}
                title="Thêm ghi chú"
                className="flex size-8 flex-none cursor-pointer items-center justify-center rounded-control text-slate-500 hover:bg-slate-100 hover:text-primary"
              >
                <MessageSquarePlus size={16} />
              </button>
            )}
          </div>
        )}
      </div>

      {state.checked && noteOpen && (
        <input
          type="text"
          value={state.note}
          onChange={(e) => onChange({ note: e.target.value })}
          aria-label={isPassed ? `Ghi chú cửa ${position.code}` : `Lý do chưa đạt của cửa ${position.code}`}
          placeholder={
            isPassed
              ? 'Ghi chú cho bộ cửa này (tùy chọn)'
              : 'Lý do chưa đạt cần khắc phục (VD: chỉnh lại bản lề, thay kính...) *'
          }
          className={cn(
            'mt-2 w-full rounded-control border px-2.5 py-2 text-xs outline-none',
            isPassed
              ? 'border-slate-200 bg-white focus:border-primary'
              : 'border-red-300 bg-white text-red-800 placeholder:text-red-400 focus:border-red-500',
          )}
        />
      )}
    </li>
  );
}
