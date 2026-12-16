'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useCan } from '@/hooks';
import { cn } from '@/utils/cn';
import type {
  ProgressMatrixItem,
  ProgressStepCode,
  ProjectDoorPosition,
  ProjectProgressMatrix,
} from '@/types';
import { ProgressUpdateModal } from '../modals/progress-update-modal';
import { RevertProgressModal } from '../modals/revert-progress-modal';
import { useAdvanceProgress, useProgressSelection } from '../hooks';
import {
  DISPLAY_STEPS_ORDER,
  mapToStandardProgressStep,
  PROGRESS_STEP_LABEL,
  resolveDailyProgressActionState,
  STEP_SECTION_CONFIG,
} from '../utils';
import { DailyProgressActionBar } from './daily-progress-action-bar';
import { DoorProgressCard } from './door-progress-card';

interface DailyProgressPanelProps {
  projectId: number;
  matrix?: ProjectProgressMatrix;
  positions?: ProjectDoorPosition[];
  isLoading: boolean;
  /** Mở hộp thoại hủy cả lệnh (state nằm ở component cha). */
  onRequestCancelOrder: (orderId: number) => void;
}

export function DailyProgressPanel({
  projectId,
  matrix,
  positions = [],
  isLoading,
  onRequestCancelOrder,
}: DailyProgressPanelProps) {
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isRevertModalOpen, setIsRevertModalOpen] = useState(false);
  const { can } = useCan();

  // Cửa nhập NCC chuyển sang bước "đang sản xuất" = mua hàng, cần đúng quyền đặt mốc này
  const canManageOutsourcedProcurement = can('door_progress:set_status:producing');

  const matrixItemMap = useMemo(() => {
    const map = new Map<number, ProgressMatrixItem>();
    matrix?.items?.forEach((item) => map.set(item.positionId, item));
    return map;
  }, [matrix]);

  const getDoorStatus = useCallback(
    (pos: ProjectDoorPosition): string => matrixItemMap.get(pos.id)?.currentStatus || pos.status || 'draft',
    [matrixItemMap],
  );

  const matrixItems = useMemo(() => matrix?.items ?? [], [matrix]);
  const {
    selectedIds,
    selectedPositions,
    selectedStep,
    lowestStep,
    isMixedStep,
    conflictOrderIds,
    toggleSelect,
    select,
    replace,
    clear,
    checkRevertAllowed,
  } = useProgressSelection({ positions, matrixItems, matrixItemMap, getDoorStatus });

  const advance = useAdvanceProgress(projectId, clear);

  const groupedDoors = useMemo(() => {
    const groups = new Map<string, ProjectDoorPosition[]>();
    positions.forEach((pos) => {
      const status = mapToStandardProgressStep(getDoorStatus(pos));
      const list = groups.get(status) ?? [];
      list.push(pos);
      groups.set(status, list);
    });
    return groups;
  }, [positions, getDoorStatus]);

  const actionState = useMemo(
    () =>
      resolveDailyProgressActionState(
        selectedStep,
        selectedPositions,
        canManageOutsourcedProcurement,
        isMixedStep,
      ),
    [selectedStep, selectedPositions, canManageOutsourcedProcurement, isMixedStep],
  );

  const handleSelectAllInStep = (stepDoors: ProjectDoorPosition[]) => {
    const stepDoorIds = stepDoors.map((d) => d.id);
    const isAllSelected = stepDoorIds.every((id) => selectedIds.includes(id));
    if (isAllSelected) select(selectedIds.filter((id) => !stepDoorIds.includes(id)));
    else replace(Array.from(new Set(stepDoorIds)));
  };

  const handleSelectOutsourcedSurveyed = (stepDoors: ProjectDoorPosition[]) => {
    const outsourcedIds = stepDoors
      .filter((d) => d.fulfillmentType === 'outsourced')
      .map((d) => d.id);
    if (outsourcedIds.length === 0) return;
    const isAllSelected = outsourcedIds.every((id) => selectedIds.includes(id));
    if (isAllSelected) select(selectedIds.filter((id) => !outsourcedIds.includes(id)));
    else replace(outsourcedIds);
  };

  if (isLoading) {
    return (
      <div className="py-12 text-center text-xs text-slate-400">Đang tải dữ liệu tiến độ...</div>
    );
  }

  if (positions.length === 0) {
    return (
      <div className="py-12 text-center text-xs text-slate-400">
        Dự án chưa có vị trí cửa nào để theo dõi tiến độ.
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {DISPLAY_STEPS_ORDER.map((stepKey) => {
        const stepDoors = groupedDoors.get(stepKey) || [];
        const hasDoors = stepDoors.length > 0;
        const config = STEP_SECTION_CONFIG[stepKey] || {
          label: PROGRESS_STEP_LABEL[stepKey as ProgressStepCode] || stepKey,
          badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
        };
        const totalArea = stepDoors.reduce((acc, cur) => acc + (cur.areaM2 || 0), 0);
        const isAllSelectedInGroup =
          hasDoors && stepDoors.every((d) => selectedIds.includes(d.id));
        const outsourcedInStep =
          stepKey === 'surveyed'
            ? stepDoors.filter((d) => d.fulfillmentType === 'outsourced')
            : [];

        return (
          <div key={stepKey} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  'rounded-control border px-2.5 py-1 text-xs font-semibold',
                  config.badgeClass,
                )}
              >
                {config.label}
              </span>
              <div className="h-px flex-1 bg-slate-200" />
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-slate-400">
                  {hasDoors ? `${stepDoors.length} mẫu · ${totalArea.toFixed(1)} m²` : '0 mẫu'}
                </span>
                {outsourcedInStep.length > 0 && canManageOutsourcedProcurement && (
                  <button
                    type="button"
                    onClick={() => handleSelectOutsourcedSurveyed(stepDoors)}
                    className="cursor-pointer rounded-control border border-primary/25 bg-primary/5 px-2 py-0.5 text-xs font-semibold text-primary hover:bg-primary/10"
                  >
                    Chọn nhanh cửa NCC ({outsourcedInStep.length})
                  </button>
                )}
                {hasDoors && stepKey !== 'accepted' && (
                  <button
                    type="button"
                    onClick={() => handleSelectAllInStep(stepDoors)}
                    className="cursor-pointer text-xs font-semibold text-primary hover:underline"
                  >
                    {isAllSelectedInGroup ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                  </button>
                )}
              </div>
            </div>

            {hasDoors ? (
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {stepDoors.map((door) => {
                  const item = matrixItemMap.get(door.id);
                  const orderId = item?.productionOrderId ?? null;
                  return (
                    <DoorProgressCard
                      key={door.id}
                      position={door}
                      matrixItem={item}
                      isSelected={selectedIds.includes(door.id)}
                      isOrderConflict={orderId != null && conflictOrderIds.has(orderId)}
                      onToggle={toggleSelect}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="rounded-control border border-dashed border-slate-200 bg-slate-50/60 py-4 text-center text-xs text-slate-400">
                Không có cửa nào trong giai đoạn này
              </div>
            )}
          </div>
        );
      })}

      {selectedIds.length > 0 && selectedStep && (
        <DailyProgressActionBar
          selectedCount={selectedIds.length}
          selectedStep={selectedStep}
          isMixedStep={isMixedStep}
          nextStep={actionState.nextStep}
          isOutsourcedOnly={actionState.isOutsourcedOnly}
          blockedHint={actionState.blockedHint}
          hideAdvanceButton={actionState.hideAdvanceButton}
          isPending={advance.isPending}
          canRevert={can('door_progress:revert')}
          onAdvance={() => {
            if (!actionState.nextStep || advance.isPending) return;
            advance.mutate({ positionIds: selectedIds, targetStep: actionState.nextStep });
          }}
          onOpenRevert={() => {
            if (checkRevertAllowed()) setIsRevertModalOpen(true);
          }}
          onClear={clear}
        />
      )}

      <RevertProgressModal
        projectId={projectId}
        isOpen={isRevertModalOpen}
        onClose={() => setIsRevertModalOpen(false)}
        selectedPositions={selectedPositions}
        currentStep={selectedStep ?? undefined}
        lowestStep={lowestStep ?? undefined}
        matrixItems={matrixItems}
        onRequestCancelOrder={(orderId) => {
          setIsRevertModalOpen(false);
          onRequestCancelOrder(orderId);
        }}
        onSuccess={clear}
      />

      <ProgressUpdateModal
        projectId={projectId}
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        selectedPositions={selectedPositions}
        currentStep={selectedStep ?? undefined}
        onSuccess={clear}
      />
    </div>
  );
}
