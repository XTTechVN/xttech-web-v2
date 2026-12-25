/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Door, DoorCreate, DoorUpdate, DoorCalculateRequest, DoorCalculateResponse, DoorSeries, SelectedAccessoryItem } from '@/types';
import { calculateDoor, createDoor, updateDoor, getDoorSeriesList, getProfileBars, getAccessoryCombos, getAccessories, getGlasses, getBrandColors, getBrands, } from '@/actions';
import type { DoorStudioModalSaveData } from '../studio-modal-types';
import { FrameShape, SashOpenType, SceneCellNode, StudioMainTab, FrameConfig, SashConfig, SlidingSashRole, SashVariantProfiles, DEFAULT_FRAME_CONFIG, DEFAULT_SASH_CONFIG, MullionInfo, MullionCutType, ColorSwatch, ALUMINUM_PALETTE, GlassGrilleConfig, } from '../studio-types';
import { ResizeSplitParams } from '../cad-engine/door-cad-renderer';
import { syncClusterReversalUpdate } from '../cad-engine/cad-reversal-utils';
import { updateNode, findNode, findParentNode, createDefaultRootCell, rescaleTree, ensureRootCellDimensions, applySashTypeToCluster, resizeCellInParent, isInsideSash, findEnclosingFrameUnit, resolveFlatSashMullionPositions, pickGlassConfig, isFootGapCell, getFootGapPairMins, } from '../utils/door-tree-utils';
import { normalizeFootGaps } from '../utils/foot-gap-utils';
import { useBalancedSplit } from './use-balanced-split';
import { useFootGap } from './use-foot-gap';
import { formatReferenceValue } from '../utils/mullion-reference-utils';
import { applyGlassVisualToTree } from '../utils/glass-visual-utils';
import {
  inferSashFamilyFromSashType,
  normalizeInitialFrameConfig,
  normalizeInitialSashConfig,
  resolveStudioColorId,
  systemConfigToStudioState,
  usesGlass,
  type StudioApexOverride,
  type StudioEditorState,
} from '../utils/studio-state';
import {
  findStudioProfile,
  isSameProfileId,
  expandStudioProfilesWithCombine,
  type StudioProfileId,
} from '../utils/profile-combine-utils';
import { useMutation, useQuery } from '@tanstack/react-query';
import queryClient from '@/utils/query';
import { COPY_ON_SAVE_TOAST } from '@/components/catalog';
import { useCatalogReadOnly } from '@/hooks';
import toast from 'react-hot-toast';
import { applyAlignedMullionMove } from '../utils/aligned-mullion-utils';
import { showErrorToast } from '@/utils';
import { clampComboQty } from '../panels/accessories/types';
import { syncAutoQuantities, toComboSettingsPayload, useComboSettings } from './use-combo-settings';

interface UseDoorStudioStateProps {
  isOpen: boolean;
  onClose: () => void;
  door?: Door | null;
  defaultBrandId?: number | null;
  initialTab?: StudioMainTab;
  sketchMode?: boolean;
  /** Cửa đang mở có nội dung lịch sử thì hiện thêm tab Lịch sử */
  hasHistory?: boolean;
  onSaveSuccess?: (savedDoor: Door) => void;
  onCustomSave?: (data: DoorStudioModalSaveData) => Promise<void>;
}

