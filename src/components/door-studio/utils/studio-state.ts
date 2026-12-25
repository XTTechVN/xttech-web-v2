// Hàm thuần của Studio: chuẩn hóa `systemConfig` đã lưu thành state vẽ, và áp bản thiết kế APEX vào state đang vẽ.
import { BrandColor, Door, DoorSeries, SelectedAccessoryItem, normalizeDoorType } from '@/types';
import type { AssistantStudioDesign } from '@/types';
import {
  FrameShape, SceneCellNode, FrameConfig, SashConfig, FrameCornerJoint, SashCornerJoint, BeadCornerJoint,
  SashOffsetScope, SashOffsetValues, SashVariantProfiles, DoorCustomExtraItem, DoorSystemFamily,
  DEFAULT_FRAME_CONFIG, DEFAULT_SASH_CONFIG,
} from '../studio-types';
import { createDefaultRootCell, ensureRootCellDimensions } from './door-tree-utils';
import { normalizeFootGaps } from './foot-gap-utils';
import { parseStudioProfileId, type StudioProfileId } from './profile-combine-utils';
import { clampComboQty } from '../panels/accessories/types';
import type { ComboSettings } from '../hooks/use-combo-settings';

/** Còn ô nào dùng kính này không (người dùng có thể đã tự đổi kính sau khi APEX áp) */
export const usesGlass = (node: SceneCellNode, glassId: number): boolean =>
  node.children?.length ? node.children.some((child) => usesGlass(child, glassId)) : node.glassId === glassId;

function pickNumber(sources: Array<Record<string, unknown> | undefined>, keys: string[], fallback: number): number {
  for (const src of sources) {
    if (!src) continue;
    for (const key of keys) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') {
        const num = Number(val);
        if (!Number.isNaN(num)) return num;
      }
    }
  }
  return fallback;
}

function pickString(sources: Array<Record<string, unknown> | undefined>, keys: string[], fallback: string): string {
  for (const src of sources) {
    if (!src) continue;
    for (const key of keys) {
      const val = src[key];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return String(val).trim();
      }
    }
  }
  return fallback;
}

function pickBool(sources: Array<Record<string, unknown> | undefined>, keys: string[], fallback: boolean): boolean {
  for (const src of sources) {
    if (!src) continue;
    for (const key of keys) {
      const val = src[key];
      if (val !== undefined && val !== null) {
        return Boolean(val);
      }
    }
  }
  return fallback;
}

function parseProfileId(val: unknown): StudioProfileId | undefined {
  return parseStudioProfileId(val);
}

const LEGACY_FAMILY_MAP: Record<string, DoorSystemFamily> = {
  'cua-di': 'Cửa đi mở quay',
  'cua-so': 'Cửa sổ mở quay/Hất',
  'cua-di-lua': 'Cửa đi lùa',
  'cua-so-lua': 'Cửa sổ lùa',
  'gap-xep': 'Cửa xếp trượt',
  'xep-truot': 'Cửa xếp trượt',
  'truot-quay': 'Cửa trượt quay',
  'cua-truot-quay': 'Cửa trượt quay',
};

const LEGACY_CORNER_JOINT_MAP: Record<string, string> = {
  '45': '45',
  '45-do': '45',
  '45-di': '45',
  '45_all': '45',
  '45-90': '45_top_90_bot',
  '45_top_90_bot': '45_top_90_bot',
  '90-di': '90_vert',
  '90-dung': '90_vert',
  '90_vert': '90_vert',
  '90': '90_vert',
  '90-do': '90_horiz',
  '90-so': '90_horiz',
  '90-ngang': '90_horiz',
  '90_horiz': '90_horiz',
  '63': '63',
  'd-trai': 'd_left',
  'd_left': 'd_left',
  'd-phai': 'd_right',
  'd_right': 'd_right',
};

function normalizeCornerJoint(val: unknown, fallback: string): string {
  const s = String(val || '').trim().toLowerCase();
  if (!s) return fallback;
  if (LEGACY_CORNER_JOINT_MAP[s]) {
    return LEGACY_CORNER_JOINT_MAP[s];
  }
  if (s.includes('d_left') || s.includes('d-trai')) return 'd_left';
  if (s.includes('d_right') || s.includes('d-phai')) return 'd_right';
  if (s.includes('45') && s.includes('90')) return '45_top_90_bot';
  if (s.includes('63')) return '63';
  if (s.includes('90')) {
    if (s.includes('ngang') || s.includes('horiz') || s.includes('90-so') || s.includes('90-do')) return '90_horiz';
    return '90_vert';
  }
  if (s.includes('45')) return '45';
  return fallback;
}

