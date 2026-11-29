'use client';

import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import { Button, Input, Modal } from '@/components';
import { formatGroupCodes } from '@/utils';
import type { ProjectDoorPosition, ProjectDoorPositionUpdate, ProjectFloor } from '@/types';

interface PositionEditModalProps {
  /** Cửa đơn, hoặc cửa đại diện (id nhỏ nhất) của card gộp */
  position: ProjectDoorPosition | null;
  /** Mã mọi cửa trong card; từ 2 mã trở lên là sửa cả nhóm (ẩn ô mã, đổi mã từng cửa ở drawer) */
  groupCodes?: string[];
  floors: ProjectFloor[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (posId: number, payload: ProjectDoorPositionUpdate) => void;
}

export function PositionEditModal(props: PositionEditModalProps) {
  // Mở lại cho cửa khác (hoặc đóng rồi mở) thì dựng lại form với giá trị mới
  return <PositionEditModalInner key={props.position?.id ?? 'none'} {...props} />;
}

function PositionEditModalInner({
  position,
  groupCodes = [],
  floors,
  isSubmitting,
  onClose,
  onSubmit,
}: PositionEditModalProps) {
  const [code, setCode] = useState(position?.code ?? '');
  const [description, setDescription] = useState(position?.description || '');
  const [floorId, setFloorId] = useState<number>(position?.floorId ?? 0);
  const [doorType, setDoorType] = useState(position?.doorType || 'door');
  const [width, setWidth] = useState(position?.width ?? 0);
  const [height, setHeight] = useState(position?.height ?? 0);

  const isGroupEdit = groupCodes.length > 1;

  const handleSave = () => {
    if (!position) return;
    onSubmit(position.id, {
      code: isGroupEdit ? undefined : code.trim(),
      description: description.trim() || undefined,
      floorId,
      doorType,
      width: Number(width),
      height: Number(height),
      revision: position.revision,
    });
  };

  return (
    <Modal
      isOpen={Boolean(position)}
      onClose={onClose}
      title={
        isGroupEdit
          ? `Chỉnh sửa ${groupCodes.length} cửa trong nhóm`
          : `Chỉnh sửa thông tin cửa - ${position?.code || ''}`
      }
      className="max-w-md w-full"
    >
      <div className="space-y-3.5">
        {isGroupEdit && (
          <div className="flex items-start gap-2 rounded-control border border-primary/20 bg-primary/5 p-2.5 text-xs text-slate-700">
            <Layers size={14} className="mt-0.5 shrink-0 text-primary" />
            <span className="min-w-0 [overflow-wrap:anywhere]" title={formatGroupCodes(groupCodes).full}>
              Áp dụng cho <strong>{groupCodes.length} cửa</strong>: {formatGroupCodes(groupCodes).text}. Muốn đổi mã
              từng cửa, mở &quot;Quản lý cửa trong nhóm&quot;.
            </span>
          </div>
        )}
        <div className={isGroupEdit ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-2 gap-3'}>
          {!isGroupEdit && (
            <Input
              label="Mã cửa (Code) *"
              placeholder="VD: D1-01"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              fullWidth
            />
          )}
          <div className="flex flex-col gap-1.5 w-full">
            <label className="text-xs font-semibold text-gray-700 select-none">
              Tầng bố trí *
            </label>
            <select
              value={floorId}
              onChange={(e) => setFloorId(Number(e.target.value))}
              className="w-full h-10 px-3 text-base md:text-sm bg-white border border-gray-200 rounded-control outline-none hover:border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 text-gray-900 transition-all duration-200"
            >
              {floors.map((fl) => (
                <option key={fl.id} value={fl.id}>
                  {fl.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 items-start">
          <Input
            label="Mô tả"
            placeholder="VD: Cửa đi phòng khách"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            fullWidth
          />
          <div className="flex flex-col gap-1.5 w-full">
            <label className="text-xs font-semibold text-gray-700 select-none">
              Loại cửa
            </label>
            <select
              value={doorType}
              onChange={(e) => setDoorType(e.target.value)}
              className="w-full h-10 px-3 text-base md:text-sm bg-white border border-gray-200 rounded-control outline-none hover:border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 text-gray-900 transition-all duration-200"
            >
              <option value="door">Cửa đi</option>
              <option value="window">Cửa sổ</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            type="number"
            label="Chiều rộng (mm) *"
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
            min={100}
            fullWidth
          />
          <Input
            type="number"
            label="Chiều cao (mm) *"
            value={height}
            onChange={(e) => setHeight(Number(e.target.value))}
            min={100}
            fullWidth
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <Button variant="outline" size="sm" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={(!isGroupEdit && !code.trim()) || width <= 0 || height <= 0 || isSubmitting}
            loading={isSubmitting}
            onClick={handleSave}
          >
            Lưu thay đổi
          </Button>
        </div>
      </div>
    </Modal>
  );
}

