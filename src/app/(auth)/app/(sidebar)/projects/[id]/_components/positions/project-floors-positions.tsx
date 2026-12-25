'use client';

import React, { useMemo, useState } from 'react';
import { DoorStudioModal } from '@/components';
import { useCan } from '@/hooks';
import type { ProjectDoorPosition, ProjectFloor } from '@/types';
import { SupplierQuoteUpdateModal } from '../shared';
import { FloorSidebar } from './components/floor-sidebar';
import { PositionApexBanner } from './components/position-apex-banner';
import { PositionBomStaleBanner } from './components/position-bom-stale-banner';
import { PositionCard } from './components/position-card';
import { PositionSupplierPriceDrawer } from './components/position-supplier-price-drawer';
import { PositionGroupDialogs } from './components/position-group-dialogs';
import { PositionHistoryTimeline } from './components/position-history';
import { PositionsEmptyState } from './components/positions-empty-state';
import { PositionsHeaderBar } from './components/positions-header-bar';
import { usePositionBomSync } from './hooks/use-position-bom-sync';
import { usePositionGroupActions } from './hooks/use-position-group-actions';
import { useProjectPositions } from './hooks/use-project-positions';
import { ConfirmDeleteModal } from './modals/confirm-delete-modal';
import { FloorCreateModal } from './modals/floor-create-modal';
import { OutsourcedRfqModal } from './modals/outsourced-rfq-modal';
import { PositionDrawInitModal } from './modals/position-draw-init-modal';
import { PositionEditModal } from './modals/position-edit-modal';
import { PositionMeasureModal } from './modals/position-measure-modal';
import { PositionQrModal } from './modals/position-qr-modal';
import { SupplierDoorPickerModal } from './modals/supplier-door-picker-modal';
import { TemplateDoorPickerModal } from './template-door-picker-modal';
import { TemplateSizeChoiceDialog } from './template-size-choice-dialog';

interface ProjectFloorsPositionsProps {
  projectId: number;
}