function normalizeSashFamily(rawFamily: unknown, doorType?: string | null): DoorSystemFamily {
  const f = String(rawFamily || '').trim();
  if (
    f === 'Cửa sổ mở quay/Hất' ||
    f === 'Cửa đi mở quay' ||
    f === 'Cửa đi lùa' ||
    f === 'Cửa sổ lùa' ||
    f === 'Cửa xếp trượt' ||
    f === 'Cửa trượt quay'
  ) {
    return f;
  }
  const fl = f.toLowerCase();
  if (LEGACY_FAMILY_MAP[fl]) {
    return LEGACY_FAMILY_MAP[fl];
  }
  const dt = (doorType || '').toLowerCase();
  if (
    fl.includes('trượt quay') ||
    fl.includes('truot quay') ||
    fl.includes('truot-quay') ||
    dt === 'sliding_casement_door' ||
    dt === 'truot_quay'
  ) {
    return 'Cửa trượt quay';
  }
  if (fl === 'cửa trượt lùa') {
    return dt === 'cs' || dt.includes('so') ? 'Cửa sổ lùa' : 'Cửa đi lùa';
  }
  if (
    fl.includes('xếp trượt') ||
    fl.includes('xep truot') ||
    fl.includes('gấp xếp') ||
    fl.includes('gap-xep') ||
    dt.includes('folding') ||
    dt === 'gap_xep'
  ) {
    return 'Cửa xếp trượt';
  }
  if (
    fl.includes('lùa') ||
    fl.includes('trượt') ||
    fl.includes('lua') ||
    dt.includes('sliding') ||
    dt === 'cl' ||
    dt === 'di_lua' ||
    dt === 'so_lua'
  ) {
    if (fl.includes('sổ') || fl.includes('so') || dt === 'cs' || dt.includes('so') || dt.includes('window')) {
      return 'Cửa sổ lùa';
    }
    return 'Cửa đi lùa';
  }
  if (
    fl.includes('cửa đi') ||
    fl.includes('cua di') ||
    fl === 'cua-di' ||
    dt === 'cd' ||
    dt === 'casement_door' ||
    dt === 'di_mo'
  ) {
    return 'Cửa đi mở quay';
  }
  return 'Cửa sổ mở quay/Hất';
}

export function inferSashFamilyFromSashType(
  sashType: string,
  currentFamily: string,
  doorType: string
): string | null {
  const st = (sashType || '').trim().toLowerCase();
  if (!st || st === 'fixed') return null;

  if (st.startsWith('cua-di-truot-quay-') || st.startsWith('truot-quay-')) {
    return 'Cửa trượt quay';
  }
  if (st.startsWith('di-lua-')) {
    return 'Cửa đi lùa';
  }
  if (st.startsWith('so-lua-')) {
    return 'Cửa sổ lùa';
  }
  if (st.startsWith('cua-gap-xep-')) {
    return 'Cửa xếp trượt';
  }
  if (st.startsWith('cua-di-')) {
    return 'Cửa đi mở quay';
  }
  if (st.startsWith('so-')) {
    return 'Cửa sổ mở quay/Hất';
  }

  // Các mã kiểu mở đơn lẻ (từ CellInspector hoặc node lá)
  if (
    st === 'awning' ||
    st === 'tilt' ||
    st === 'tilt_turn' ||
    st === 'tilt_down' ||
    st === 'mo-hat' ||
    st === 'mo-lat' ||
    st.includes('mo-hat')
  ) {
    return 'Cửa sổ mở quay/Hất';
  }

  if (
    st === 'sliding' ||
    st === 'lua-trai' ||
    st === 'lua-phai' ||
    st === '2-chieu' ||
    st === '1-chieu'
  ) {
    if (currentFamily === 'Cửa đi lùa' || currentFamily === 'Cửa sổ lùa') {
      return currentFamily;
    }
    const dt = (doorType || '').toLowerCase();
    if (dt === 'cs' || dt.includes('window') || currentFamily === 'Cửa sổ mở quay/Hất') {
      return 'Cửa sổ lùa';
    }
    return 'Cửa đi lùa';
  }

  if (
    st === 'swing_left' ||
    st === 'swing_right' ||
    st === 'swing_double' ||
    st.startsWith('le-trai') ||
    st.startsWith('le-phai')
  ) {
    if (currentFamily === 'Cửa đi mở quay' || currentFamily === 'Cửa sổ mở quay/Hất') {
      return currentFamily;
    }
    const dt = (doorType || '').toLowerCase();
    if (
      dt === 'cd' ||
      dt.includes('door') ||
      currentFamily === 'Cửa đi lùa' ||
      currentFamily === 'Cửa xếp trượt'
    ) {
      return 'Cửa đi mở quay';
    }
    return 'Cửa sổ mở quay/Hất';
  }

  return null;
}

