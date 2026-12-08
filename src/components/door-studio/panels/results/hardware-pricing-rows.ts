import { CORNER_JOINT_POSITION_MAP, CORNER_JOINT_TYPE_MAP } from '@/config';
import { formatAccessoryUnit, type DoorCalculateResponse, type PricingGroup } from '@/types';
import { findUncountedAccessoryIndexes } from '@/utils/hardware-pricing';

export interface HardwarePricingRow {
  key: string;
  group: PricingGroup;
  name: string;
  code?: string | null;
  brandName?: string | null;
  source: string;
  /** Chỉ có ở dòng ke */
  jointLabel?: string;
  jointBadgeClass?: string;
  isMissingJointCode?: boolean;
  note?: string | null;
  quantity: number;
  unitLabel: string;
  unitPrice: number;
  totalPrice: number;
  /** Trùng với dòng ke, backend không cộng thêm vào tổng */
  isUncounted?: boolean;
}

/** Gộp ke và phụ kiện thành một danh sách dòng, giữ nguyên cách tính do backend trả về */
export const buildHardwarePricingRows = (calcData: DoorCalculateResponse): HardwarePricingRow[] => {
  const joints = calcData.cornerJoints ?? [];
  const accessories = calcData.accessories ?? [];
  const uncounted = findUncountedAccessoryIndexes(joints, accessories);

  const jointRows = joints.map<HardwarePricingRow>((j, index) => {
    const typeCfg = CORNER_JOINT_TYPE_MAP[j.jointType || ''];
    const position = CORNER_JOINT_POSITION_MAP[j.position] || j.position;
    return {
      key: `joint-${index}`,
      group: j.effectivePricingGroup,
      name: j.accessoryName || j.name,
      code: j.isConfigured ? j.accessoryCode : null,
      source: j.comboName ? `${position} · ${j.comboName}` : position,
      jointLabel: typeCfg?.label || j.jointType || 'Ke góc',
      jointBadgeClass: typeCfg?.badgeClass || 'bg-slate-100 text-slate-700 border border-slate-200/60',
      isMissingJointCode: !j.isConfigured || !j.accessoryCode,
      note: j.note,
      quantity: j.qty,
      unitLabel: formatAccessoryUnit(j.unit) || 'Cái',
      unitPrice: j.unitPrice,
      totalPrice: j.totalPrice,
    };
  });

  const accessoryRows = accessories.map<HardwarePricingRow>((item, index) => ({
    key: `accessory-${index}`,
    group: item.effectivePricingGroup,
    name: item.name,
    code: item.code,
    brandName: item.brandName,
    source: item.comboName || 'Phụ kiện lẻ',
    note: item.note,
    quantity: item.quantity,
    unitLabel: formatAccessoryUnit(item.unit) || 'Cái',
    unitPrice: item.unitPrice,
    totalPrice: item.totalPrice,
    isUncounted: uncounted.has(index),
  }));

  return [...jointRows, ...accessoryRows];
};