export function ProjectFloorsPositions({ projectId }: ProjectFloorsPositionsProps) {
  const {
    floors,
    allPositions,
    positions,
    allCards,
    cards,
    hasOutsourcedDoors,
    floorCountsMap,
    floorCardCountsMap,
    selectedFloorId,
    setSelectedFloorId,
    currentFloorName,
    isLoadingFloors,
    isLoadingPositions,
    createFloorMutation,
    deleteFloorMutation,
    duplicatePositionMutation,
    deletePositionMutation,
    updatePositionMutation,
    measurePositionMutation,
    isDrawInitOpen,
    setIsDrawInitOpen,
    pendingDrawInit,
    isStudioOpen,
    isStudioLoading,
    handlePositionSynced,
    studioInitialTab,
    studioDoor,
    editingStudioPosition,
    studioTemplateDoorName,
    isReplaceTemplatePickerOpen,
    setIsReplaceTemplatePickerOpen,
    handleOpenReplaceTemplatePicker,
    handleConfirmDrawInit,
    handleOpenStudioForPosition,
    handleCloseStudio,
    handleSwitchStudioTemplateDoor,
    pendingTemplateChoice,
    handleChooseTemplateMode,
    handleCancelTemplateChoice,
    handleStudioCustomSave,
    invalidatePositionsAndProject,
  } = useProjectPositions(projectId);
  const groupActions = usePositionGroupActions(projectId, invalidatePositionsAndProject);
  const { can } = useCan();
  const bomSync = usePositionBomSync(projectId, editingStudioPosition, handlePositionSynced);
  const staleBom = bomSync.staleStatus;

  const [isFloorModalOpen, setIsFloorModalOpen] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isSupplierPickerOpen, setIsSupplierPickerOpen] = useState(false);
  const [isRfqModalOpen, setIsRfqModalOpen] = useState(false);
  const [quoteModalPos, setQuoteModalPos] = useState<ProjectDoorPosition | null>(null);
  const [priceDrawerId, setPriceDrawerId] = useState<number | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [measuringIds, setMeasuringIds] = useState<number[] | null>(null);
  const [qrIds, setQrIds] = useState<number[] | null>(null);
  const [floorToDelete, setFloorToDelete] = useState<ProjectFloor | null>(null);
  const [positionToDelete, setPositionToDelete] = useState<ProjectDoorPosition | null>(null);

  // Tra lại từ dữ liệu mới nhất (không giữ ảnh chụp cũ) để revision và danh sách cửa luôn đúng sau khi tải lại
  const editingGroup = useMemo(() => allCards.find((card) => card.key === editingKey) ?? null, [allCards, editingKey]);
  const measuringPositions = useMemo(() => {
    const list = measuringIds ? allPositions.filter((p) => measuringIds.includes(p.id)) : [];
    return list.length ? list : null;
  }, [allPositions, measuringIds]);
  const qrPositions = useMemo(() => {
    const list = qrIds ? allPositions.filter((p) => qrIds.includes(p.id)) : [];
    return list.length ? list : null;
  }, [allPositions, qrIds]);

  const isStudioSketchMode = editingStudioPosition?.fulfillmentType === 'outsourced';
  const studioBrandId = editingStudioPosition?.brandId ?? pendingDrawInit?.brandId ?? studioDoor?.doorSeries?.brandId ?? null;
  const studioSeriesId = studioDoor?.doorSeriesId ?? editingStudioPosition?.doorSeriesId ?? pendingDrawInit?.doorSeriesId ?? null;

  return (
    <div className="flex flex-col md:flex-row items-start gap-4">
      <FloorSidebar
        floors={floors}
        selectedFloorId={selectedFloorId}
        totalCount={allPositions.length}
        totalCardCount={allCards.length}
        floorCountsMap={floorCountsMap}
        floorCardCountsMap={floorCardCountsMap}
        isLoading={isLoadingFloors}
        onSelectFloor={setSelectedFloorId}
        onAddFloorClick={() => setIsFloorModalOpen(true)}
        onDeleteFloor={(floor) => setFloorToDelete(floor)}
      />

      <div className="flex-1 w-full bg-white rounded-block border border-slate-200/80 p-4 shadow-2xs space-y-4">
        <PositionsHeaderBar
          positionsCount={positions.length}
          cardsCount={cards.length}
          currentFloorName={currentFloorName}
          hasOutsourcedDoors={hasOutsourcedDoors}
          onOpenDrawInit={() => setIsDrawInitOpen(true)}
          onOpenTemplatePicker={() => setIsPickerOpen(true)}
          onOpenSupplierPicker={() => setIsSupplierPickerOpen(true)}
          onOpenRfqModal={() => setIsRfqModalOpen(true)}
        />

        <PositionApexBanner projectId={projectId} positions={allPositions} />

        {isLoadingPositions ? (
          <div className="py-16 text-center text-xs text-slate-400">Đang tải dữ liệu cửa...</div>
        ) : cards.length === 0 ? (
          <PositionsEmptyState
            currentFloorName={currentFloorName}
            onOpenSupplierPicker={() => setIsSupplierPickerOpen(true)}
            onOpenDrawInit={() => setIsDrawInitOpen(true)}
            onOpenTemplatePicker={() => setIsPickerOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] gap-4">
            {cards.map((card) => (
              <PositionCard
                key={card.key}
                group={card}
                isDuplicating={duplicatePositionMutation.isPending}
                onOpenStudio={handleOpenStudioForPosition}
                onOpenSupplierQuote={setQuoteModalPos}
                onOpenSupplierPrice={(pos) => setPriceDrawerId(pos.id)}
                onManageGroup={(g) => groupActions.setMembersGroupId(g.groupId)}
                onEdit={(g) => setEditingKey(g.key)}
                onMeasure={(g) => setMeasuringIds(g.members.map((p) => p.id))}
                onQrCode={(g) => setQrIds(g.members.map((p) => p.id))}
                onDuplicate={(g) =>
                  g.groupId && g.members.length > 1
                    ? groupActions.setDuplicateGroupId(g.groupId)
                    : duplicatePositionMutation.mutate(g.representative)
                }
                onDelete={(g) =>
                  g.groupId && g.members.length > 1
                    ? groupActions.setGroupToDelete(g)
                    : setPositionToDelete(g.representative)
                }
              />
            ))}
          </div>
        )}
      </div>

      <PositionDrawInitModal
        isOpen={isDrawInitOpen}
        onClose={() => setIsDrawInitOpen(false)}
        projectId={projectId}
        floors={floors}
        selectedFloorId={selectedFloorId}
        existingPositions={allPositions}
        onConfirm={handleConfirmDrawInit}
      />

      <TemplateDoorPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        projectId={projectId}
        floors={floors}
        selectedFloorId={selectedFloorId}
        existingPositions={allPositions}
      />

      <SupplierDoorPickerModal
        isOpen={isSupplierPickerOpen}
        onClose={() => setIsSupplierPickerOpen(false)}
        projectId={projectId}
        floors={floors}
        selectedFloorId={selectedFloorId}
        existingPositions={allPositions}
        onOpenSketchAfterCreate={handleOpenStudioForPosition}
      />

      <OutsourcedRfqModal isOpen={isRfqModalOpen} onClose={() => setIsRfqModalOpen(false)} projectId={projectId} positions={allPositions} />

      <SupplierQuoteUpdateModal
        isOpen={Boolean(quoteModalPos)}
        onClose={() => setQuoteModalPos(null)}
        projectId={projectId}
        position={quoteModalPos}
      />

      <PositionSupplierPriceDrawer
        projectId={projectId}
        position={allPositions.find((p) => p.id === priceDrawerId) ?? null}
        onClose={() => setPriceDrawerId(null)}
      />

      <PositionEditModal
        position={editingGroup?.representative ?? null}
        groupCodes={editingGroup?.members.map((p) => p.code)}
        floors={floors}
        isSubmitting={updatePositionMutation.isPending}
        onClose={() => setEditingKey(null)}
        onSubmit={(posId, data) => updatePositionMutation.mutate({ posId, data }, { onSuccess: () => setEditingKey(null) })}
      />

      <FloorCreateModal
        isOpen={isFloorModalOpen}
        isSubmitting={createFloorMutation.isPending}
        onClose={() => setIsFloorModalOpen(false)}
        onSubmit={(name) => createFloorMutation.mutate(name, { onSuccess: () => setIsFloorModalOpen(false) })}
      />

      <PositionMeasureModal
        positions={measuringPositions}
        isSubmitting={measurePositionMutation.isPending}
        onClose={() => setMeasuringIds(null)}
        onMeasure={(payload, onSuccess) => measurePositionMutation.mutate(payload, { onSuccess })}
      />

      <PositionQrModal positions={qrPositions} onClose={() => setQrIds(null)} />

      <PositionGroupDialogs
        floors={floors}
        allPositions={allPositions}
        allCards={allCards}
        actions={groupActions}
        onMeasure={(pos) => setMeasuringIds([pos.id])}
        onQrCode={(pos) => setQrIds([pos.id])}
        onSupplierQuote={setQuoteModalPos}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(floorToDelete)}
        title="Xác nhận xóa tầng"
        description={
          <>
            Bạn có chắc chắn muốn xóa tầng <strong className="text-slate-900 font-semibold">{floorToDelete?.name}</strong>?
          </>
        }
        isPending={deleteFloorMutation.isPending}
        onClose={() => setFloorToDelete(null)}
        onConfirm={() => {
          if (floorToDelete) {
            deleteFloorMutation.mutate(floorToDelete.id, { onSettled: () => setFloorToDelete(null) });
          }
        }}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(positionToDelete)}
        title="Xác nhận xóa vị trí cửa"
        description={
          <>
            Bạn có chắc chắn muốn xóa vị trí cửa <strong className="text-slate-900 font-semibold">{positionToDelete?.code}</strong>
            {positionToDelete?.description ? ` (${positionToDelete.description})` : ''}?
          </>
        }
        isPending={deletePositionMutation.isPending}
        onClose={() => setPositionToDelete(null)}
        onConfirm={() => {
          if (positionToDelete) {
            deletePositionMutation.mutate(positionToDelete.id, { onSettled: () => setPositionToDelete(null) });
          }
        }}
      />

      <DoorStudioModal
        isOpen={isStudioOpen}
        isLoading={isStudioLoading}
        warningTabs={staleBom ? ['config', 'bom'] : undefined}
        renderTabBanner={
          staleBom
            ? (hasUnsavedChanges) => (
                <PositionBomStaleBanner
                  status={staleBom}
                  hasUnsavedChanges={hasUnsavedChanges}
                  isSyncing={bomSync.isSyncing}
                  onSync={bomSync.sync}
                />
              )
            : undefined
        }
        onClose={handleCloseStudio}
        door={studioDoor}
        defaultBrandId={studioBrandId}
        initialTab={studioInitialTab}
        sketchMode={isStudioSketchMode}
        templateDoorName={studioTemplateDoorName}
        onOpenTemplatePicker={isStudioSketchMode ? undefined : handleOpenReplaceTemplatePicker}
        onCustomSave={handleStudioCustomSave}
        apexContext={{
          projectId,
          positionId: editingStudioPosition?.id ?? null,
          revision: editingStudioPosition?.revision ?? null,
          glassId: editingStudioPosition?.glassId ?? null,
        }}
        historyContent={
          editingStudioPosition && can('project_door_position:read') ? (
            <PositionHistoryTimeline
              key={editingStudioPosition.id}
              projectId={projectId}
              positionId={editingStudioPosition.id}
            />
          ) : undefined
        }
      />

      <TemplateDoorPickerModal
        isOpen={isReplaceTemplatePickerOpen}
        onClose={() => setIsReplaceTemplatePickerOpen(false)}
        projectId={projectId}
        defaultBrandId={studioBrandId}
        defaultSeriesId={studioSeriesId}
        onSelectDoor={handleSwitchStudioTemplateDoor}
      />

      <TemplateSizeChoiceDialog
        choice={pendingTemplateChoice}
        onChoose={handleChooseTemplateMode}
        onCancel={handleCancelTemplateChoice}
      />
    </div>
  );
}