function mapRawExtraItem(raw: unknown, idx: number, target: 'frame' | 'sash'): DoorCustomExtraItem {
  const r = (raw || {}) as Record<string, unknown>;
  const rawPid = pickString([r], ['profileId', 'profile'], '');
  return {
    id: pickString([r], ['id'], `extra_${target}_${idx}`),
    profileId: parseProfileId(rawPid),
    profileCode: r.profileCode ? String(r.profileCode) : undefined,
    profileName: r.profileName ? String(r.profileName) : undefined,
    note: pickString([r], ['note'], ''),
    formulaLen: pickString([r], ['formulaLen', 'formula_len'], target === 'frame' ? 'W' : 'Ws'),
    angle1: pickNumber([r], ['angle1'], 90),
    angle2: pickNumber([r], ['angle2'], 90),
    qty: Math.max(1, pickNumber([r], ['qty'], 1)),
    fixedQty: pickBool([r], ['fixedQty', 'fixed_qty'], target === 'frame'),
    target,
  };
}

function isValidRawExtraItem(raw: unknown): boolean {
  const r = (raw || {}) as Record<string, unknown>;
  const pid = parseProfileId(r.profileId ?? r.profile);
  const code = String(r.profileCode || '').trim();
  return pid !== undefined || Boolean(code);
}

function normalizeExtrasList(
  explicitExtras: unknown,
  target: 'frame' | 'sash'
): DoorCustomExtraItem[] {
  if (Array.isArray(explicitExtras) && explicitExtras.length > 0) {
    return explicitExtras
      .filter(isValidRawExtraItem)
      .map((item, idx) => mapRawExtraItem(item, idx, target));
  }
  return [];
}

function parseVariantEntry(raw: unknown, fallbackLeft?: StudioProfileId): SashVariantProfiles {
  if (typeof raw === 'number' || typeof raw === 'string') {
    const pid = parseProfileId(raw) ?? fallbackLeft;
    return {
      leftProfileId: pid,
      topProfileId: undefined,
      rightProfileId: undefined,
      bottomProfileId: undefined,
    };
  }
  if (raw && typeof raw === 'object') {
    const d = raw as Record<string, unknown>;
    const leftId = parseProfileId(pickString([d], ['leftProfileId', '1', 'left'], '')) ?? fallbackLeft;
    const topId = parseProfileId(pickString([d], ['topProfileId', '2', 'top'], ''));
    const rightId = parseProfileId(pickString([d], ['rightProfileId', '3', 'right'], ''));
    const bottomId = parseProfileId(pickString([d], ['bottomProfileId', '4', 'bot', 'bottom'], ''));
    return {
      leftProfileId: leftId,
      topProfileId: topId && topId !== leftId ? topId : undefined,
      rightProfileId: rightId && rightId !== leftId ? rightId : undefined,
      bottomProfileId: bottomId && bottomId !== (topId || leftId) ? bottomId : undefined,
    };
  }
  return { leftProfileId: fallbackLeft };
}

