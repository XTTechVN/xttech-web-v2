'use client';

import { useMemo, useRef, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  getProjectFloors,
  createProjectFloor,
  deleteProjectFloor,
  getProjectPositions,
  bulkCreateProjectPositions,
  createProjectPosition,
  updateProjectPosition,
  deleteProjectPosition,
  duplicateProjectPosition,
  measureProjectPosition,
  getProjectPosition,
} from '@/actions';
import {
  applyTemplateKeepingDesign,
  resetStudioCatalogCache,
  type DoorStudioModalSaveData,
  type StudioDesignSnapshot,
  type TemplateTransferMode,
} from '@/components/door-studio';
import type {
  Door,
  ProjectDoorPosition,
  MeasurePositionResponse,
  ProjectDoorPositionUpdate,
} from '@/types';
import { usePositionPreviewSync } from '@/hooks';
import queryClient from '@/utils/query';
import { groupPositions, showErrorToast } from '@/utils';
import {
  generateNextPositionCode,
  type PositionDrawInitPayload,
} from '../modals/position-draw-init-modal';
import type { PendingTemplateChoice } from '../template-size-choice-dialog';

export function useProjectPositions(projectId: number) {
  const { sync: syncPositionPreviews } = usePositionPreviewSync(projectId);
  const [selectedFloorId, setSelectedFloorId] = useState<number | 'all'>('all');
  const [isDrawInitOpen, setIsDrawInitOpen] = useState(false);
  const [pendingDrawInit, setPendingDrawInit] = useState<PositionDrawInitPayload | null>(null);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [isStudioLoading, setIsStudioLoading] = useState(false);
  // Mỗi lần mở/đóng Studio tăng số phiên: kết quả tải của phiên cũ bị bỏ qua
  const studioSessionRef = useRef(0);
  const [studioInitialTab, setStudioInitialTab] = useState<'info' | 'draw'>('info');
  const [studioDoor, setStudioDoor] = useState<Door | null>(null);
  const [editingStudioPosition, setEditingStudioPosition] = useState<ProjectDoorPosition | null>(null);
  const [studioTemplateDoorId, setStudioTemplateDoorId] = useState<number | null>(null);
  const [studioTemplateDoorName, setStudioTemplateDoorName] = useState<string | null>(null);
  const [isReplaceTemplatePickerOpen, setIsReplaceTemplatePickerOpen] = useState(false);
  const studioDesignRef = useRef<StudioDesignSnapshot | null>(null);
  const [pendingTemplateChoice, setPendingTemplateChoice] = useState<PendingTemplateChoice | null>(null);

  const { data: floors = [], isLoading: isLoadingFloors } = useQuery({
    queryKey: ['project_floors', projectId],
    queryFn: () => getProjectFloors(projectId),
    enabled: Boolean(projectId),
  });

  const { data: positionsData, isLoading: isLoadingPositions } = useQuery({
    queryKey: ['project_positions', projectId],
    queryFn: () => getProjectPositions(projectId, { limit: 9999 }),
    enabled: Boolean(projectId),
  });

  const allPositions = useMemo(() => positionsData?.items || [], [positionsData]);

  // O(N) Map tính số lượng cửa theo từng tầng thay vì filter O(N*M) trong vòng lặp render
  const floorCountsMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const pos of allPositions) {
      if (pos.floorId != null) {
        map.set(pos.floorId, (map.get(pos.floorId) ?? 0) + 1);
      }
    }
    return map;
  }, [allPositions]);

  // Card = 1 cửa đơn hoặc N cửa cùng nhóm. Số liệu hiển thị tính theo CỬA, kèm số card.
  const allCards = useMemo(() => groupPositions(allPositions), [allPositions]);

  const floorCardCountsMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const card of allCards) {
      const floorId = card.representative.floorId;
      if (floorId != null) map.set(floorId, (map.get(floorId) ?? 0) + 1);
    }
    return map;
  }, [allCards]);

  const cards = useMemo(() => {
    if (selectedFloorId === 'all') return allCards;
    return allCards.filter((card) => card.representative.floorId === selectedFloorId);
  }, [allCards, selectedFloorId]);

  const positions = useMemo(() => {
    if (selectedFloorId === 'all') return allPositions;
    return allPositions.filter((pos) => pos.floorId === selectedFloorId);
  }, [allPositions, selectedFloorId]);

  const currentFloorName = useMemo(() => {
    if (selectedFloorId === 'all') return 'Tất cả các tầng';
    return floors.find((f) => f.id === selectedFloorId)?.name || 'Tầng đã chọn';
  }, [floors, selectedFloorId]);

  const invalidatePositionsAndProject = () => {
    queryClient.invalidateQueries({ queryKey: ['project_positions', projectId] });
    queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
    queryClient.invalidateQueries({ queryKey: ['project_overview', projectId] });
    queryClient.invalidateQueries({ queryKey: ['project_quotation_active', projectId] });
    queryClient.invalidateQueries({ queryKey: ['project_quotation_sheet', projectId] });
    queryClient.invalidateQueries({ queryKey: ['project_quotations', projectId] });
    queryClient.invalidateQueries({ queryKey: ['progress_matrix', projectId] });
    queryClient.invalidateQueries({ queryKey: ['design_options', projectId] });
    queryClient.invalidateQueries({ queryKey: ['position_bom_status', projectId] });
  };

  const createFloorMutation = useMutation({
    mutationFn: (name: string) => createProjectFloor(projectId, { name: name.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project_floors', projectId] });
      toast.success('Thêm tầng thành công');
    },
    onError: (err) => showErrorToast(err, 'Lỗi khi thêm tầng'),
  });

  const deleteFloorMutation = useMutation({
    mutationFn: (floorId: number) => deleteProjectFloor(projectId, floorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project_floors', projectId] });
      toast.success('Xóa tầng thành công');
      if (selectedFloorId !== 'all') setSelectedFloorId('all');
    },
    onError: (err) => showErrorToast(err, 'Không thể xóa tầng (có thể đang có cửa)'),
  });

  const duplicatePositionMutation = useMutation({
    mutationFn: (pos: ProjectDoorPosition) => duplicateProjectPosition(projectId, pos.id),
    onSuccess: (newPos) => {
      invalidatePositionsAndProject();
      toast.success(`Đã nhân bản vị trí cửa (${newPos.code})`);
    },
    onError: (err) => showErrorToast(err, 'Lỗi nhân bản'),
  });

  const deletePositionMutation = useMutation({
    mutationFn: (posId: number) => deleteProjectPosition(projectId, posId),
    onSuccess: () => {
      invalidatePositionsAndProject();
      toast.success('Xóa vị trí cửa thành công');
    },
    onError: (err) => showErrorToast(err, 'Lỗi xóa vị trí cửa'),
  });

  const updatePositionMutation = useMutation({
    mutationFn: ({ posId, data }: { posId: number; data: ProjectDoorPositionUpdate }) =>
      updateProjectPosition(projectId, posId, data),
    onSuccess: () => {
      invalidatePositionsAndProject();
      toast.success('Cập nhật thông tin cửa thành công');
    },
    onError: (err) => showErrorToast(err, 'Lỗi khi cập nhật thông tin cửa'),
  });

  const measurePositionMutation = useMutation({
    mutationFn: ({
      posId,
      width,
      height,
      measureNote,
    }: {
      posId: number;
      width: number;
      height: number;
      measureNote?: string;
    }) =>
      measureProjectPosition(projectId, posId, {
        width,
        height,
        measureNote,
      }),
    onSuccess: (res: MeasurePositionResponse) => {
      invalidatePositionsAndProject();
      queryClient.invalidateQueries({ queryKey: ['progress_matrix', projectId] });
      if (res.toleranceExceeded && res.warningMessage) {
        toast.error('Dung sai vượt ngưỡng hợp đồng!', { duration: 5000 });
      } else {
        toast.success('Đã lưu số đo thực tế');
      }
      if (res.detachedFromGroup) {
        toast(`Cửa ${res.positionCode} có kích thước khác nhóm nên đã tách khỏi nhóm.`, {
          icon: 'ℹ️',
          duration: 6000,
        });
      }
    },
    onError: (err) => showErrorToast(err, 'Lỗi lưu kích thước đo đạc'),
  });

  const handleConfirmDrawInit = (payload: PositionDrawInitPayload) => {
    resetStudioCatalogCache();
    studioSessionRef.current += 1;
    setIsStudioLoading(false);
    setIsDrawInitOpen(false);
    setEditingStudioPosition(null);
    setPendingDrawInit(payload);
    setStudioTemplateDoorId(null);
    setStudioTemplateDoorName(null);
    setStudioInitialTab('draw');
    setStudioDoor({
      id: 0,
      name: payload.description || payload.code,
      code: payload.code,
      type: payload.doorType || 'casement_door',
      doorSeriesId: payload.doorSeriesId,
      doorSeries: payload.doorSeries,
      imagePath: null,
      specification: '',
      systemConfig: {
        w: payload.width,
        h: payload.height,
        width: payload.width,
        height: payload.height,
        brandId: payload.brandId,
        seriesId: payload.doorSeriesId,
        ...(payload.aluminumColor ? { aluminumColor: payload.aluminumColor } : {}),
      },
      createdAt: '',
      updatedAt: '',
    });
    setIsStudioOpen(true);
  };

  const loadStudioPosition = (pos: ProjectDoorPosition) => {
    setPendingDrawInit(null);
    setEditingStudioPosition(pos);
    setStudioInitialTab(pos.fulfillmentType === 'outsourced' ? 'draw' : 'info');
    setStudioTemplateDoorId(pos.templateDoorId ?? pos.templateDoor?.id ?? null);
    setStudioTemplateDoorName(pos.templateDoor?.name || pos.description || pos.code);
    const sc = (pos.systemConfig || {}) as Record<string, unknown>;
    const hasConfiguredColor =
      Boolean(String(sc.aluminumColor || '').trim()) ||
      Boolean(String(sc.surface_color || '').trim());
    const initialAluminumColor =
      !hasConfiguredColor && pos.color?.colorHex ? pos.color.colorHex.trim() : undefined;
    setStudioDoor({
      id: pos.id,
      name: pos.description || pos.code,
      code: pos.code,
      type: pos.doorType || 'door',
      doorSeriesId: pos.doorSeriesId || undefined,
      colorId: pos.colorId ?? pos.color?.id ?? null,
      imagePath: null,
      specification: pos.measureNote ?? '',
      systemConfig: {
        ...sc,
        w: pos.width,
        h: pos.height,
        ...(initialAluminumColor ? { aluminumColor: initialAluminumColor } : {}),
      },
      createdAt: '',
      updatedAt: '',
    });
  };

  // Mở khung ngay, chỉ nạp Studio từ bản vừa tải. Tải lỗi thì đóng: lưu từ bản cache cũ có thể mất dữ liệu
  const handleOpenStudioForPosition = async (pos: ProjectDoorPosition) => {
    resetStudioCatalogCache();
    const session = ++studioSessionRef.current;
    setPendingDrawInit(null);
    setEditingStudioPosition(null);
    setStudioDoor(null);
    setStudioInitialTab(pos.fulfillmentType === 'outsourced' ? 'draw' : 'info');
    setIsStudioLoading(true);
    setIsStudioOpen(true);
    try {
      const latest = await getProjectPosition(projectId, pos.id);
      if (session !== studioSessionRef.current) return;
      loadStudioPosition(latest);
      setIsStudioLoading(false);
    } catch (err) {
      if (session !== studioSessionRef.current) return;
      showErrorToast(err, 'Không tải được thiết kế cửa');
      handleCloseStudio();
    }
  };

  const handleCloseStudio = () => {
    studioSessionRef.current += 1;
    setIsStudioLoading(false);
    setIsStudioOpen(false);
    setStudioDoor(null);
    setEditingStudioPosition(null);
    setPendingDrawInit(null);
    setStudioTemplateDoorId(null);
    setStudioTemplateDoorName(null);
    setPendingTemplateChoice(null);
    studioDesignRef.current = null;
  };

  /** Nhận bản vị trí mới sau khi đồng bộ BOM; không đổi `studioDoor` nên Studio không nạp lại */
  const handlePositionSynced = (position: ProjectDoorPosition) => {
    setEditingStudioPosition((current) => (current?.id === position.id ? position : current));
  };

  const handleOpenReplaceTemplatePicker = (design: StudioDesignSnapshot) => {
    studioDesignRef.current = design;
    setIsReplaceTemplatePickerOpen(true);
  };

  const applyPickedTemplate = (pickedDoor: Door, design: StudioDesignSnapshot, mode: TemplateTransferMode) => {
    const applied = applyTemplateKeepingDesign(
      (pickedDoor.systemConfig || {}) as Record<string, unknown>,
      design,
      mode
    );
    const currentCode =
      editingStudioPosition?.code ||
      studioDoor?.code ||
      pendingDrawInit?.code ||
      generateNextPositionCode(allPositions);

    setStudioTemplateDoorId(pickedDoor.id);
    setStudioTemplateDoorName(pickedDoor.name);
    setStudioDoor({
      id: editingStudioPosition?.id || 0,
      name: pickedDoor.name || editingStudioPosition?.description || pendingDrawInit?.description || currentCode,
      code: currentCode,
      type: pickedDoor.type || editingStudioPosition?.doorType || pendingDrawInit?.doorType || 'door',
      doorSeriesId: pickedDoor.doorSeriesId || editingStudioPosition?.doorSeriesId || pendingDrawInit?.doorSeriesId || undefined,
      doorSeries: pickedDoor.doorSeries || pendingDrawInit?.doorSeries,
      imagePath: pickedDoor.imagePath || null,
      specification: design.specification,
      systemConfig: applied.systemConfig,
      createdAt: '',
      updatedAt: '',
    });
    const isResized = applied.width !== design.w || applied.height !== design.h;
    toast.success(
      isResized
        ? `Đã áp dụng mẫu cửa: ${pickedDoor.name}. Kích thước đổi từ ${design.w}×${design.h} thành ${applied.width}×${applied.height} mm.`
        : `Đã áp dụng mẫu cửa: ${pickedDoor.name}`,
      isResized ? { duration: 6000 } : undefined
    );
    if (applied.lostFootGap) {
      toast(
        'Mẫu mới không có ô hở chân nên bản vẽ không còn phần hở chân. Cần giữ thì bấm "Thêm đố hở chân" ở ô fix sát sàn.',
        { duration: 8000 }
      );
    }
  };

  const handleSwitchStudioTemplateDoor = (pickedDoor: Door) => {
    const design = studioDesignRef.current;
    if ((!editingStudioPosition && !pendingDrawInit) || !design) return;
    studioDesignRef.current = null;

    const keepParts = applyTemplateKeepingDesign((pickedDoor.systemConfig || {}) as Record<string, unknown>, design);
    if (keepParts.width === design.w && keepParts.height === design.h) {
      applyPickedTemplate(pickedDoor, design, 'keepParts');
      return;
    }
    // Tổng W×H sẽ đổi: để người dùng chọn giữ từng phần hay giữ tổng trước khi áp mẫu
    setPendingTemplateChoice({
      door: pickedDoor,
      design,
      keepPartsSize: { width: keepParts.width, height: keepParts.height },
      keepSizeSize: { width: design.w, height: design.h },
    });
  };

  const handleChooseTemplateMode = (mode: TemplateTransferMode) => {
    if (!pendingTemplateChoice) return;
    const { door, design } = pendingTemplateChoice;
    setPendingTemplateChoice(null);
    applyPickedTemplate(door, design, mode);
  };

  const handleCancelTemplateChoice = () => setPendingTemplateChoice(null);

  const handleStudioCustomSave = async (saveData: DoorStudioModalSaveData) => {
    if (editingStudioPosition) {
      const isOutsourced = editingStudioPosition.fulfillmentType === 'outsourced';
      await updateProjectPosition(projectId, editingStudioPosition.id, {
        code: saveData.code.trim() || editingStudioPosition.code,
        width: saveData.width,
        height: saveData.height,
        doorType: saveData.type,
        description: saveData.name,
        // Chỉ gửi khi đổi để lịch sử cửa không ghi thay đổi rỗng; ghi chú là trường riêng của cửa đại diện
        measureNote:
          saveData.specification !== (editingStudioPosition.measureNote ?? '')
            ? saveData.specification
            : undefined,
        templateDoorId: isOutsourced
          ? undefined
          : studioTemplateDoorId ?? editingStudioPosition.templateDoorId ?? undefined,
        doorSeriesId: isOutsourced ? undefined : saveData.doorSeriesId || undefined,
        colorId: isOutsourced ? undefined : (saveData.colorId ?? undefined),
        visualMode: isOutsourced
          ? editingStudioPosition.customImagePath
            ? editingStudioPosition.visualMode
            : 'cad'
          : undefined,
        systemConfig: saveData.systemConfig,
      });
      invalidatePositionsAndProject();
      void syncPositionPreviews();
      const groupSize =
        allCards.find((card) => card.representative.id === editingStudioPosition.id)?.members.length ?? 1;
      const groupNote = groupSize > 1 ? ` (áp dụng cho ${groupSize} cửa trong nhóm)` : '';
      toast.success(
        `${isOutsourced ? 'Đã lưu phác thảo 2D cửa NCC' : 'Đã cập nhật bản vẽ vị trí cửa dự án'}${groupNote}`,
      );
      return;
    }

    const finalCode = saveData.code.trim() || pendingDrawInit?.code || generateNextPositionCode(allPositions);
    const targetFloorId =
      pendingDrawInit?.floorId ?? (typeof selectedFloorId === 'number' ? selectedFloorId : floors[0]?.id);
    const quantity = pendingDrawInit?.quantity ?? 1;
    if (quantity > 1 && pendingDrawInit) {
      // Mã đầu có thể được sửa trong Studio; các mã còn lại giữ như đã nhập ở bước khởi tạo
      const codes = [finalCode, ...pendingDrawInit.codes.slice(1)];
      const createdList = await bulkCreateProjectPositions(projectId, {
        projectId,
        codes,
        groupDoors: pendingDrawInit.groupDoors,
        quantity,
        floorId: targetFloorId ? Number(targetFloorId) : undefined,
        templateDoorId: studioTemplateDoorId ?? undefined,
        description: saveData.name.trim() || pendingDrawInit.description || finalCode,
        doorType: saveData.type || pendingDrawInit?.doorType || 'casement_door',
        width: saveData.width,
        height: saveData.height,
        brandId: pendingDrawInit.brandId ?? studioDoor?.doorSeries?.brandId ?? undefined,
        doorSeriesId: saveData.doorSeriesId || pendingDrawInit.doorSeriesId || undefined,
        colorId: saveData.colorId ?? undefined,
        measureNote: saveData.specification || undefined,
        systemConfig: saveData.systemConfig,
      });
      invalidatePositionsAndProject();
      void syncPositionPreviews();
      toast.success(
        createdList[0]?.doorGroupId
          ? `Đã thêm ${createdList.length} cửa vào dự án (gộp 1 card)`
          : `Đã thêm ${createdList.length} cửa vào dự án`,
      );
      return;
    }
    const created = await createProjectPosition(projectId, {
      projectId,
      code: finalCode,
      floorId: targetFloorId ? Number(targetFloorId) : undefined,
      templateDoorId: studioTemplateDoorId ?? undefined,
      description: saveData.name.trim() || pendingDrawInit?.description || finalCode,
      doorType: saveData.type || pendingDrawInit?.doorType || 'casement_door',
      width: saveData.width,
      height: saveData.height,
      brandId: pendingDrawInit?.brandId ?? studioDoor?.doorSeries?.brandId ?? undefined,
      doorSeriesId: saveData.doorSeriesId || pendingDrawInit?.doorSeriesId || undefined,
      colorId: saveData.colorId ?? undefined,
      systemConfig: saveData.systemConfig,
    });
    // API tạo 1 cửa chưa nhận ghi chú nên ghi bổ sung ngay sau khi tạo
    if (saveData.specification) {
      await updateProjectPosition(projectId, created.id, { measureNote: saveData.specification });
    }
    invalidatePositionsAndProject();
    void syncPositionPreviews();
    toast.success(`Đã thêm cửa ${created.code} vào dự án`);
  };

  const hasOutsourcedDoors = useMemo(
    () => allPositions.some((pos) => pos.fulfillmentType === 'outsourced'),
    [allPositions],
  );

  return {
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
    invalidatePositionsAndProject,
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
  };
}