export function useDoorStudioState({
  isOpen,
  onClose,
  door,
  defaultBrandId,
  initialTab = 'info',
  sketchMode = false,
  hasHistory = false,
  onSaveSuccess,
  onCustomSave,
}: UseDoorStudioStateProps) {
  const visibleNavTabs = useMemo<StudioMainTab[]>(() => {
    const tabs: StudioMainTab[] = sketchMode
      ? ['info', 'draw', 'view3d']
      : ['info', 'draw', 'config', 'bom', 'accessories', 'view3d'];
    return hasHistory ? [...tabs, 'history'] : tabs;
  }, [sketchMode, hasHistory]);
  const { isPlatformAdmin } = useCatalogReadOnly();
  // Mẫu hệ thống ngoài dự án: khi lưu sẽ gọi PUT để Backend tự động Copy-on-Write
  const isSystemTemplate = !onCustomSave && !sketchMode && Boolean(door && door.id > 0 && door.isSystem && !isPlatformAdmin);
  const resolvedInitialTab: StudioMainTab = visibleNavTabs.includes(initialTab)
    ? initialTab
    : sketchMode
      ? 'draw'
      : 'info';

  // Navigation Tabs
  const [activeMainTab, setActiveMainTab] = useState<StudioMainTab>(resolvedInitialTab);

  // Selected Brand State
  const [selectedBrandId, setSelectedBrandId] = useState<number | null>(null);

  // Basic Door State
  const [w, setW] = useState<number>(1400);
  const [h, setH] = useState<number>(1600);
  const [name, setName] = useState<string>('Vách kính cố định');
  const [code, setCode] = useState<string>('');
  const [specification, setSpecification] = useState<string>('');
  const [type, setType] = useState<string>('ck');
  const [aluminumColor, setAluminumColor] = useState<string>('');
  const [hardwareColor, setHardwareColor] = useState<string>('#1E293B');
  const [frameShape, setFrameShape] = useState<FrameShape>('rect');
  const [seriesId, setSeriesId] = useState<number | undefined>(() => {
    const sc = door?.systemConfig as Record<string, unknown> | undefined;
    return door?.doorSeriesId || (typeof sc?.seriesId === 'number' ? sc.seriesId : undefined);
  });
  const prevSeriesIdRef = useRef<number | undefined>(undefined);
  // Hệ nhôm lúc nạp cửa, để biết người dùng có đổi hệ hay không khi tạo bản sao
  const loadedSeriesIdRef = useRef<number | undefined>(undefined);
  const wasOpenRef = useRef<boolean>(false);
  // Cửa đã nạp trong phiên này: danh sách tải lại không được nạp đè phần đang vẽ
  const loadedRef = useRef<{ door: Door | null | undefined; ready: boolean } | null>(null);
  const [apexOverride, setApexOverride] = useState<StudioApexOverride | null>(null);
  const [selectedComboIds, setSelectedComboIds] = useState<number[]>([]);
  const [selectedComboQuantities, setSelectedComboQuantities] = useState<Record<string, number>>({});
  const comboSettings = useComboSettings();
  const [selectedAccessories, setSelectedAccessories] = useState<SelectedAccessoryItem[]>([]);

  // Flexible Configurations (Frame & Sash)
  const [frameConfig, setFrameConfig] = useState<FrameConfig>(() =>
    door
      ? normalizeInitialFrameConfig((door.systemConfig || {}) as Record<string, unknown>)
      : DEFAULT_FRAME_CONFIG
  );
  const [sashConfig, setSashConfig] = useState<SashConfig>(() =>
    door
      ? normalizeInitialSashConfig((door.systemConfig || {}) as Record<string, unknown>, door.type)
      : { ...DEFAULT_SASH_CONFIG, family: 'Cửa đi mở quay' }
  );

  // Drawing View State
  const [activeLeftTab, setActiveLeftTab] = useState<'frame' | 'sash'>('sash');
  const [currentSashType, setCurrentSashType] = useState<SashOpenType>('fixed');
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null);
  const [selectedMullion, setSelectedMullion] = useState<MullionInfo | null>(null);
  const [isMullionModalOpen, setIsMullionModalOpen] = useState<boolean>(false);
  const [isGrilleModalOpen, setIsGrilleModalOpen] = useState<boolean>(false);
  const [grilleEditingCell, setGrilleEditingCell] = useState<SceneCellNode | null>(null);

  // Scene Graph Root: Mặc định là Vách kính cố định (fixed)
  const [rootCell, setRootCell] = useState<SceneCellNode>(() => createDefaultRootCell(1400, 1600));

  // Undo / Redo Stack
  const [history, setHistory] = useState<SceneCellNode[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [calcData, setCalcData] = useState<DoorCalculateResponse | null>(null);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [calcFailed, setCalcFailed] = useState<boolean>(false);
  // Đang tính chia đố cân bằng kính: khóa sửa cây, hoàn tác, làm lại
  const [isBalancing, setIsBalancing] = useState<boolean>(false);
  const balancingRef = useRef<boolean>(false);

  // Fetch Door Series
  const { data: seriesData, isFetched: isSeriesFetched } = useQuery({
    queryKey: ['door-series-list'],
    queryFn: () => getDoorSeriesList({ limit: 9999 }),
    enabled: isOpen && !sketchMode,
  });
  const allAvailableSeries = useMemo(() => (sketchMode ? [] : seriesData?.items || []), [seriesData, sketchMode]);

  // Fetch Brands (Lấy toàn bộ hãng đang hoạt động để tách hãng nhôm & hãng phụ kiện)
  const { data: brandsData, isFetched: isBrandsFetched } = useQuery({
    queryKey: ['brands-list', 'all'],
    queryFn: () => getBrands({ limit: 9999, isActive: true }),
    enabled: isOpen && !sketchMode,
  });
  const availableBrands = useMemo(() => {
    const list = (brandsData?.items || []).filter(
      (b) => !b.brandType || b.brandType === 'aluminum' || b.brandType === 'both'
    );
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' }));
  }, [brandsData]);
  const availableAccessoryBrands = useMemo(() => {
    const list = (brandsData?.items || []).filter(
      (b) => b.brandType === 'accessory' || b.brandType === 'both'
    );
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' }));
  }, [brandsData]);

  // Hãng đã tùy chỉnh (Copy-on-Write) có id riêng nhưng hệ nhôm vẫn gắn vào hãng gốc (`systemSourceId`),
  // nên so khớp hệ nhôm với hãng phải tính cả hai id, không chỉ so `brandId` trực tiếp.
  const isSeriesOfBrand = useCallback(
    (s: DoorSeries, brandId: number | null | undefined): boolean => {
      if (!brandId) return true;
      if (s.brandId === brandId) return true;
      const items = brandsData?.items || [];
      const selected = items.find((b) => b.id === brandId);
      if (selected?.systemSourceId && selected.systemSourceId === s.brandId) return true;
      const seriesBrand = items.find((b) => b.id === s.brandId);
      return Boolean(seriesBrand?.systemSourceId && seriesBrand.systemSourceId === brandId);
    },
    [brandsData]
  );

  const currentSeriesObj = useMemo(
    () => (seriesId ? allAvailableSeries.find((s) => s.id === seriesId) : undefined),
    [allAvailableSeries, seriesId]
  );

  const effectiveBrandId = useMemo(() => {
    if (sketchMode) return null;
    return (
      selectedBrandId ||
      currentSeriesObj?.brandId ||
      door?.doorSeries?.brandId ||
      defaultBrandId ||
      availableBrands[0]?.id ||
      null
    );
  }, [sketchMode, selectedBrandId, currentSeriesObj, door?.doorSeries?.brandId, defaultBrandId, availableBrands]);

  const availableSeries = useMemo(() => {
    if (!effectiveBrandId) return allAvailableSeries;
    return allAvailableSeries.filter((s) => isSeriesOfBrand(s, effectiveBrandId));
  }, [allAvailableSeries, effectiveBrandId, isSeriesOfBrand]);

  const explicitSeriesId = useMemo(() => {
    if (seriesId && (allAvailableSeries.length === 0 || allAvailableSeries.some((s) => s.id === seriesId))) {
      return seriesId;
    }
    return undefined;
  }, [seriesId, allAvailableSeries]);

  const fallbackSeriesId = availableSeries[0]?.id || allAvailableSeries[0]?.id || seriesId || undefined;

  // Fetch Profile Bars (theo hãng nhôm / hệ nhôm đang chọn để hỗ trợ cả các thanh dùng chung trong hãng)
  const { data: profilesData } = useQuery({
    queryKey: ['profile-bars', effectiveBrandId, explicitSeriesId || fallbackSeriesId],
    queryFn: () =>
      getProfileBars({
        brandId: effectiveBrandId || undefined,
        seriesId: !effectiveBrandId ? (explicitSeriesId || fallbackSeriesId) : undefined,
        limit: 1000,
      }),
    enabled: isOpen && !sketchMode && Boolean(effectiveBrandId || explicitSeriesId || fallbackSeriesId),
  });

  const effectiveSeriesId = useMemo(() => {
    if (sketchMode) return undefined;
    if (explicitSeriesId) return explicitSeriesId;
    const leftPid = frameConfig.leftEdge?.profileId;
    if (leftPid && profilesData?.items?.length) {
      const matchedProf = findStudioProfile(profilesData.items, leftPid);
      if (matchedProf?.seriesId) return matchedProf.seriesId;
    }
    return fallbackSeriesId;
  }, [sketchMode, explicitSeriesId, frameConfig.leftEdge?.profileId, profilesData, fallbackSeriesId]);

  const availableProfiles = useMemo(() => {
    const allItems = profilesData?.items || [];
    if (!effectiveSeriesId || allItems.length === 0) return expandStudioProfilesWithCombine(allItems);

    const seriesItems = allItems.filter((p) => p.seriesId === effectiveSeriesId);
    if (seriesItems.length === 0) return expandStudioProfilesWithCombine(allItems);

    const includedIds = new Set(seriesItems.map((p) => p.id));
    const result = [...seriesItems];

    // Bổ sung các nhóm thanh dùng chung của hãng nếu hệ nhôm con chưa khai báo riêng nhóm đó (không mượn TRACK của hệ lùa sang hệ mở quay)
    const requiredBarTypes = [
      'FRAME',
      'SASH',
      'SCREEN_SASH',
      'MULLION',
      'DYNAMIC_MULLION',
      'INTERLOCK',
      'SASH_JOINER',
      'BEAD',
      'COUPLING',
      'REVERSAL',
    ];
    const presentBarTypes = new Set(seriesItems.map((p) => (p.barType || '').toUpperCase()));

    for (const bt of requiredBarTypes) {
      if (!presentBarTypes.has(bt)) {
        for (const p of allItems) {
          if ((p.barType || '').toUpperCase() === bt && !includedIds.has(p.id)) {
            includedIds.add(p.id);
            result.push(p);
          }
        }
      }
    }

    // Luôn bổ sung các thanh phụ trợ / dùng chung của hãng (OTHER, INTERLOCK, SASH_JOINER, COUPLING, REVERSAL)
    // để hệ con (như RT134) luôn truy cập được ốp móc, ốp nối, ray inox, thanh bắt đa điểm dùng chung của hãng (như R-SP134-*, VI-001)
    const sharedAuxiliaryTypes = new Set(['OTHER', 'INTERLOCK', 'SASH_JOINER', 'COUPLING', 'REVERSAL']);
    for (const p of allItems) {
      const bt = (p.barType || '').toUpperCase();
      if (sharedAuxiliaryTypes.has(bt) && !includedIds.has(p.id)) {
        includedIds.add(p.id);
        result.push(p);
      }
    }

    return expandStudioProfilesWithCombine(result);
  }, [profilesData, effectiveSeriesId]);

  const allBrandProfiles = useMemo(
    () => expandStudioProfilesWithCombine(profilesData?.items || []),
    [profilesData]
  );

  const availableBeads = useMemo(() => {
    return availableProfiles.filter(
      (p) => p.barType?.toUpperCase() === 'BEAD' || (p as typeof p & { category?: string }).category === 'bead'
    );
  }, [availableProfiles]);

  // Fetch Accessory Combos (Đầy đủ toàn bộ combo từ CSDL)
  const { data: combosData, isSuccess: isCombosLoaded, isFetching: isCombosFetching } = useQuery({
    queryKey: ['accessory-combos-list'],
    queryFn: () => getAccessoryCombos({ limit: 9999 }),
    enabled: isOpen && !sketchMode,
  });
  const availableCombos = combosData?.items || [];

  // Chỉ khử trùng, KHÔNG lọc theo danh mục: id không còn trong danh mục vẫn phải giữ khi tính và khi lưu
  const validSelectedComboIds = useMemo(() => Array.from(new Set(selectedComboIds)), [selectedComboIds]);

  // Số lượng từng combo đang chọn (1..99, thiếu key = 1) — gửi lên BE dưới dạng selectedComboQuantities
  const validSelectedComboQuantities = useMemo(() => {
    const result: Record<string, number> = {};
    for (const id of validSelectedComboIds) {
      result[String(id)] = clampComboQty(selectedComboQuantities[String(id)]);
    }
    return result;
  }, [validSelectedComboIds, selectedComboQuantities]);

  // Fetch Individual Accessories
  const { data: accessoriesData } = useQuery({
    queryKey: ['accessories-list'],
    queryFn: () => getAccessories({ limit: 1000, isActive: true }),
    enabled: isOpen && !sketchMode,
  });
  const availableAccessories = accessoriesData?.items || [];

  // Fetch Glasses (for CellInspector dropdown)
  const { data: glassesData } = useQuery({
    queryKey: ['glasses', 'studio-list'],
    queryFn: () => getGlasses({ limit: 500, isActive: true }),
    enabled: isOpen,
  });
  const availableGlasses = useMemo(() => glassesData?.items || [], [glassesData]);

  const defaultGlass = useMemo(() => {
    // Khớp backend: kính mặc định của doanh nghiệp được ưu tiên hơn kính mặc định hệ thống
    return (
      availableGlasses.find((g) => g.isDefault && !g.isSystem) ||
      availableGlasses.find((g) => g.isDefault) ||
      availableGlasses[0] ||
      null
    );
  }, [availableGlasses]);

  // Lấy brandId đang active
  const brandId = effectiveBrandId;

  // Fetch danh sách màu thực tế của Hãng từ Database
  const { data: brandColorsData, isFetched: isBrandColorsFetched } = useQuery({
    queryKey: ['brand-colors', brandId],
    queryFn: () => getBrandColors({ brandId: brandId || undefined, limit: 100, isActive: true }),
    enabled: isOpen && !sketchMode && !!brandId,
  });
  const availableBrandColors = useMemo(() => brandColorsData?.items || [], [brandColorsData]);

  // Tự động chọn màu mặc định của hãng khi chưa có màu, hoặc fallback bảng màu chuẩn khi sketch / chưa có màu hãng
  useEffect(() => {
    if (!isOpen || aluminumColor) return;
    if (!sketchMode && availableBrandColors.length > 0) {
      const defaultColor =
        availableBrandColors.find((c) => c.isDefault) || availableBrandColors[0];
      const hex = (defaultColor?.colorHex || '').trim();
      if (hex) {
        setAluminumColor(hex);
        return;
      }
    }
    if (
      sketchMode ||
      (isBrandColorsFetched && availableBrandColors.length === 0) ||
      (isBrandsFetched && !brandId)
    ) {
      setAluminumColor(ALUMINUM_PALETTE[0].colorHex);
    }
  }, [
    isOpen,
    sketchMode,
    brandId,
    isBrandsFetched,
    isBrandColorsFetched,
    availableBrandColors,
    aluminumColor,
  ]);

  const resolvedAluminumColor = (aluminumColor || '').trim() || ALUMINUM_PALETTE[0].colorHex;

  // Bảng màu nhôm động
  const dynamicAluminumColors: ColorSwatch[] =
    availableBrandColors.length > 0
      ? availableBrandColors.map((bc) => ({
          code: bc.code,
          name: bc.name,
          colorHex: bc.colorHex,
        }))
      : ALUMINUM_PALETTE;

  // Tự động fallback màu khi người dùng đổi hệ nhôm trong Studio
  useEffect(() => {
    if (
      prevSeriesIdRef.current !== undefined &&
      seriesId !== undefined &&
      prevSeriesIdRef.current !== seriesId
    ) {
      prevSeriesIdRef.current = seriesId;
      if (availableBrandColors.length > 0) {
        const cleanCurrent = (aluminumColor || '').trim().toLowerCase();
        const exists = availableBrandColors.some(
          (c) => (c.colorHex || '').trim().toLowerCase() === cleanCurrent
        );
        if (!exists) {
          const defaultColor =
            availableBrandColors.find((c) => c.isDefault) || availableBrandColors[0];
          if (defaultColor) {
            setAluminumColor(defaultColor.colorHex.trim());
          }
        }
      }
    }
  }, [seriesId, availableBrandColors, aluminumColor]);

  // Tự động điền sẵn thanh khung bao và thanh cánh đầu tiên của Hệ nhôm vào các cạnh
  useEffect(() => {
    if (!availableProfiles || availableProfiles.length === 0) return;

    const isDedicatedBottomFrame = (p: { barType?: string; name?: string }) => {
      const bt = (p.barType || '').toUpperCase();
      if (bt !== 'FRAME' && bt !== 'TRACK') return false;
      const n = (p.name || '').toLowerCase();
      return n.includes('khung dưới') || n.includes('ngang dưới') || n.includes('ray dưới');
    };

    const defaultFrame =
      availableProfiles.find((p) => p.barType === 'FRAME' && !isDedicatedBottomFrame(p)) ||
      availableProfiles.find((p) => p.barType === 'FRAME');
    const dedicatedBottomFrame = availableProfiles.find(
      (p) =>
        isDedicatedBottomFrame(p) &&
        (!defaultFrame?.seriesId || p.seriesId === defaultFrame.seriesId)
    );
    const defaultBottomFrame = dedicatedBottomFrame || defaultFrame;
    const defaultSash = availableProfiles.find(
      (p) => p.barType === 'SASH' || p.barType === 'SCREEN_SASH'
    );
    const defaultBead = availableProfiles.find((p) => p.barType === 'BEAD');
    const defaultMullion = availableProfiles.find((p) => p.barType === 'MULLION');
    const defaultDynamicMullion = availableProfiles.find((p) => p.barType === 'DYNAMIC_MULLION');
    const defaultReversal = availableProfiles.find((p) => p.barType === 'REVERSAL');

    // 1. Tự động gán Khung bao mặc định nếu chưa chọn hoặc profile hiện tại không thuộc hệ này
    const isFrameValid =
      frameConfig.leftEdge?.profileId &&
      availableProfiles.some((p) => isSameProfileId(p.id, frameConfig.leftEdge?.profileId) && p.barType === 'FRAME');

    if (!isFrameValid && defaultFrame) {
      setFrameConfig((prev) => {
        if (isSameProfileId(prev.leftEdge?.profileId, defaultFrame.id)) return prev;
        const isBotValid =
          prev.bottomEdge?.profileId &&
          availableProfiles.some((p) => isSameProfileId(p.id, prev.bottomEdge?.profileId));
        const botProf = defaultBottomFrame || defaultFrame;
        return {
          ...prev,
          cornerJoint:
            dedicatedBottomFrame && prev.cornerJoint === '45'
              ? '45_top_90_bot'
              : prev.cornerJoint,
          leftEdge: { ...prev.leftEdge, profileId: defaultFrame.id, profileCode: defaultFrame.code },
          topEdge: { ...prev.topEdge, profileId: defaultFrame.id, profileCode: defaultFrame.code },
          rightEdge: { ...prev.rightEdge, profileId: defaultFrame.id, profileCode: defaultFrame.code },
          bottomEdge:
            prev.isOpenBottom || (isBotValid && !isSameProfileId(prev.bottomEdge?.profileId, prev.leftEdge?.profileId))
              ? prev.bottomEdge
              : { ...prev.bottomEdge, profileId: botProf.id, profileCode: botProf.code },
          beadProfileId:
            prev.beadProfileId && availableProfiles.some((p) => isSameProfileId(p.id, prev.beadProfileId))
              ? prev.beadProfileId
              : defaultBead?.id,
          mullionProfileId:
            prev.mullionProfileId && availableProfiles.some((p) => isSameProfileId(p.id, prev.mullionProfileId))
              ? prev.mullionProfileId
              : prev.mullionMode === 'none'
              ? undefined
              : defaultMullion?.id,
          mullionVertProfileId:
            prev.mullionVertProfileId && availableProfiles.some((p) => isSameProfileId(p.id, prev.mullionVertProfileId))
              ? prev.mullionVertProfileId
              : prev.mullionMode === 'none'
              ? undefined
              : defaultMullion?.id,
          mullionHorizProfileId:
            prev.mullionHorizProfileId && availableProfiles.some((p) => isSameProfileId(p.id, prev.mullionHorizProfileId))
              ? prev.mullionHorizProfileId
              : prev.mullionMode === 'none'
              ? undefined
              : defaultMullion?.id,
          reversalProfileId:
            prev.reversalProfileId && availableProfiles.some((p) => isSameProfileId(p.id, prev.reversalProfileId))
              ? prev.reversalProfileId
              : defaultReversal?.id,
          reversalProfileCode:
            prev.reversalProfileId && availableProfiles.some((p) => isSameProfileId(p.id, prev.reversalProfileId))
              ? prev.reversalProfileCode
              : defaultReversal?.code,
        };
      });
    } else if (
      isFrameValid &&
      defaultFrame &&
      dedicatedBottomFrame &&
      !frameConfig.isOpenBottom &&
      isSameProfileId(frameConfig.leftEdge?.profileId, defaultFrame.id) &&
      isSameProfileId(frameConfig.bottomEdge?.profileId, defaultFrame.id) &&
      (frameConfig.cornerJoint === '45_top_90_bot' || sashConfig.family.includes('lùa'))
    ) {
      setFrameConfig((prev) => ({
        ...prev,
        cornerJoint: prev.cornerJoint === '45' ? '45_top_90_bot' : prev.cornerJoint,
        bottomEdge: {
          ...prev.bottomEdge,
          profileId: dedicatedBottomFrame.id,
          profileCode: dedicatedBottomFrame.code,
        },
      }));
    }

    // 2. Tự động gán Cánh cửa mặc định nếu chưa chọn hoặc profile hiện tại không thuộc nhóm SASH của hệ này
    const defaultInterlock = availableProfiles.find(
      (p) =>
        p.barType === 'INTERLOCK' ||
        p.name.toLowerCase().includes('móc') ||
        p.name.toLowerCase().includes('interlock')
    );
    const defaultOpNoi = availableProfiles.find(
      (p) =>
        p.barType === 'SASH_JOINER' ||
        p.name.toLowerCase().includes('ốp nối') ||
        p.barType === 'DYNAMIC_MULLION'
    );

    if (defaultSash) {
      setSashConfig((prev) => {
        const isSashIdValid = (pid?: StudioProfileId) =>
          Boolean(
            pid &&
              availableProfiles.some(
                (p) => isSameProfileId(p.id, pid) && (p.barType === 'SASH' || p.barType === 'SCREEN_SASH')
              )
          );
        const isAnyIdValid = (pid?: StudioProfileId) =>
          Boolean(pid && availableProfiles.some((p) => isSameProfileId(p.id, pid)));

        const wasSashAlreadyValid = isSashIdValid(prev.leftProfileId);
        const nextLeftId = wasSashAlreadyValid ? prev.leftProfileId : defaultSash.id;
        const nextTopId = isSashIdValid(prev.topProfileId) ? prev.topProfileId : nextLeftId;
        const nextRightId = isSashIdValid(prev.rightProfileId) ? prev.rightProfileId : nextLeftId;
        const nextBottomId =
          isSashIdValid(prev.bottomProfileId) ||
          isAnyIdValid(prev.bottomProfileId) ||
          Boolean(prev.bottomRailProfileId && prev.bottomProfileId)
            ? prev.bottomProfileId
            : nextTopId;

        const sanitizeVariant = (v?: SashVariantProfiles): SashVariantProfiles => {
          const vLeft = isSashIdValid(v?.leftProfileId) ? v?.leftProfileId : nextLeftId;
          const vTop =
            isSashIdValid(v?.topProfileId) && v?.topProfileId !== vLeft
              ? v?.topProfileId
              : undefined;
          const vRight =
            isSashIdValid(v?.rightProfileId) && v?.rightProfileId !== vLeft
              ? v?.rightProfileId
              : undefined;
          const vBot =
            isSashIdValid(v?.bottomProfileId) && v?.bottomProfileId !== (vTop || vLeft)
              ? v?.bottomProfileId
              : undefined;
          return {
            leftProfileId: vLeft,
            topProfileId: vTop,
            rightProfileId: vRight,
            bottomProfileId: vBot,
          };
        };

        const nextLeftVar = sanitizeVariant(prev.slidingVariants?.left_sliding);
        const nextRightVar = sanitizeVariant(prev.slidingVariants?.right_sliding);
        const nextCenterVar = sanitizeVariant(prev.slidingVariants?.center_sliding);

        // Đố cánh (mullionProfileId): tôn trọng tuyệt đối lựa chọn "Không có" (undefined) của người dùng;
        // chỉ giữ lại nếu đang có ID hợp lệ trong hệ nhôm hiện tại.
        const nextMullionId = isAnyIdValid(prev.mullionProfileId)
          ? prev.mullionProfileId
          : undefined;

        // Các profile phụ khác: chỉ tự động điền mặc định khi khởi tạo mới / đổi hệ nhôm (!wasSashAlreadyValid);
        // nếu cửa đã thuộc hệ nhôm này thì giữ nguyên lựa chọn của người dùng (kể cả khi người dùng chọn bỏ trống).
        const resolveOptionalProfile = (currentId?: StudioProfileId, fallbackId?: StudioProfileId) => {
          if (isAnyIdValid(currentId)) return currentId;
          if (wasSashAlreadyValid) return undefined;
          return fallbackId;
        };

        const isSlidingFamilyNow =
          prev.family === 'Cửa đi lùa' || prev.family === 'Cửa sổ lùa';
        const nextBeadId = resolveOptionalProfile(
          prev.beadProfileId,
          isSlidingFamilyNow ? undefined : defaultBead?.id
        );
        const nextDynMullionId = resolveOptionalProfile(
          prev.dynamicMullionProfileId,
          defaultDynamicMullion?.id
        );
        const nextInterlockId = resolveOptionalProfile(
          prev.interlockProfileId,
          defaultInterlock?.id
        );
        const nextOpNoiId = resolveOptionalProfile(prev.opNoiProfileId, defaultOpNoi?.id);

        const isSameVariant = (a?: SashVariantProfiles, b?: SashVariantProfiles) =>
          a?.leftProfileId === b?.leftProfileId &&
          a?.topProfileId === b?.topProfileId &&
          a?.rightProfileId === b?.rightProfileId &&
          a?.bottomProfileId === b?.bottomProfileId;

        const nextVoCucId = prev.voCucProfileId || nextLeftId;

        if (
          prev.leftProfileId === nextLeftId &&
          prev.voCucProfileId === nextVoCucId &&
          prev.topProfileId === nextTopId &&
          prev.rightProfileId === nextRightId &&
          prev.bottomProfileId === nextBottomId &&
          prev.beadProfileId === nextBeadId &&
          prev.mullionProfileId === nextMullionId &&
          prev.dynamicMullionProfileId === nextDynMullionId &&
          prev.interlockProfileId === nextInterlockId &&
          prev.opNoiProfileId === nextOpNoiId &&
          isSameVariant(prev.slidingVariants?.left_sliding, nextLeftVar) &&
          isSameVariant(prev.slidingVariants?.right_sliding, nextRightVar) &&
          isSameVariant(prev.slidingVariants?.center_sliding, nextCenterVar)
        ) {
          return prev;
        }

        return {
          ...prev,
          leftProfileId: nextLeftId,
          voCucProfileId: nextVoCucId,
          topProfileId: nextTopId,
          rightProfileId: nextRightId,
          bottomProfileId: nextBottomId,
          beadProfileId: nextBeadId,
          mullionProfileId: nextMullionId,
          dynamicMullionProfileId: nextDynMullionId,
          interlockProfileId: nextInterlockId,
          opNoiProfileId: nextOpNoiId,
          slidingVariants: {
            left_sliding: nextLeftVar,
            right_sliding: nextRightVar,
            center_sliding: nextCenterVar,
          },
        };
      });
    }
  }, [
    availableProfiles,
    frameConfig.leftEdge?.profileId,
    frameConfig.bottomEdge?.profileId,
    frameConfig.cornerJoint,
    frameConfig.isOpenBottom,
    sashConfig.leftProfileId,
    sashConfig.family,
  ]);


  // Khởi tạo hoặc nạp lại state khi sửa cửa cũ, HOẶC reset toàn bộ khi thêm cửa mới
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    const isFirstOpen = !wasOpenRef.current;
    wasOpenRef.current = true;
    if (!isFirstOpen && loadedRef.current?.ready && loadedRef.current.door === door) return;
    loadedRef.current = { door, ready: sketchMode || isSeriesFetched };
    setApexOverride(null);

    if (door) {
      const loaded = systemConfigToStudioState(door, { sketchMode, defaultBrandId, allAvailableSeries, availableBrands, isSeriesOfBrand });
      if (loaded.name) setName(loaded.name);
      if (loaded.code) setCode(loaded.code);
      setSpecification(loaded.specification);
      if (loaded.type) setType(loaded.type);
      if (loaded.w) setW(loaded.w);
      if (loaded.h) setH(loaded.h);
      if (loaded.frameShape) setFrameShape(loaded.frameShape);
      setAluminumColor(loaded.aluminumColor);
      if (loaded.hardwareColor) setHardwareColor(loaded.hardwareColor);
      if (loaded.brandId !== undefined) setSelectedBrandId(loaded.brandId);
      if (loaded.series) {
        setSeriesId(loaded.series.id);
        if (loaded.series.track) {
          prevSeriesIdRef.current = loaded.series.id;
          loadedSeriesIdRef.current = loaded.series.id;
        }
      }
      setSelectedComboIds(loaded.selectedComboIds);
      setSelectedComboQuantities(loaded.selectedComboQuantities);
      comboSettings.load(loaded.comboConfig);
      setSelectedAccessories(loaded.selectedAccessories);
      setFrameConfig(loaded.frameConfig);
      setSashConfig(loaded.sashConfig);
      setRootCell(loaded.rootCell);
      setHistory([loaded.rootCell]);
      setHistoryIdx(0);
      setSelectedCellId(null);
      setSelectedMullion(null);
      setIsMullionModalOpen(false);
      setCalcData(null);
      if (isFirstOpen) {
        setActiveMainTab(resolvedInitialTab);
      }
    } else {
      const defaultW = 1400;
      const defaultH = 1600;
      const initialRoot = createDefaultRootCell(defaultW, defaultH);

      setName('Cửa đi mở quay');
      setCode('');
      setSpecification('');
      setType('casement_door');
      setW(defaultW);
      setH(defaultH);
      setFrameShape('rect');
      setAluminumColor('');
      setHardwareColor('#1E293B');
      if (sketchMode) {
        setSelectedBrandId(null);
        setSeriesId(undefined);
        prevSeriesIdRef.current = undefined;
      } else {
        const initialBrandId = defaultBrandId || (availableBrands[0]?.id ?? null);
        setSelectedBrandId(initialBrandId);
        const brandSeriesList = initialBrandId
          ? allAvailableSeries.filter((s) => isSeriesOfBrand(s, initialBrandId))
          : allAvailableSeries;
        const initialSeriesId = brandSeriesList[0]?.id || undefined;
        setSeriesId(initialSeriesId);
        prevSeriesIdRef.current = initialSeriesId;
      }
      setSelectedComboIds([]);
      setSelectedComboQuantities({});
      comboSettings.reset();
      setSelectedAccessories([]);
      setFrameConfig(DEFAULT_FRAME_CONFIG);
      setSashConfig({ ...DEFAULT_SASH_CONFIG, family: 'Cửa đi mở quay' });
      setCurrentSashType('fixed');
      setRootCell(initialRoot);
      setHistory([initialRoot]);
      setHistoryIdx(0);
      setSelectedCellId(null);
      setSelectedMullion(null);
      setIsMullionModalOpen(false);
      setCalcData(null);
      setIsCalculating(false);
      setActiveMainTab(resolvedInitialTab);
    }
  }, [door, isOpen, defaultBrandId, resolvedInitialTab, sketchMode, allAvailableSeries.length]);

  /** Đặt cây ô mà không ghi lịch sử (đang kéo, hoàn tác, làm lại); luôn đồng bộ ô hở chân */
  const showRoot = (nextRoot: SceneCellNode) => {
    if (balancingRef.current) return;
    setRootCell(normalizeFootGaps(rootCell, nextRoot, frameShape));
  };

  const pushState = (newRoot: SceneCellNode) => {
    if (balancingRef.current) return;
    const syncedRoot = normalizeFootGaps(rootCell, newRoot, frameShape);
    const nextHist = [...history.slice(0, historyIdx + 1), syncedRoot];
    setHistory(nextHist);
    setHistoryIdx(nextHist.length - 1);
    setRootCell(syncedRoot);
  };

  const footGapBaseRoot = useMemo(() => ensureRootCellDimensions(rootCell, w, h), [rootCell, w, h]);
  const footGap = useFootGap({
    baseRoot: footGapBaseRoot,
    selectedCellId,
    frameShape,
    onChangeFrameShape: setFrameShape,
    onCommit: pushState,
    onSelectCell: setSelectedCellId,
  });

  const handleUndo = () => {
    if (balancingRef.current) return;
    if (historyIdx > 0) {
      setHistoryIdx(historyIdx - 1);
      showRoot(history[historyIdx - 1]);
    }
  };

  const handleRedo = () => {
    if (balancingRef.current) return;
    if (historyIdx < history.length - 1) {
      setHistoryIdx(historyIdx + 1);
      showRoot(history[historyIdx + 1]);
    }
  };

  const handleReset = () => {
    const initRoot: SceneCellNode = createDefaultRootCell(w, h);
    setRootCell(initRoot);
    setHistory([initRoot]);
    setHistoryIdx(0);
    setSelectedCellId(null);
    setSelectedMullion(null);
    setIsMullionModalOpen(false);
    toast.success('Đã làm mới bản vẽ cửa về mặc định');
  };

  const handleChangeDimension = (newW: number, newH: number) => {
    const scaleX = newW / (w || 1);
    const scaleY = newH / (h || 1);
    setW(newW);
    setH(newH);
    pushState(rescaleTree(rootCell, scaleX, scaleY));
  };

  const handleDeleteSelected = () => {
    if (!selectedCellId) {
      toast.error('Vui lòng chọn một ô hoặc cánh cần xóa');
      return;
    }
    const targetNode = findNode(rootCell, selectedCellId);
    if (!targetNode) return;

    // 0. Ô hở chân: bỏ cả đố hở chân, gộp vào ô phía trên
    if (isFootGapCell(targetNode)) {
      footGap.removeCell(targetNode.id);
      return;
    }

    // 1. Nếu ô đang chọn là ô con bên trong một cụm chia đố cánh (sash_mullion):
    const parentNode = findParentNode(rootCell, selectedCellId);
    if (parentNode && parentNode.splitType === 'sash_mullion') {
      const updated = updateNode(rootCell, parentNode.id, {
        ...pickGlassConfig(targetNode),
        splitDirection: undefined,
        splitType: undefined,
        children: [],
        sashMullions: undefined,
      });
      pushState(updated);
      setSelectedCellId(parentNode.id);
      toast.success('Đã xóa đố cánh, hợp nhất lại ô');
      return;
    }

    // 2. Nếu ô đang có đố cánh: xóa đố cánh trước
    if (targetNode.sashMullions || (targetNode.children && targetNode.splitType === 'sash_mullion')) {
      const updated = updateNode(rootCell, selectedCellId, {
        splitDirection: undefined,
        splitType: undefined,
        children: [],
        sashMullions: undefined,
      });
      pushState(updated);
      toast.success('Đã xóa đố cánh');
      return;
    }

    // 3. Nếu đang là cánh cửa: chuyển về vách kính cố định
    if (targetNode.sashType !== 'fixed') {
      const updated = updateNode(rootCell, selectedCellId, {
        sashType: 'fixed',
        hasLock: false,
        handleHeight: undefined,
        sashMullions: undefined,
        splitDirection: undefined,
        splitType: undefined,
        children: [],
      });
      pushState(updated);
      toast.success('Đã chuyển về vách cố định');
      return;
    }

    // 4. Nếu có children: xóa các con và hợp nhất
    if (targetNode.children && targetNode.children.length > 0) {
      const updated = updateNode(rootCell, selectedCellId, {
        splitDirection: undefined,
        splitType: undefined,
        children: [],
      });
      pushState(updated);
      toast.success('Đã xóa phân chia ô');
      return;
    }

    toast('Ô vách cố định mặc định');
  };

  const handleSelectSashType = (sashType: SashOpenType) => {
    const targetId = selectedCellId || (rootCell.children?.[0]?.id || rootCell.id);
    if (footGap.blockOnCell(targetId)) return;
    const isSlimMode = sashConfig.sashStyle === 'slim';
    if (isSlimMode && sashType !== 'fixed') {
      const stStr = String(sashType || '').toLowerCase();
      if (stStr.includes('double') || stStr.includes('2-') || stStr.includes('3-') || stStr.includes('4-') || stStr.includes('6-')) {
        toast.error('Cửa vô cực chỉ hỗ trợ mẫu 1 cánh.');
        return;
      }
      const voCucProfile = findStudioProfile(
        availableProfiles,
        sashConfig.voCucProfileId ?? sashConfig.leftProfileId
      );
      if (!voCucProfile || !voCucProfile.sectionHeightMm) {
        toast.error('Vui lòng chọn Profile cánh vô cực ở tab Cấu hình → Cánh cửa trước.');
        return;
      }
    }

    setCurrentSashType(sashType);
    const inferredFamily = inferSashFamilyFromSashType(sashType, sashConfig.family, type);
    if (inferredFamily && inferredFamily !== sashConfig.family) {
      setSashConfig((prev) => ({ ...prev, family: inferredFamily }));
    }
    const { updatedRoot: initialRoot, nextSelectedId } = applySashTypeToCluster(rootCell, targetId, sashType);
    let updatedRoot = initialRoot;

    if (isSlimMode && sashType !== 'fixed') {
      const voCucProfile = findStudioProfile(
        availableProfiles,
        sashConfig.voCucProfileId ?? sashConfig.leftProfileId
      );
      const leafW = Number(voCucProfile?.sectionHeightMm || 0);
      const netLeafW = leafW - 2 * Number(sashConfig.ngamNgangMm ?? 5);
      const effectiveCellId = nextSelectedId || targetId;
      const parentNode = findParentNode(updatedRoot, effectiveCellId);

      if (parentNode && parentNode.splitDirection === 'vertical' && parentNode.children && parentNode.children.length >= 2) {
        const childIdx = parentNode.children.findIndex((c) => c.id === effectiveCellId);
        if (childIdx > 0 && childIdx < parentNode.children.length - 1) {
          toast.error('Cửa vô cực: ô đang nằm giữa hai đố dọc; không xác định được cây đố nào cần dời.');
          return;
        }
        if (childIdx !== -1) {
          const isLeftOuter = childIdx === 0;
          const siblingIdx = isLeftOuter ? 1 : childIdx - 1;
          const frameEdgeId = isLeftOuter
            ? frameConfig.leftEdge.profileId
            : (frameConfig.rightEdge.profileId ?? frameConfig.leftEdge.profileId);
          const frameProf = findStudioProfile(availableProfiles, frameEdgeId);
          const dedFrame = Number(frameProf?.deductSashMm || 0);

          let dedOther = 0;
          if (parentNode.splitType === 'coupling') {
            const otherFrameId = isLeftOuter
              ? (frameConfig.rightEdge.profileId ?? frameConfig.leftEdge.profileId)
              : frameConfig.leftEdge.profileId;
            const otherFrameProf = findStudioProfile(availableProfiles, otherFrameId);
            dedOther = Number(otherFrameProf?.deductSashMm || 0);
          } else {
            const mullId = frameConfig.mullionVertProfileId ?? frameConfig.mullionProfileId;
            const mullProf = findStudioProfile(availableProfiles, mullId);
            dedOther = Number(mullProf?.deductSashMm || 0);
          }

          const targetSpan = Math.round(netLeafW + dedFrame + dedOther);
          const curChild = parentNode.children[childIdx];
          const sibChild = parentNode.children[siblingIdx];
          const pairTotalW = (curChild?.w || 0) + (sibChild?.w || 0);
          if (targetSpan > 20 && targetSpan < pairTotalW - 20) {
            const nextChildren = parentNode.children.map((c, idx) => {
              if (idx === childIdx) return { ...c, w: targetSpan };
              if (idx === siblingIdx) return { ...c, w: pairTotalW - targetSpan };
              return c;
            });
            updatedRoot = updateNode(updatedRoot, parentNode.id, { children: nextChildren });
          }
        }
      } else if (!parentNode || parentNode.splitDirection !== 'vertical') {
        const leftProf = findStudioProfile(availableProfiles, frameConfig.leftEdge.profileId);
        const rightProf = findStudioProfile(
          availableProfiles,
          frameConfig.rightEdge.profileId ?? frameConfig.leftEdge.profileId
        );
        const targetW = Math.round(
          netLeafW + Number(leftProf?.deductSashMm || 0) + Number(rightProf?.deductSashMm || 0)
        );
        if (targetW >= 80) {
          setW(targetW);
          updatedRoot = { ...updatedRoot, w: targetW };
        }
      }
    }

    pushState(updatedRoot);
    if (nextSelectedId) {
      setSelectedCellId(nextSelectedId);
    }
  };

  const handleUpdateDimension = (
    target: 'w' | 'h' | 'cell' | 'cell-w' | 'cell-h' | 'handleHeight',
    value: number,
    cellId?: string,
    isFinal: boolean = true
  ) => {
    if (target === 'w') {
      handleChangeDimension(value, h);
    } else if (target === 'h') {
      handleChangeDimension(w, value);
    } else if (target === 'handleHeight' && cellId) {
      const clampedVal = Math.max(100, Math.min(h - 80, value));
      const updatedRoot = updateNode(rootCell, cellId, { handleHeight: clampedVal });
      if (isFinal) {
        pushState(updatedRoot);
      } else {
        showRoot(updatedRoot);
      }
    } else if (target === 'cell-h' && cellId) {
      const baseRoot = ensureRootCellDimensions(rootCell, w, h);
      const tryH = resizeCellInParent(baseRoot, cellId, value, 'h');
      // Đố ngang ở cột khác đang thẳng hàng với đố vừa dịch thì dịch theo (1 bước undo)
      const aligned = applyAlignedMullionMove(baseRoot, tryH, 'horizontal');
      if (aligned.blocked > 0) {
        toast(`Có ${aligned.blocked} đố thẳng hàng không dịch theo được vì ô quá nhỏ`);
      }
      pushState(aligned.root);
    } else if ((target === 'cell-w' || target === 'cell') && cellId) {
      const baseRoot = ensureRootCellDimensions(rootCell, w, h);
      const tryW = resizeCellInParent(baseRoot, cellId, value, 'w');
      const tryH = resizeCellInParent(baseRoot, cellId, value, 'h');
      const widthChanged = JSON.stringify(tryW) !== JSON.stringify(baseRoot);
      const changed = widthChanged ? tryW : (target === 'cell' ? tryH : baseRoot);
      if (widthChanged) {
        // Đố ở hàng khác đang thẳng hàng với đố vừa dịch thì dịch theo (1 bước undo)
        const aligned = applyAlignedMullionMove(baseRoot, changed, 'vertical');
        if (aligned.blocked > 0) {
          toast(`Có ${aligned.blocked} đố thẳng hàng không dịch theo được vì ô quá nhỏ`);
        }
        pushState(aligned.root);
      } else {
        pushState(changed);
      }
    }
  };

  const handleUpdateSelectedCell = (updates: Partial<SceneCellNode>) => {
    if (!selectedCellId) return;
    if (updates.sashType) {
      if (footGap.blockOnCell(selectedCellId)) return;
      setCurrentSashType(updates.sashType);
      const inferredFamily = inferSashFamilyFromSashType(updates.sashType, sashConfig.family, type);
      if (inferredFamily && inferredFamily !== sashConfig.family) {
        setSashConfig((prev) => ({ ...prev, family: inferredFamily }));
      }
      const { updatedRoot, nextSelectedId } = applySashTypeToCluster(rootCell, selectedCellId, updates.sashType);
      pushState(updatedRoot);
      if (nextSelectedId) {
        setSelectedCellId(nextSelectedId);
      }
      return;
    }
    pushState(syncClusterReversalUpdate(rootCell, selectedCellId, updates));
  };

  // Áp hiệu ứng kính cho mọi ô kính trong cửa (1 bước lịch sử)
  const handleApplyGlassVisualToAll = (patch: Partial<SceneCellNode>) => {
    pushState(applyGlassVisualToTree(rootCell, patch));
  };

  const handleSelectMullion = (mullion: MullionInfo) => {
    setSelectedMullion(mullion);
    setIsMullionModalOpen(true);
  };

  const handleSaveMullion = (params: {
    dimension: number;
    profileId?: StudioProfileId;
    cutType?: MullionCutType;
  }) => {
    if (!selectedMullion) return;
    const baseRoot = ensureRootCellDimensions(rootCell, w, h);
    const parentNode = findNode(baseRoot, selectedMullion.parentNodeId);
    if (!parentNode) return;

    const idx = selectedMullion.mullionIndex;
    const isVert = selectedMullion.direction === 'vertical';
    const hasChildren = Boolean(parentNode.children && parentNode.children.length > 0);
    const isFlatSashMullion =
      !hasChildren &&
      parentNode.splitType !== 'sash_mullion' &&
      Boolean(parentNode.sashMullions && parentNode.sashMullions.count > 1);

    if (isFlatSashMullion && parentNode.sashMullions) {
      const flatPositions = resolveFlatSashMullionPositions(parentNode);
      if (idx < 0 || idx + 1 >= flatPositions.length) return;
      const oldDim = flatPositions[idx];
      const oldNextDim = flatPositions[idx + 1];
      const totalDim = oldDim + oldNextDim;
      const minDim = Math.min(Math.floor(totalDim / 2), Math.min(50, Math.max(20, Math.floor(totalDim * 0.15))));
      const newDim = Math.max(minDim, Math.min(totalDim - minDim, params.dimension));
      const newNextDim = formatReferenceValue(totalDim - newDim);
      const nextPositions = [...flatPositions];
      nextPositions[idx] = formatReferenceValue(newDim);
      nextPositions[idx + 1] = newNextDim;

      pushState(
        updateNode(baseRoot, parentNode.id, {
          sashMullions: {
            ...parentNode.sashMullions,
            direction: parentNode.sashMullions.direction || selectedMullion.direction,
            positions: nextPositions,
          },
        })
      );
      toast.success('Cập nhật thông số đố thành công');
      return;
    }

    if (!parentNode.children || parentNode.children.length < 2 || idx < 0 || idx + 1 >= parentNode.children.length) {
      return;
    }

    const child = parentNode.children[idx];
    const nextChild = parentNode.children[idx + 1];
    const oldDim = isVert ? child.w : child.h;
    const oldNextDim = isVert ? nextChild.w : nextChild.h;
    const totalDim = oldDim + oldNextDim;
    const gapMins = getFootGapPairMins(!isVert && isFootGapCell(nextChild), totalDim);
    const minDim = Math.min(Math.floor(totalDim / 2), Math.min(50, Math.max(20, Math.floor(totalDim * 0.15))));
    const newDim = Math.max(gapMins?.first ?? minDim, Math.min(totalDim - (gapMins?.second ?? minDim), params.dimension));
    const dimUnchanged = Math.abs(newDim - oldDim) < 1e-6;
    const newNextDim = dimUnchanged ? oldNextDim : formatReferenceValue(totalDim - newDim);

    const newChildren = parentNode.children.map((c, i) => {
      if (i === idx) {
        if (dimUnchanged) {
          return {
            ...c,
            mullionProfileId: params.profileId,
            mullionCutType: params.cutType,
          };
        }
        const scaled = rescaleTree(
          c,
          isVert ? newDim / (oldDim || 1) : 1,
          isVert ? 1 : newDim / (oldDim || 1)
        );
        return {
          ...scaled,
          w: isVert ? newDim : scaled.w,
          h: isVert ? scaled.h : newDim,
          mullionProfileId: params.profileId,
          mullionCutType: params.cutType,
        };
      }
      if (i === idx + 1) {
        if (dimUnchanged) return c;
        const scaledNext = rescaleTree(
          c,
          isVert ? newNextDim / (oldNextDim || 1) : 1,
          isVert ? 1 : newNextDim / (oldNextDim || 1)
        );
        return {
          ...scaledNext,
          w: isVert ? newNextDim : scaledNext.w,
          h: isVert ? scaledNext.h : newNextDim,
        };
      }
      return c;
    });

    const updatedNodeData: Partial<SceneCellNode> = {
      children: newChildren,
      sashMullions: parentNode.sashMullions
        ? {
            ...parentNode.sashMullions,
            positions: newChildren.map((c) => (isVert ? c.w : c.h)),
          }
        : undefined,
    };

    pushState(updateNode(baseRoot, parentNode.id, updatedNodeData));
    toast.success('Cập nhật thông số đố thành công');
  };

  const handleResizeSplit = ({
    parentNodeId,
    splitIndex,
    direction,
    newDimension,
    isFinal,
  }: ResizeSplitParams) => {
    const baseRoot = ensureRootCellDimensions(rootCell, w, h);
    const parentNode = findNode(baseRoot, parentNodeId);
    if (!parentNode) return;

    const idx = splitIndex;
    const isVert = direction === 'vertical';
    const hasChildren = Boolean(parentNode.children && parentNode.children.length > 0);
    const isFlatSashMullion =
      !hasChildren &&
      parentNode.splitType !== 'sash_mullion' &&
      Boolean(parentNode.sashMullions && parentNode.sashMullions.count > 1);

    if (isFlatSashMullion && parentNode.sashMullions) {
      const flatPositions = resolveFlatSashMullionPositions(parentNode);
      if (idx < 0 || idx + 1 >= flatPositions.length) return;
      const oldDim1 = flatPositions[idx];
      const oldDim2 = flatPositions[idx + 1];
      const totalDim = oldDim1 + oldDim2;
      const minDim = Math.min(Math.floor(totalDim / 2), Math.min(50, Math.max(20, Math.floor(totalDim * 0.15))));
      const clampedDim1 = Math.max(minDim, Math.min(totalDim - minDim, newDimension));
      const clampedDim2 = formatReferenceValue(totalDim - clampedDim1);
      const nextPositions = [...flatPositions];
      nextPositions[idx] = formatReferenceValue(clampedDim1);
      nextPositions[idx + 1] = clampedDim2;

      const updatedRoot = updateNode(baseRoot, parentNode.id, {
        sashMullions: {
          ...parentNode.sashMullions,
          direction: parentNode.sashMullions.direction || direction,
          positions: nextPositions,
        },
      });

      if (isFinal) {
        pushState(updatedRoot);
      } else {
        showRoot(updatedRoot);
      }
      return;
    }

    if (!parentNode.children || idx < 0 || parentNode.children.length < idx + 2) return;

    const child = parentNode.children[idx];
    const nextChild = parentNode.children[idx + 1];

    const oldDim1 = isVert ? child.w : child.h;
    const oldDim2 = isVert ? nextChild.w : nextChild.h;
    const totalDim = oldDim1 + oldDim2;

    const gapMins = getFootGapPairMins(!isVert && isFootGapCell(nextChild), totalDim);
    const minDim = Math.min(Math.floor(totalDim / 2), Math.min(50, Math.max(20, Math.floor(totalDim * 0.15))));
    const clampedDim1 = Math.max(gapMins?.first ?? minDim, Math.min(totalDim - (gapMins?.second ?? minDim), newDimension));
    const clampedDim2 = formatReferenceValue(totalDim - clampedDim1);

    const updatedChild = rescaleTree(
      child,
      isVert ? clampedDim1 / (oldDim1 || 1) : 1,
      isVert ? 1 : clampedDim1 / (oldDim1 || 1)
    );
    const updatedNextChild = rescaleTree(
      nextChild,
      isVert ? clampedDim2 / (oldDim2 || 1) : 1,
      isVert ? 1 : clampedDim2 / (oldDim2 || 1)
    );

    const newChildren = [...parentNode.children];
    newChildren[idx] = {
      ...updatedChild,
      w: isVert ? clampedDim1 : updatedChild.w,
      h: isVert ? updatedChild.h : clampedDim1,
    };
    newChildren[idx + 1] = {
      ...updatedNextChild,
      w: isVert ? clampedDim2 : updatedNextChild.w,
      h: isVert ? updatedNextChild.h : clampedDim2,
    };

    const updatedRoot = updateNode(baseRoot, parentNode.id, {
      children: newChildren,
      sashMullions: parentNode.sashMullions
        ? {
            ...parentNode.sashMullions,
            positions: newChildren.map((c) => (isVert ? c.w : c.h)),
          }
        : undefined,
    });

    if (isFinal) {
      pushState(updatedRoot);
    } else {
      showRoot(updatedRoot);
    }
  };

  const handleDeleteMullion = () => {
    if (!selectedMullion) return;
    const baseRoot = ensureRootCellDimensions(rootCell, w, h);
    const parentNode = findNode(baseRoot, selectedMullion.parentNodeId);
    if (!parentNode) return;

    const idx = selectedMullion.mullionIndex;
    const isVert = selectedMullion.direction === 'vertical';
    const hasChildren = Boolean(parentNode.children && parentNode.children.length > 0);
    const isFlatSashMullion =
      !hasChildren &&
      parentNode.splitType !== 'sash_mullion' &&
      Boolean(parentNode.sashMullions && parentNode.sashMullions.count > 1);

    // Đố hở chân (đố ngay trên ô để trống): gộp ô trống vào ô phía trên
    const nextCell = parentNode.children?.[idx + 1];
    if (parentNode.splitDirection === 'horizontal' && nextCell && isFootGapCell(nextCell)) {
      footGap.removeCell(nextCell.id);
      setSelectedMullion(null);
      setIsMullionModalOpen(false);
      return;
    }

    if (parentNode.splitType === 'sash_mullion') {
      if (!parentNode.children || parentNode.children.length < 2) return;
      if (parentNode.children.length <= 2) {
        const survivingLeaf = parentNode.children[0];
        pushState(
          updateNode(baseRoot, parentNode.id, {
            ...pickGlassConfig(survivingLeaf),
            children: [],
            splitDirection: undefined,
            splitType: undefined,
            sashMullions: undefined,
          })
        );
      } else {
        if (idx < 0 || idx + 1 >= parentNode.children.length) return;
        const c1 = parentNode.children[idx];
        const c2 = parentNode.children[idx + 1];
        const mergedSpan = formatReferenceValue((isVert ? c1.w : c1.h) + (isVert ? c2.w : c2.h));
        const scaledC1 = c1.children?.length
          ? rescaleTree(c1, isVert ? mergedSpan / (c1.w || 1) : 1, isVert ? 1 : mergedSpan / (c1.h || 1))
          : c1;
        const mergedChild: SceneCellNode = {
          ...scaledC1,
          w: isVert ? mergedSpan : c1.w,
          h: isVert ? c1.h : mergedSpan,
        };
        const newChildren = [
          ...parentNode.children.slice(0, idx),
          mergedChild,
          ...parentNode.children.slice(idx + 2),
        ];
        const nextSashMullions = parentNode.sashMullions
          ? {
              ...parentNode.sashMullions,
              count: newChildren.length,
              direction: parentNode.sashMullions.direction || selectedMullion.direction,
              positions: newChildren.map((c) => (isVert ? c.w : c.h)),
            }
          : undefined;
        pushState(updateNode(baseRoot, parentNode.id, { children: newChildren, sashMullions: nextSashMullions }));
      }
    } else if (isFlatSashMullion && parentNode.sashMullions) {
      const flatPositions = resolveFlatSashMullionPositions(parentNode);
      if (flatPositions.length <= 2) {
        pushState(updateNode(baseRoot, parentNode.id, { sashMullions: undefined }));
      } else {
        if (idx < 0 || idx + 1 >= flatPositions.length) return;
        const mergedSpan = formatReferenceValue(flatPositions[idx] + flatPositions[idx + 1]);
        const nextPositions = [
          ...flatPositions.slice(0, idx),
          mergedSpan,
          ...flatPositions.slice(idx + 2),
        ];
        pushState(
          updateNode(baseRoot, parentNode.id, {
            sashMullions: {
              ...parentNode.sashMullions,
              count: nextPositions.length,
              direction: parentNode.sashMullions.direction || selectedMullion.direction,
              positions: nextPositions,
            },
          })
        );
      }
    } else {
      if (!parentNode.children || parentNode.children.length === 0) return;
      if (parentNode.children.length <= 2) {
        const survivingLeaf = parentNode.children[0];
        const mergedNode: Partial<SceneCellNode> = {
          ...pickGlassConfig(survivingLeaf),
          children: [],
          splitDirection: undefined,
          splitType: undefined,
          sashType: survivingLeaf?.sashType || 'fixed',
          paneType: survivingLeaf?.paneType || 'glass',
        };
        pushState(updateNode(baseRoot, parentNode.id, mergedNode));
      } else {
        if (idx < 0 || idx + 1 >= parentNode.children.length) return;
        const c1 = parentNode.children[idx];
        const c2 = parentNode.children[idx + 1];
        const mergedSpan = formatReferenceValue((isVert ? c1.w : c1.h) + (isVert ? c2.w : c2.h));
        const scaledC1 = c1.children?.length
          ? rescaleTree(c1, isVert ? mergedSpan / (c1.w || 1) : 1, isVert ? 1 : mergedSpan / (c1.h || 1))
          : c1;
        const mergedChild: SceneCellNode = {
          ...scaledC1,
          w: isVert ? mergedSpan : c1.w,
          h: isVert ? c1.h : mergedSpan,
        };
        const newChildren = [
          ...parentNode.children.slice(0, idx),
          mergedChild,
          ...parentNode.children.slice(idx + 2),
        ];
        pushState(updateNode(baseRoot, parentNode.id, { children: newChildren }));
      }
    }

    setSelectedMullion(null);
    setIsMullionModalOpen(false);
    toast.success('Đã xóa thanh đố thành công');
  };

  const handleLocalTransposeMullion = (parentId: string, mullionIndex: number) => {
    const targetParent = findNode(rootCell, parentId);
    if (!targetParent || !targetParent.children || targetParent.children.length < 2) {
      toast.error('Không tìm thấy giao điểm đố vuông góc để đảo chiều');
      return;
    }

    const transposeTwoLevelSplit = (outerNode: SceneCellNode): SceneCellNode | 'blocked' | null => {
      if (!outerNode.children || outerNode.children.length !== 2 || !outerNode.splitDirection) {
        return null;
      }
      const isOuterVert = outerNode.splitDirection === 'vertical';
      const innerDir: 'vertical' | 'horizontal' = isOuterVert ? 'horizontal' : 'vertical';
      const [c0, c1] = outerNode.children;
      const c0HasInner = c0.children?.length === 2 && c0.splitDirection === innerDir;
      const c1HasInner = c1.children?.length === 2 && c1.splitDirection === innerDir;
      if (!c0HasInner && !c1HasInner) return null;
      if (footGap.blockTranspose(outerNode)) return 'blocked';

      const refInner = c0HasInner ? c0 : c1;
      const innerDim0 = isOuterVert ? refInner.children![0].h : refInner.children![0].w;
      const innerDim1 = isOuterVert ? refInner.children![1].h : refInner.children![1].w;

      const c0A: SceneCellNode = c0HasInner
        ? c0.children![0]
        : { ...c0, id: `${c0.id}-a`, w: isOuterVert ? c0.w : innerDim0, h: isOuterVert ? innerDim0 : c0.h };
      const c0B: SceneCellNode = c0HasInner
        ? c0.children![1]
        : { ...c0, id: `${c0.id}-b`, w: isOuterVert ? c0.w : innerDim1, h: isOuterVert ? innerDim1 : c0.h };
      const c1A: SceneCellNode = c1HasInner
        ? c1.children![0]
        : { ...c1, id: `${c1.id}-a`, w: isOuterVert ? c1.w : innerDim0, h: isOuterVert ? innerDim0 : c1.h };
      const c1B: SceneCellNode = c1HasInner
        ? c1.children![1]
        : { ...c1, id: `${c1.id}-b`, w: isOuterVert ? c1.w : innerDim1, h: isOuterVert ? innerDim1 : c1.h };

      const newBranch0: SceneCellNode = {
        id: `${outerNode.id}-tr-0`,
        w: isOuterVert ? outerNode.w : innerDim0,
        h: isOuterVert ? innerDim0 : outerNode.h,
        splitDirection: outerNode.splitDirection,
        splitType: outerNode.splitType || 'mullion',
        sashType: 'fixed',
        paneType: 'glass',
        children: [
          { ...c0A, w: c0.w, h: isOuterVert ? innerDim0 : c0A.h },
          { ...c1A, w: c1.w, h: isOuterVert ? innerDim0 : c1A.h },
        ],
      };
      const newBranch1: SceneCellNode = {
        id: `${outerNode.id}-tr-1`,
        w: isOuterVert ? outerNode.w : innerDim1,
        h: isOuterVert ? innerDim1 : outerNode.h,
        splitDirection: outerNode.splitDirection,
        splitType: outerNode.splitType || 'mullion',
        sashType: 'fixed',
        paneType: 'glass',
        children: [
          { ...c0B, w: c0.w, h: isOuterVert ? innerDim1 : c0B.h },
          { ...c1B, w: c1.w, h: isOuterVert ? innerDim1 : c1B.h },
        ],
      };

      return {
        ...outerNode,
        splitDirection: innerDir,
        children: [newBranch0, newBranch1],
      };
    };

    const directTransposed = transposeTwoLevelSplit(targetParent);
    if (directTransposed === 'blocked') return;
    if (directTransposed) {
      pushState(updateNode(rootCell, targetParent.id, directTransposed));
      toast.success('Đã đảo chiều ưu tiên giao điểm đố (Local transpose)');
      return;
    }

    const grandParent = findParentNode(rootCell, targetParent.id);
    if (grandParent) {
      const parentTransposed = transposeTwoLevelSplit(grandParent);
      if (parentTransposed === 'blocked') return;
      if (parentTransposed) {
        pushState(updateNode(rootCell, grandParent.id, parentTransposed));
        toast.success('Đã đảo chiều ưu tiên giao điểm đố (Local transpose)');
        return;
      }
    }

    toast.error('Cần có giao điểm đố ngang - dọc (T hoặc +) để đảo chiều ưu tiên');
  };

  const handleSaveGrille = (config: GlassGrilleConfig, applyToAllSashes: boolean) => {
    if (!grilleEditingCell) return;
    if (applyToAllSashes) {
      const updateAllLeaves = (node: SceneCellNode): SceneCellNode => {
        if (!node.children || node.children.length === 0) {
          if (node.paneType === 'glass') {
            return { ...node, grilleConfig: { ...config } };
          }
          return node;
        }
        return { ...node, children: node.children.map(updateAllLeaves) };
      };
      pushState(updateAllLeaves(rootCell));
      toast.success('Đã áp dụng mẫu nan đồng cho tất cả các cánh kính');
    } else {
      pushState(updateNode(rootCell, grilleEditingCell.id, { grilleConfig: config }));
      toast.success('Đã cập nhật nan đồng cho ô kính');
    }
    setIsGrilleModalOpen(false);
    setGrilleEditingCell(null);
  };

  const initialSystemConfig = useMemo(
    () => ({ ...((door?.systemConfig || {}) as Record<string, unknown>), ...apexOverride?.config }),
    [door?.systemConfig, apexOverride]
  );
  const apexGlassId = apexOverride?.glassId && usesGlass(rootCell, apexOverride.glassId) ? apexOverride.glassId : undefined;

  const comboSettingsPayload = useMemo(
    () => toComboSettingsPayload(comboSettings.settings, validSelectedComboIds),
    [comboSettings.settings, validSelectedComboIds]
  );

  // Một nguồn dựng payload calculate: dùng chung cho BOM realtime và dò độ trừ khi chia đố cân bằng kính
  const buildCalculatePayload = useCallback(
    (rootOverride?: SceneCellNode, options?: { glassProbe?: boolean }): DoorCalculateRequest => {
      const {
        drawing: _legacyDrawing,
        frame: _legacyFrame,
        sash: _legacySash,
        mullion: _legacyMullion,
        bead: _legacyBead,
        bead_joint: _legacyBeadJoint,
        cells: _legacyCells,
        extras: _legacyExtras,
        ...canonicalInitialConfig
      } = initialSystemConfig;

      return {
        doorId: door?.id || undefined,
        width: w,
        height: h,
        ...(options?.glassProbe ? { glassProbe: true } : {}),
        systemConfig: {
          ...canonicalInitialConfig,
          ...(initialSystemConfig.curtain_wall !== undefined
            ? { curtain_wall: initialSystemConfig.curtain_wall }
            : {}),
          ...(initialSystemConfig.sash_layout !== undefined
            ? { sash_layout: initialSystemConfig.sash_layout }
            : {}),
          w,
          h,
          frameShape,
          aluminumColor: resolvedAluminumColor,
          rootCell: rootOverride ?? rootCell,
          frameConfig,
          sashConfig,
          seriesId: effectiveSeriesId,
          selectedComboIds: validSelectedComboIds,
          selectedComboQuantities: validSelectedComboQuantities,
          ...comboSettingsPayload,
          selectedComboId: validSelectedComboIds[0] || null,
          selectedAccessories,
        },
      };
    },
    [door?.id, initialSystemConfig, w, h, frameShape, resolvedAluminumColor, rootCell, frameConfig, sashConfig, effectiveSeriesId, validSelectedComboIds, validSelectedComboQuantities, comboSettingsPayload, selectedAccessories]
  );

  const balancedSplit = useBalancedSplit({
    isOpen,
    sketchMode,
    rootCell,
    frameShape,
    buildCalculatePayload,
    pushState,
    blockOnCell: footGap.blockOnCell,
    selectedCellId,
    setSelectedCellId,
    balancingRef,
    setIsBalancing,
  });
  const handleSplitMullion = (count: number, direction: 'vertical' | 'horizontal') =>
    void balancedSplit.handleSplitMullion(count, direction);
  const handleCoupleFrame = (direction: 'vertical' | 'horizontal') =>
    void balancedSplit.handleCoupleFrame(direction);
  const handleSplitSashMullion = (count: number, direction: 'vertical' | 'horizontal') =>
    void balancedSplit.handleSplitSashMullion(count, direction);
  const handleRebalanceSplit = () => void balancedSplit.handleRebalanceSplit();

  // Realtime calculate BOM
  useEffect(() => {
    if (!isOpen || sketchMode) {
      setIsCalculating(false);
      return;
    }
    let isMounted = true;
    setIsCalculating(true);

    const timer = setTimeout(async () => {
      try {
        const payload = buildCalculatePayload();
        const res = await calculateDoor(payload);
        if (isMounted) {
          setCalcData(res);
          setCalcFailed(false);
          const autoIds = (payload.systemConfig?.autoComboIds ?? []) as number[];
          setSelectedComboQuantities((prev) => syncAutoQuantities(prev, res.comboSets, autoIds));
        }
      } catch (err) {
        console.warn('Calc error', err);
        if (isMounted) setCalcFailed(true);
      } finally {
        if (isMounted) setIsCalculating(false);
      }
    }, 250);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [isOpen, sketchMode, buildCalculatePayload]);

  const handleToggleCombo = (comboId: number) => {
    // Combo vừa chọn thì tự điền số bộ; bỏ chọn thì xóa luôn đích và ghi đè
    comboSettings.resetCombo(comboId, !selectedComboIds.includes(comboId));
    setSelectedComboIds((prev) =>
      prev.includes(comboId) ? prev.filter((id) => id !== comboId) : [...prev, comboId]
    );
    // Bỏ chọn (hoặc chọn lại) combo thì xóa số lượng cũ, quay về mặc định 1
    setSelectedComboQuantities((prev) => {
      const key = String(comboId);
      if (!(key in prev)) return prev;
      return Object.fromEntries(Object.entries(prev).filter(([k]) => k !== key));
    });
  };

  const handleSetComboQty = (comboId: number, qty: number) => {
    comboSettings.setAuto(comboId, false);
    setSelectedComboQuantities((prev) => ({ ...prev, [String(comboId)]: clampComboQty(qty) }));
  };

  const handleUpdateComboQty = (comboId: number, delta: number) => {
    comboSettings.setAuto(comboId, false);
    setSelectedComboQuantities((prev) => ({
      ...prev,
      [String(comboId)]: clampComboQty(clampComboQty(prev[String(comboId)]) + delta),
    }));
  };

  const handleUpdateAccessoryQty = (accessoryId: number, delta: number) => {
    setSelectedAccessories((prev) => {
      const existing = prev.find((a) => a.accessoryId === accessoryId);
      if (existing) {
        const newQty = existing.quantity + delta;
        if (newQty <= 0) {
          return prev.filter((a) => a.accessoryId !== accessoryId);
        }
        return prev.map((a) => (a.accessoryId === accessoryId ? { ...a, quantity: newQty } : a));
      }
      if (delta > 0) {
        return [...prev, { accessoryId, quantity: delta }];
      }
      return prev;
    });
  };

  const handleSetAccessoryQty = (accessoryId: number, qty: number) => {
    setSelectedAccessories((prev) => {
      if (qty <= 0) {
        return prev.filter((a) => a.accessoryId !== accessoryId);
      }
      const existing = prev.find((a) => a.accessoryId === accessoryId);
      if (existing) {
        return prev.map((a) => (a.accessoryId === accessoryId ? { ...a, quantity: qty } : a));
      }
      return [...prev, { accessoryId, quantity: qty }];
    });
  };

  const handleClearAllAccessories = () => {
    setSelectedComboIds([]);
    setSelectedComboQuantities({});
    comboSettings.reset();
    setSelectedAccessories([]);
  };

  // Save Mutation
  const { mutate: saveMutation, isPending: isSaving } = useMutation({
    mutationFn: async () => {
      if (isCalculating && comboSettingsPayload.autoComboIds.length > 0) {
        throw new Error('Đang tính số bộ combo, vui lòng bấm lưu lại sau giây lát');
      }
      let imageB64: string | undefined = undefined;
      try {
        const svgEl = document.getElementById('studio-export-cad-svg') || document.getElementById('door-cad-svg');
        if (svgEl) {
          const clone = svgEl.cloneNode(true) as SVGSVGElement;
          clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
          const svgString = new XMLSerializer().serializeToString(clone);
          imageB64 = `data:image/svg+xml;utf8,${encodeURIComponent(svgString)}`;
        }
      } catch (err) {
        console.warn('Cannot serialize CAD SVG:', err);
      }

      const {
        drawing: _legacyDrawing,
        frame: _legacyFrame,
        sash: _legacySash,
        mullion: _legacyMullion,
        bead: _legacyBead,
        bead_joint: _legacyBeadJoint,
        cells: _legacyCells,
        extras: _legacyExtras,
        ...canonicalInitialConfig
      } = initialSystemConfig;

      const preferredColorId =
        apexOverride?.colorId ??
        door?.colorId ??
        (typeof initialSystemConfig.colorId === 'number' ? initialSystemConfig.colorId : null);
      const matchedColorId = sketchMode
        ? null
        : resolveStudioColorId(resolvedAluminumColor, availableBrandColors, preferredColorId);

      const sysConfig = {
        ...canonicalInitialConfig,
        ...(initialSystemConfig.curtain_wall !== undefined
          ? { curtain_wall: initialSystemConfig.curtain_wall }
          : {}),
        ...(initialSystemConfig.sash_layout !== undefined
          ? { sash_layout: initialSystemConfig.sash_layout }
          : {}),
        w,
        h,
        frameShape,
        aluminumColor: resolvedAluminumColor,
        hardwareColor: (hardwareColor || '').trim(),
        rootCell,
        frameConfig,
        sashConfig,
        seriesId: effectiveSeriesId,
        selectedComboIds: validSelectedComboIds,
        selectedComboQuantities: validSelectedComboQuantities,
        ...comboSettingsPayload,
        selectedComboId: validSelectedComboIds[0] || null,
        selectedAccessories,
      };

      if (onCustomSave) {
        await onCustomSave({
          name,
          code,
          type,
          doorSeriesId: effectiveSeriesId || null,
          colorId: matchedColorId,
          glassId: apexGlassId,
          width: w,
          height: h,
          specification: specification.trim(),
          systemConfig: sysConfig,
          imageB64,
        });
        return {
          id: door?.id || 0,
          name,
          code,
          type,
          doorSeriesId: effectiveSeriesId || undefined,
          imagePath: door?.imagePath || null,
          specification: specification.trim(),
          systemConfig: sysConfig,
          createdAt: '',
          updatedAt: '',
        } as Door;
      }

      const payload: DoorCreate = {
        name,
        code,
        type,
        doorSeriesId: effectiveSeriesId || null,
        imageB64,
        specification: specification.trim(),
        systemConfig: sysConfig,
      };

      if (door?.id) {
        return updateDoor(door.id, { data: payload as DoorUpdate });
      }
      return createDoor({ data: payload });
    },
    onSuccess: (savedDoor: Door) => {
      queryClient.invalidateQueries({ queryKey: ['doors'] });
      queryClient.invalidateQueries({ queryKey: ['door-templates'] });
      queryClient.invalidateQueries({ queryKey: ['doors-stats'] });
      queryClient.invalidateQueries({ queryKey: ['project_positions'] });
      if (!onCustomSave) {
        toast.success(isSystemTemplate ? COPY_ON_SAVE_TOAST : door?.id ? 'Cập nhật thiết kế thành công' : 'Lưu thiết kế thành công');
      }
      onSaveSuccess?.(savedDoor);
      onClose();
    },
    onError: (err) => showErrorToast(err, 'Lưu thiết kế thất bại'),
  });

  const captureEditor = (): StudioEditorState => ({
    w, h, type, frameShape, aluminumColor, hardwareColor, seriesId, frameConfig, sashConfig,
    selectedComboIds, selectedComboQuantities, comboSettings: comboSettings.settings, selectedAccessories,
    rootCell, history, historyIdx, override: apexOverride,
  });

  /** Đặt lại toàn bộ state vẽ (áp hoặc hoàn tác thiết kế APEX); không nạp lại `door` */
  const restoreEditor = (next: StudioEditorState) => {
    prevSeriesIdRef.current = next.seriesId; // không để hiệu ứng đổi hệ tự đổi màu
    setW(next.w);
    setH(next.h);
    setType(next.type);
    setFrameShape(next.frameShape);
    setAluminumColor(next.aluminumColor);
    setHardwareColor(next.hardwareColor);
    setSeriesId(next.seriesId);
    setFrameConfig(next.frameConfig);
    setSashConfig(next.sashConfig);
    setSelectedComboIds(next.selectedComboIds);
    setSelectedComboQuantities(next.selectedComboQuantities);
    comboSettings.load({
      autoComboIds: next.comboSettings.autoIds,
      selectedComboTargets: next.comboSettings.targets,
      selectedComboOverrides: next.comboSettings.overrides,
    });
    setSelectedAccessories(next.selectedAccessories);
    setRootCell(next.rootCell);
    setHistory(next.history);
    setHistoryIdx(next.historyIdx);
    setApexOverride(next.override);
    setSelectedCellId(null);
    setSelectedMullion(null);
    setIsMullionModalOpen(false);
    setIsGrilleModalOpen(false);
    setGrilleEditingCell(null);
  };

  /** Thiết kế đang vẽ, đúng như lúc bấm Lưu, để gửi cho APEX */
  const studioDesign = () => ({
    width: w,
    height: h,
    doorType: type || null,
    doorSeriesId: effectiveSeriesId ?? null,
    colorId: resolveStudioColorId(resolvedAluminumColor, availableBrandColors, apexOverride?.colorId ?? door?.colorId),
    glassId: apexGlassId ?? null,
    systemConfig: { ...buildCalculatePayload().systemConfig, hardwareColor: (hardwareColor || '').trim() } as Record<string, unknown>,
  });

  const selectedCellNode = selectedCellId ? findNode(rootCell, selectedCellId) : null;
  const parentOfSelected = selectedCellId ? findParentNode(rootCell, selectedCellId) : null;
  const isSelectedInPair =
    parentOfSelected &&
    parentOfSelected.children &&
    parentOfSelected.children.length === 2 &&
    parentOfSelected.splitDirection === 'vertical' &&
    (parentOfSelected.splitType === 'sash_pair' || parentOfSelected.sashType === 'swing_double');
  const effectiveSashType: SashOpenType = isSelectedInPair
    ? (parentOfSelected.sashType || 'swing_double')
    : (selectedCellNode?.sashType || currentSashType);
  const isSelectedInsideSash = selectedCellId ? isInsideSash(rootCell, selectedCellId) : false;
  const selectedFrameUnitInfo = useMemo(
    () => (selectedCellId ? findEnclosingFrameUnit(rootCell, selectedCellId) : null),
    [rootCell, selectedCellId]
  );
  const handleUpdateSelectedFrameUnit = (updates: Partial<SceneCellNode>) => {
    const targetUnitId = selectedFrameUnitInfo?.unitNode.id ?? selectedCellId;
    if (!targetUnitId) return;
    pushState(updateNode(rootCell, targetUnitId, updates));
  };

  return {
    visibleNavTabs,
    activeMainTab,
    setActiveMainTab,
    w,
    setW,
    h,
    setH,
    name,
    setName,
    code,
    setCode,
    specification,
    setSpecification,
    type,
    setType,
    aluminumColor: resolvedAluminumColor,
    setAluminumColor,
    hardwareColor,
    setHardwareColor,
    frameShape,
    handleSelectFrameShape: footGap.selectFrameShape,
    footGap: footGap.controller,
    seriesId: effectiveSeriesId,
    setSeriesId,
    selectedComboIds: validSelectedComboIds,
    selectedComboQuantities: validSelectedComboQuantities,
    isComboListReady: isCombosLoaded && !isCombosFetching,
    comboSettings,
    selectedAccessories,
    frameConfig,
    setFrameConfig,
    sashConfig,
    setSashConfig,
    activeLeftTab,
    setActiveLeftTab,
    currentSashType,
    selectedCellId,
    setSelectedCellId,
    selectedCellNode,
    effectiveSashType,
    isSelectedInsideSash,
    selectedFrameUnitInfo,
    selectedMullion,
    setSelectedMullion,
    isMullionModalOpen,
    setIsMullionModalOpen,
    isGrilleModalOpen,
    setIsGrilleModalOpen,
    grilleEditingCell,
    setGrilleEditingCell,
    rootCell,
    history,
    historyIdx,
    calcData,
    isCalculating,
    calcFailed,
    isBalancing,
    availableSeries,
    allAvailableSeries,
    isSeriesOfBrand,
    availableProfiles,
    allBrandProfiles,
    availableBeads,
    availableCombos,
    availableAccessories,
    availableBrands,
    availableAccessoryBrands,
    selectedBrandId: effectiveBrandId,
    setSelectedBrandId,
    availableGlasses,
    defaultGlass,
    dynamicAluminumColors,
    handleUndo,
    handleRedo,
    handleReset,
    handleChangeDimension,
    handleSplitMullion,
    handleCoupleFrame,
    handleSplitSashMullion,
    handleRebalanceSplit,
    handleDeleteSelected,
    handleSelectSashType,
    handleUpdateDimension,
    handleUpdateSelectedCell,
    handleUpdateSelectedFrameUnit,
    handleApplyGlassVisualToAll,
    handleSelectMullion,
    handleSaveMullion,
    handleResizeSplit,
    handleDeleteMullion,
    handleLocalTransposeMullion,
    handleSaveGrille,
    handleToggleCombo,
    handleSetComboQty,
    handleUpdateComboQty,
    handleUpdateAccessoryQty,
    handleSetAccessoryQty,
    handleClearAllAccessories,
    saveMutation,
    isSaving,
    isSystemTemplate,
    pushState,
    captureEditor,
    restoreEditor,
    studioDesign,
    availableBrandColors,
    isBusy: isBalancing,
  };
}