export function normalizeInitialFrameConfig(sc: Record<string, unknown>): FrameConfig {
  const rawFc = (sc.frameConfig || {}) as Record<string, unknown>;
  const leftEdgeSrc = (rawFc.leftEdge || {}) as Record<string, unknown>;
  const topEdgeSrc = (rawFc.topEdge || {}) as Record<string, unknown>;
  const rightEdgeSrc = (rawFc.rightEdge || {}) as Record<string, unknown>;
  const bottomEdgeSrc = (rawFc.bottomEdge || {}) as Record<string, unknown>;
  const archSrc = (rawFc.archConfig || {}) as Record<string, unknown>;

  const isOpenBottom =
    rawFc.isOpenBottom !== undefined
      ? Boolean(rawFc.isOpenBottom)
      : DEFAULT_FRAME_CONFIG.isOpenBottom;

  const cornerJoint = normalizeCornerJoint(
    pickString([rawFc], ['cornerJoint'], ''),
    DEFAULT_FRAME_CONFIG.cornerJoint
  ) as FrameCornerJoint;

  const beadCornerJoint = normalizeCornerJoint(
    pickString([rawFc], ['beadCornerJoint'], ''),
    DEFAULT_FRAME_CONFIG.beadCornerJoint
  ) as BeadCornerJoint;

  const leftPid = parseProfileId(leftEdgeSrc.profileId);
  const topPid = parseProfileId(topEdgeSrc.profileId) ?? leftPid;
  const rightPid = parseProfileId(rightEdgeSrc.profileId) ?? leftPid;
  const bottomPid = parseProfileId(bottomEdgeSrc.profileId) ?? leftPid;

  const rawMullionMode = pickString([rawFc], ['mullionMode'], '');
  const rawMullionPid = parseProfileId(rawFc.mullionProfileId);
  const mullionMode: FrameConfig['mullionMode'] =
    rawMullionMode === 'separate'
      ? 'separate'
      : rawMullionMode === 'single' || rawMullionMode === 'shared' || (rawMullionMode !== 'none' && rawMullionPid !== undefined)
        ? 'single'
        : rawMullionMode === 'none'
          ? 'none'
          : DEFAULT_FRAME_CONFIG.mullionMode;

  const mullionPid = mullionMode === 'none' ? undefined : rawMullionPid;
  const mullionVertPid =
    mullionMode === 'separate'
      ? parseProfileId(rawFc.mullionVertProfileId ?? rawFc.mullionProfileId)
      : undefined;
  const mullionHorizPid =
    mullionMode === 'separate'
      ? parseProfileId(rawFc.mullionHorizProfileId ?? rawFc.mullionProfileId)
      : undefined;

  const beadPid = parseProfileId(rawFc.beadProfileId);
  const couplingPid = parseProfileId(rawFc.couplingProfileId);

  return {
    ...DEFAULT_FRAME_CONFIG,
    ...(rawFc as Partial<FrameConfig>),
    isOpenBottom,
    cornerJoint,
    beadCornerJoint,
    mullionMode,
    mullionProfileId: mullionPid,
    mullionVertProfileId: mullionVertPid ?? (rawFc.mullionVertProfileId as StudioProfileId | undefined),
    mullionHorizProfileId: mullionHorizPid ?? (rawFc.mullionHorizProfileId as StudioProfileId | undefined),
    beadProfileId: beadPid,
    couplingProfileId: couplingPid,
    leftEdge: {
      ...DEFAULT_FRAME_CONFIG.leftEdge,
      ...(leftEdgeSrc as Partial<FrameConfig['leftEdge']>),
      profileId: leftPid,
      offsetMm: pickNumber([leftEdgeSrc], ['offsetMm'], 0),
    },
    topEdge: {
      ...DEFAULT_FRAME_CONFIG.topEdge,
      ...(topEdgeSrc as Partial<FrameConfig['topEdge']>),
      profileId: topPid,
      offsetMm: pickNumber([topEdgeSrc], ['offsetMm'], 0),
    },
    rightEdge: {
      ...DEFAULT_FRAME_CONFIG.rightEdge,
      ...(rightEdgeSrc as Partial<FrameConfig['rightEdge']>),
      profileId: rightPid,
      offsetMm: pickNumber([rightEdgeSrc], ['offsetMm'], 0),
    },
    bottomEdge: {
      ...DEFAULT_FRAME_CONFIG.bottomEdge,
      ...(bottomEdgeSrc as Partial<FrameConfig['bottomEdge']>),
      profileId: bottomPid,
      offsetMm: pickNumber([bottomEdgeSrc], ['offsetMm'], 0),
    },
    archConfig: {
      ...(DEFAULT_FRAME_CONFIG.archConfig || { isCutAtApex: false, bendingClampingMm: 250 }),
      ...(archSrc as Partial<NonNullable<FrameConfig['archConfig']>>),
    },
    extras: normalizeExtrasList(rawFc.extras, 'frame'),
  };
}

