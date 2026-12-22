'use client';

import React from 'react';
import { AlertTriangle, Lock } from 'lucide-react';
import { Input } from '@/components';
import type {
  ProjectFloor,
  ProjectQuotationPreviewRequest,
  QuotationPriceScope,
} from '@/types';
import { SegmentedField } from './pricing-config/segmented-field';

interface QuotationGeneralPanelProps {
  config: ProjectQuotationPreviewRequest;
  patchConfig: (patch: Partial<ProjectQuotationPreviewRequest>) => void;
  toggleFloor: (floorId: number) => void;
  name: string;
  onNameChange: (value: string) => void;
  note: string;
  onNoteChange: (value: string) => void;
  floors: ProjectFloor[];
  isMissingFloors: boolean;
  isReadOnly: boolean;
  priceScope: QuotationPriceScope;
  onPriceScopeChange: (value: QuotationPriceScope) => void;
  /** Báo giá đã duyệt / khóa: không đổi được cách cấu thành giá */
  isScopeLocked: boolean;
  /** Đang ở cả công trình nhưng còn cấu hình riêng từng hãng sẽ bị bỏ khi lưu */
  hasBrandConfigsToDiscard: boolean;
}

const SCOPE_TYPE_SEGMENTS = [
  { value: 'all', label: 'Cả công trình' },
  { value: 'by_floor', label: 'Một số tầng' },
] as const;

const ACCESSORY_MODE_SEGMENTS = [
  { value: 'combined', label: 'Gộp vào giá cửa' },
  { value: 'separated', label: 'Liệt kê riêng' },
] as const;

const PRICE_SCOPE_SEGMENTS = [
  { value: 'whole_project', label: 'Cả công trình' },
  { value: 'by_brand', label: 'Từng hãng nhôm' },
] as const;

/**
 * Thông tin & phạm vi báo giá: một khối duy nhất (thay cho 3 thẻ rời).
 * Hàng 1 là thông tin hiển thị cho khách, hàng 2 là ba lựa chọn cách tính, ngăn bằng đường kẻ mảnh.
 */
export function QuotationGeneralPanel({
  config,
  patchConfig,
  toggleFloor,
  name,
  onNameChange,
  note,
  onNoteChange,
  floors,
  isMissingFloors,
  isReadOnly,
  priceScope,
  onPriceScopeChange,
  isScopeLocked,
  hasBrandConfigsToDiscard,
}: QuotationGeneralPanelProps) {
  const scopeDisabled = isReadOnly || isScopeLocked;

  return (
    <section className="bg-white rounded-control border border-slate-200/70 divide-y divide-slate-100">
      <header className="px-5 py-3.5">
        <h3 className="text-sm font-semibold text-slate-800">Thông tin & phạm vi báo giá</h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Mỗi dự án chỉ có một báo giá hiện hành, cập nhật lại khi cấu hình hoặc cửa thay đổi.
        </p>
      </header>

      <div className="px-5 py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4">
        <Input
          label="Tên báo giá *"
          value={name}
          disabled={isReadOnly}
          onChange={(e) => onNameChange(e.target.value)}
          fullWidth
        />
        <Input
          label="Ghi chú cho khách (thời hạn báo giá, bảo hành...)"
          value={note}
          disabled={isReadOnly}
          onChange={(e) => onNoteChange(e.target.value)}
          fullWidth
        />
      </div>

      <div className="px-5 py-4 grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
        <SegmentedField
          label="Báo giá cho"
          value={config.scopeType ?? 'all'}
          options={[...SCOPE_TYPE_SEGMENTS]}
          disabled={isReadOnly}
          onChange={(value) => patchConfig({ scopeType: value })}
          hint={config.scopeType === 'by_floor' ? 'Chỉ tính các tầng được chọn bên dưới.' : 'Tính tất cả cửa của dự án.'}
        />
        <SegmentedField
          label="Hiển thị phụ kiện"
          value={config.accessoryMode ?? 'combined'}
          options={[...ACCESSORY_MODE_SEGMENTS]}
          disabled={isReadOnly}
          onChange={(value) => patchConfig({ accessoryMode: value })}
          hint={
            config.accessoryMode === 'separated'
              ? 'Phụ kiện hiện thành dòng riêng trên báo giá.'
              : 'Giá phụ kiện cộng vào giá từng bộ cửa.'
          }
        />
        <SegmentedField
          label="Cấu thành giá theo"
          value={priceScope}
          options={[...PRICE_SCOPE_SEGMENTS]}
          disabled={scopeDisabled}
          onChange={onPriceScopeChange}
          hint={
            priceScope === 'by_brand'
              ? 'Mỗi hãng một tab riêng. Bản in vẫn là một báo giá, chia khối theo hãng.'
              : 'Cả công trình dùng chung một cấu hình giá.'
          }
        />
      </div>

      {config.scopeType === 'by_floor' && (
        <FloorPicker
          floors={floors}
          selectedIds={config.floorIds ?? []}
          isReadOnly={isReadOnly}
          isMissingFloors={isMissingFloors}
          onToggle={toggleFloor}
        />
      )}

      {isScopeLocked && (
        <p className="px-5 py-3 flex items-center gap-2 text-xs text-slate-500 bg-slate-50/60">
          <Lock size={13} className="shrink-0 text-slate-400" />
          Báo giá đã khóa hoặc đã gửi đi nên không đổi được cách cấu thành giá. Hãy lập phiên bản mới nếu cần.
        </p>
      )}
      {hasBrandConfigsToDiscard && (
        <p className="px-5 py-3 flex items-center gap-2 text-xs text-amber-800 bg-amber-50/70">
          <AlertTriangle size={14} className="shrink-0 text-amber-600" />
          Cấu hình riêng của từng hãng sẽ bị bỏ khi bạn lưu ở chế độ cả công trình.
        </p>
      )}
    </section>
  );
}

interface FloorPickerProps {
  floors: ProjectFloor[];
  selectedIds: number[];
  isReadOnly: boolean;
  isMissingFloors: boolean;
  onToggle: (floorId: number) => void;
}

function FloorPicker({ floors, selectedIds, isReadOnly, isMissingFloors, onToggle }: FloorPickerProps) {
  return (
    <div className="px-5 py-3.5 space-y-2">
      <span className="text-xs font-medium text-slate-600 block">Chọn các tầng cần báo giá</span>
      <div className="flex flex-wrap gap-1.5">
        {floors.map((floor) => {
          const isActive = selectedIds.includes(floor.id);
          return (
            <button
              key={floor.id}
              type="button"
              disabled={isReadOnly}
              onClick={() => onToggle(floor.id)}
              className={`h-7 px-3 rounded-full text-xs border transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${
                isActive
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-primary/40'
              }`}
            >
              {floor.name}
            </button>
          );
        })}
        {floors.length === 0 && (
          <span className="text-xs text-slate-400">Công trình chưa có tầng nào.</span>
        )}
      </div>
      {isMissingFloors && (
        <span className="text-xs text-amber-600 block">Hãy chọn ít nhất 1 tầng để xem giá.</span>
      )}
    </div>
  );
}