export function normalizeInitialSashConfig(sc: Record<string, unknown>, doorType?: string | null): SashConfig {
  const rawSc = (sc.sashConfig || {}) as Record<string, unknown>;
  const rawOffset = (rawSc.offsetMm || {}) as Record<string, unknown>;

  const family = normalizeSashFamily(pickString([rawSc], ['family'], ''), doorType);
  const ngamNgangMm = pickNumber([rawSc], ['ngamNgangMm'], DEFAULT_SASH_CONFIG.ngamNgangMm);
  const ngamDocMm = pickNumber([rawSc], ['ngamDocMm'], DEFAULT_SASH_CONFIG.ngamDocMm);
  const truDoDongMm = pickNumber([rawSc], ['truDoDongMm'], DEFAULT_SASH_CONFIG.truDoDongMm);
  const hoNenMm = pickNumber([rawSc], ['hoNenMm'], DEFAULT_SASH_CONFIG.hoNenMm);
  const rawHoLeVal = pickNumber(
    [rawSc],
    ['hoLeMm'],
    family === 'Cửa xếp trượt' ? 13 : Number.NaN
  );
  const hoLeMm = Number.isFinite(rawHoLeVal) ? rawHoLeVal : undefined;

  const rawSlidingJoints = (rawSc.slidingJoints || {}) as Record<string, unknown>;
  const cornerJoint = normalizeCornerJoint(
    pickString([rawSc, rawSlidingJoints], ['cornerJoint', 'leftSliding', 'left_sliding'], ''),
    DEFAULT_SASH_CONFIG.cornerJoint
  ) as SashCornerJoint;

  const slidingJoints = {
    leftSliding: normalizeCornerJoint(
      pickString([rawSlidingJoints], ['leftSliding', 'left_sliding'], cornerJoint),
      cornerJoint
    ) as SashCornerJoint,
    rightSliding: normalizeCornerJoint(
      pickString([rawSlidingJoints], ['rightSliding', 'right_sliding'], cornerJoint),
      cornerJoint
    ) as SashCornerJoint,
    centerSliding: normalizeCornerJoint(
      pickString([rawSlidingJoints], ['centerSliding', 'center_sliding'], cornerJoint),
      cornerJoint
    ) as SashCornerJoint,
  };

  const beadCornerJoint = normalizeCornerJoint(
    pickString([rawSc], ['beadCornerJoint'], ''),
    DEFAULT_SASH_CONFIG.beadCornerJoint
  ) as BeadCornerJoint;

  const baseOffset: SashOffsetValues = {
    left: pickNumber([rawOffset], ['left'], 0),
    top: pickNumber([rawOffset], ['top'], 0),
    right: pickNumber([rawOffset], ['right'], 0),
    bottom: pickNumber([rawOffset], ['bottom'], 0),
  };

  const rawOffsetApply = pickString([rawSc], ['offsetApplyTo'], 'all');
  const offsetApplyTo: SashOffsetScope =
    rawOffsetApply === 'left_sliding' || rawOffsetApply === 'right_sliding' || rawOffsetApply === 'center_sliding'
      ? rawOffsetApply
      : 'all';

  const rawSlidingOffsets = (rawSc.slidingOffsets || {}) as Record<string, Record<string, unknown>>;
  const zeroOffset: SashOffsetValues = { left: 0, top: 0, right: 0, bottom: 0 };
  const slidingOffsets: Partial<Record<SashOffsetScope, SashOffsetValues>> = {
    all: rawSlidingOffsets.all
      ? {
          left: pickNumber([rawSlidingOffsets.all], ['left'], 0),
          top: pickNumber([rawSlidingOffsets.all], ['top'], 0),
          right: pickNumber([rawSlidingOffsets.all], ['right'], 0),
          bottom: pickNumber([rawSlidingOffsets.all], ['bottom'], 0),
        }
      : offsetApplyTo === 'all'
      ? baseOffset
      : zeroOffset,
    left_sliding: rawSlidingOffsets.left_sliding
      ? {
          left: pickNumber([rawSlidingOffsets.left_sliding], ['left'], 0),
          top: pickNumber([rawSlidingOffsets.left_sliding], ['top'], 0),
          right: pickNumber([rawSlidingOffsets.left_sliding], ['right'], 0),
          bottom: pickNumber([rawSlidingOffsets.left_sliding], ['bottom'], 0),
        }
      : offsetApplyTo === 'left_sliding'
      ? baseOffset
      : zeroOffset,
    right_sliding: rawSlidingOffsets.right_sliding
      ? {
          left: pickNumber([rawSlidingOffsets.right_sliding], ['left'], 0),
          top: pickNumber([rawSlidingOffsets.right_sliding], ['top'], 0),
          right: pickNumber([rawSlidingOffsets.right_sliding], ['right'], 0),
          bottom: pickNumber([rawSlidingOffsets.right_sliding], ['bottom'], 0),
        }
      : offsetApplyTo === 'right_sliding'
      ? baseOffset
      : zeroOffset,
    center_sliding: rawSlidingOffsets.center_sliding
      ? {
          left: pickNumber([rawSlidingOffsets.center_sliding], ['left'], 0),
          top: pickNumber([rawSlidingOffsets.center_sliding], ['top'], 0),
          right: pickNumber([rawSlidingOffsets.center_sliding], ['right'], 0),
          bottom: pickNumber([rawSlidingOffsets.center_sliding], ['bottom'], 0),
        }
      : offsetApplyTo === 'center_sliding'
      ? baseOffset
      : zeroOffset,
  };

  const rawScVariants = (rawSc.rawVariants || {}) as Record<string, unknown>;
  const rawVariants = Object.keys(rawScVariants).length > 0 ? rawScVariants : undefined;
  const rawSlidingVariants = (rawSc.slidingVariants || {}) as Record<string, unknown>;
  const fallbackLeftPid = parseProfileId(rawSc.leftProfileId ?? rawSc.profileId);

  const leftVariant = parseVariantEntry(
    rawSlidingVariants.left_sliding ?? (rawVariants ? rawVariants['lua-trai'] : undefined),
    fallbackLeftPid
  );
  const rightVariant = parseVariantEntry(
    rawSlidingVariants.right_sliding ?? (rawVariants ? rawVariants['lua-phai'] : undefined),
    leftVariant.leftProfileId ?? fallbackLeftPid
  );
  const centerVariant = parseVariantEntry(
    rawSlidingVariants.center_sliding ?? (rawVariants ? rawVariants['2-chieu'] : undefined),
    leftVariant.leftProfileId ?? fallbackLeftPid
  );

  const rawDodongStr = pickString([rawSc], ['rawDodong'], '');
  const isCombineDodong = rawDodongStr.includes('_comp_') || rawDodongStr.includes('_compgrp_');
  const rawDodong = isCombineDodong ? rawDodongStr : undefined;
  const dynamicMullionProfileId =
    (isCombineDodong ? parseStudioProfileId(rawDodongStr) : undefined) ??
    parseProfileId(pickString([rawSc], ['dynamicMullionProfileId'], ''));

  const opNoiProfileId = parseProfileId(pickString([rawSc], ['opNoiProfileId'], ''));
  const interlockProfileId = parseProfileId(pickString([rawSc], ['interlockProfileId'], ''));
  const beadProfileId = parseProfileId(rawSc.beadProfileId);

  const effectiveLeftPid = fallbackLeftPid ?? leftVariant.leftProfileId;
  const effectiveTopPid = parseProfileId(rawSc.topProfileId) ?? leftVariant.topProfileId ?? effectiveLeftPid;
  const effectiveRightPid = parseProfileId(rawSc.rightProfileId) ?? leftVariant.rightProfileId ?? effectiveLeftPid;
  const effectiveBottomPid =
    parseProfileId(rawSc.bottomProfileId) ??
    parseProfileId(rawSc.bottomRailProfileId) ??
    leftVariant.bottomProfileId ??
    effectiveTopPid ??
    effectiveLeftPid;
  const bottomRailProfileId = parseProfileId(rawSc.bottomRailProfileId) ?? effectiveBottomPid;
  const rawEdges = (rawSc.edges || {}) as Record<string, unknown>;
  const rawBottomEdge = (rawEdges.bottom || {}) as Record<string, unknown>;
  const rawSashMode = pickString([rawSc], ['sashStyle'], 'standard').toLowerCase();
  const sashStyle: 'standard' | 'slim' =
    rawSashMode === 'slim' || rawSashMode === 'vo-cuc' || rawSashMode === 'vo_cuc' ? 'slim' : 'standard';
  const voCucProfileId = parseProfileId(pickString([rawSc], ['voCucProfileId'], '')) ?? effectiveLeftPid;

  return {
    ...DEFAULT_SASH_CONFIG,
    ...(rawSc as Partial<SashConfig>),
    family,
    sashStyle,
    voCucProfileId,
    ngamNgangMm,
    ngamDocMm,
    truDoDongMm,
    hoNenMm,
    hoLeMm,
    cornerJoint,
    slidingJoints,
    beadCornerJoint,
    offsetApplyTo,
    offsetMm: slidingOffsets[offsetApplyTo] || baseOffset,
    slidingOffsets,
    profileId: effectiveLeftPid,
    leftProfileId: effectiveLeftPid,
    topProfileId: effectiveTopPid,
    rightProfileId: effectiveRightPid,
    bottomProfileId: effectiveBottomPid,
    bottomRailProfileId,
    edges: {
      ...rawEdges,
      bottom: {
        ...rawBottomEdge,
        profileId: bottomRailProfileId,
        enabled: Boolean(bottomRailProfileId && bottomRailProfileId !== effectiveLeftPid),
      },
    },
    slidingVariants: {
      left_sliding: leftVariant,
      right_sliding: rightVariant,
      center_sliding: centerVariant,
    },
    beadProfileId,
    dynamicMullionProfileId,
    opNoiProfileId,
    interlockProfileId,
    rawDodong,
    rawVariants,
    extras: normalizeExtrasList(rawSc.extras, 'sash'),
  };
}

export function resolveStudioColorId(
  aluminumColor: string,
  availableBrandColors: BrandColor[],
  preferredColorId?: number | null,
): number | null {
  const cleanHex = aluminumColor.trim().toLowerCase();
  if (!cleanHex || availableBrandColors.length === 0) return null;
  const matches = availableBrandColors.filter(
    (c) => (c.colorHex || '').trim().toLowerCase() === cleanHex
  );
  if (matches.length === 0) return null;
  if (preferredColorId != null) {
    const preferred = matches.find((c) => c.id === preferredColorId);
    if (preferred) return preferred.id;
  }
  return matches[0].id;
}

/** Phần APEX đưa vào mà state vẽ không giữ: khóa lạ trong `systemConfig`, màu và kính đã chọn */
export interface StudioApexOverride {
  config: Record<string, unknown>;
  colorId: number | null;
  glassId: number | null;
}

/** Toàn bộ state vẽ của một phiên Studio: chụp để hoàn tác trọn vẹn */
export interface StudioEditorState {
  w: number;
  h: number;
  type: string;
  frameShape: FrameShape;
  aluminumColor: string;
  hardwareColor: string;
  seriesId: number | undefined;
  frameConfig: FrameConfig;
  sashConfig: SashConfig;
  selectedComboIds: number[];
  selectedComboQuantities: Record<string, number>;
  comboSettings: ComboSettings;
  selectedAccessories: SelectedAccessoryItem[];
  rootCell: SceneCellNode;
  history: SceneCellNode[];
  historyIdx: number;
  override: StudioApexOverride | null;
}

export interface StudioLoadContext {
  sketchMode: boolean;
  defaultBrandId?: number | null;
  allAvailableSeries: DoorSeries[];
  availableBrands: ReadonlyArray<{ id: number }>;
  isSeriesOfBrand: (series: DoorSeries, brandId: number | null | undefined) => boolean;
}

/** `undefined` = giữ giá trị đang có */
export interface LoadedStudioState {
  name?: string;
  code?: string;
  specification: string;
  type?: string;
  w?: number;
  h?: number;
  frameShape?: FrameShape;
  aluminumColor: string;
  hardwareColor?: string;
  brandId?: number | null;
  /** `track`: nhớ làm hệ lúc nạp (để biết người dùng đổi hệ) */
  series?: { id: number | undefined; track: boolean };
  selectedComboIds: number[];
  selectedComboQuantities: Record<string, number>;
  comboConfig: Record<string, unknown>;
  selectedAccessories: SelectedAccessoryItem[];
  frameConfig: FrameConfig;
  sashConfig: SashConfig;
  rootCell: SceneCellNode;
}

interface StoredSystemConfig {
  w?: number;
  h?: number;
  frameShape?: FrameShape;
  aluminumColor?: string;
  surface_color?: string;
  hardwareColor?: string;
  seriesId?: number;
  selectedComboIds?: number[];
  selectedComboId?: number;
  selectedComboQuantities?: unknown;
  selectedAccessories?: unknown;
  rootCell?: SceneCellNode;
}

/** Nạp một cửa đã lưu thành state vẽ của Studio */
export function systemConfigToStudioState(door: Door, context: StudioLoadContext): LoadedStudioState {
  const { sketchMode, defaultBrandId, allAvailableSeries, availableBrands, isSeriesOfBrand } = context;
  const raw = (door.systemConfig || {}) as Record<string, unknown>;
  const sc = raw as StoredSystemConfig;

  let brandId: number | null | undefined;
  let series: LoadedStudioState['series'];
  if (sketchMode) {
    brandId = null;
    series = { id: undefined, track: false };
  } else if (sc.seriesId) {
    series = { id: sc.seriesId, track: true };
    const curSeries = allAvailableSeries.find((s) => s.id === sc.seriesId);
    brandId = curSeries?.brandId || door.doorSeries?.brandId || undefined;
  } else if (door.doorSeriesId) {
    series = { id: door.doorSeriesId, track: true };
    brandId = door.doorSeries?.brandId || undefined;
  } else {
    const fallbackBrandId = door.doorSeries?.brandId || defaultBrandId || (availableBrands[0]?.id ?? null);
    brandId = fallbackBrandId;
    const brandSeriesList = fallbackBrandId
      ? allAvailableSeries.filter((s) => isSeriesOfBrand(s, fallbackBrandId))
      : allAvailableSeries;
    series = { id: brandSeriesList[0]?.id || undefined, track: true };
  }

  let selectedComboIds: number[] = [];
  if (sc.selectedComboIds && Array.isArray(sc.selectedComboIds)) {
    selectedComboIds = sc.selectedComboIds;
  } else if (sc.selectedComboId) {
    selectedComboIds = [sc.selectedComboId];
  }
  const rawComboQtys = sc.selectedComboQuantities;
  const selectedComboQuantities: Record<string, number> = {};
  if (rawComboQtys && typeof rawComboQtys === 'object' && !Array.isArray(rawComboQtys)) {
    for (const id of selectedComboIds) {
      const qty = (rawComboQtys as Record<string, unknown>)[String(id)];
      if (qty !== undefined) selectedComboQuantities[String(id)] = clampComboQty(qty);
    }
  }
  const selectedAccessories =
    sc.selectedAccessories && Array.isArray(sc.selectedAccessories)
      ? (sc.selectedAccessories as Array<Record<string, unknown>>)
          .filter((a) => Boolean(a && a.accessoryId))
          .map((a) => ({
            accessoryId: Number(a.accessoryId),
            quantity: Number(a.quantity || 1),
            note: typeof a.note === 'string' ? a.note : null,
          }))
      : [];

  const targetW = Number(sc.w) || 1400;
  const targetH = Number(sc.h) || 1600;
  const rootCell = sc.rootCell
    ? normalizeFootGaps(null, ensureRootCellDimensions(sc.rootCell, targetW, targetH), sc.frameShape || 'rect')
    : createDefaultRootCell(targetW, targetH);

  return {
    name: door.name || undefined,
    code: door.code || undefined,
    specification: door.specification ?? '',
    type: door.type ? normalizeDoorType(door.type) : undefined,
    w: sc.w || undefined,
    h: sc.h || undefined,
    frameShape: sc.frameShape || undefined,
    aluminumColor: String(sc.aluminumColor || sc.surface_color || '').trim(),
    hardwareColor: (sc.hardwareColor || '').trim() || undefined,
    brandId,
    series,
    selectedComboIds,
    selectedComboQuantities,
    comboConfig: raw,
    selectedAccessories,
    frameConfig: normalizeInitialFrameConfig(raw),
    sashConfig: normalizeInitialSashConfig(raw, door.type),
    rootCell,
  };
}

const asList = (value: unknown): number[] => (Array.isArray(value) ? value.map(Number) : []);
const asMap = <T,>(value: unknown): Record<string, T> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, T>) : {};

/**
 * State mới sau khi áp thiết kế APEX lên state đang vẽ. Không đổi mã, tên, ghi chú, hãng nhôm;
 * cây ô mới được nối vào lịch sử vẽ sẵn có.
 */
export function applyApexDesign(
  current: StudioEditorState,
  design: AssistantStudioDesign,
  door: Door,
  context: StudioLoadContext & { brandId: number | null; brandColors: BrandColor[] },
): { next: StudioEditorState } | { error: string } {
  const config: Record<string, unknown> = { ...design.systemConfig, w: design.width, h: design.height };
  const seriesId = design.doorSeriesId ?? (typeof config.seriesId === 'number' ? config.seriesId : current.seriesId);
  const series = context.allAvailableSeries.find((s) => s.id === seriesId);
  if (series && context.brandId && !context.isSeriesOfBrand(series, context.brandId)) {
    return { error: 'Thiết kế dùng hệ nhôm của hãng khác, Studio không đổi hãng nên chưa áp.' };
  }
  const loaded = systemConfigToStudioState(
    { ...door, type: design.doorType || current.type, doorSeriesId: seriesId, systemConfig: config },
    context,
  );
  const colorHex = context.brandColors.find((c) => c.id === design.colorId)?.colorHex?.trim();
  const rootCell = loaded.rootCell;
  const history = [...current.history.slice(0, current.historyIdx + 1), rootCell];
  return {
    next: {
      w: design.width,
      h: design.height,
      type: design.doorType ? normalizeDoorType(design.doorType) : current.type,
      frameShape: loaded.frameShape ?? current.frameShape,
      aluminumColor: loaded.aluminumColor || colorHex || current.aluminumColor,
      hardwareColor: loaded.hardwareColor ?? current.hardwareColor,
      seriesId,
      frameConfig: loaded.frameConfig,
      sashConfig: loaded.sashConfig,
      selectedComboIds: loaded.selectedComboIds,
      selectedComboQuantities: loaded.selectedComboQuantities,
      comboSettings: {
        autoIds: asList(config.autoComboIds),
        targets: asMap(config.selectedComboTargets),
        overrides: asMap(config.selectedComboOverrides),
      },
      selectedAccessories: loaded.selectedAccessories,
      rootCell,
      history,
      historyIdx: history.length - 1,
      override: {
        config,
        colorId: design.colorId ?? current.override?.colorId ?? null,
        glassId: design.glassId ?? current.override?.glassId ?? null,
      },
    },
  };
}
