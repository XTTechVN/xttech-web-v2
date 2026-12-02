import type {
  FixedAsset,
  FixedAssetAcquisitionType,
  FixedAssetDepreciationMethod,
  FixedAssetGroup,
  FixedAssetUsageGroup,
} from '@/types';

/** Giá trị trên form khai báo tài sản. Ô số tùy chọn giữ dạng chuỗi để cho phép để trống. */
export interface FixedAssetFormValues {
  code: string;
  name: string;
  description: string;
  assetGroup: FixedAssetGroup;
  usageGroup: FixedAssetUsageGroup;
  acquisitionType: FixedAssetAcquisitionType;
  acquisitionDate: string;
  inServiceDate: string;
  supplierId: string;
  serialNo: string;
  manufacturer: string;
  location: string;
  manufactureYear: string;
  originalCost: number;
  residualValue: number;
  isDepreciable: boolean;
  usefulLifeMonths: string;
  depreciationMethod: FixedAssetDepreciationMethod;
  depreciationStartDate: string;
  openingAccumulated: number;
  openingAsOf: string;
  openingRemainingMonths: string;
  departmentId: string;
  projectId: string;
  costItemId: string;
  expenseAccountId: string;
  taxCostLimit: number;
}

export const INITIAL_FIXED_ASSET_FORM: FixedAssetFormValues = {
  code: '',
  name: '',
  description: '',
  assetGroup: 'machinery',
  usageGroup: 'production',
  acquisitionType: 'purchase',
  acquisitionDate: '',
  inServiceDate: '',
  supplierId: '',
  serialNo: '',
  manufacturer: '',
  location: '',
  manufactureYear: '',
  originalCost: 0,
  residualValue: 0,
  isDepreciable: true,
  usefulLifeMonths: '',
  depreciationMethod: 'straight_line',
  depreciationStartDate: '',
  openingAccumulated: 0,
  openingAsOf: '',
  openingRemainingMonths: '',
  departmentId: '',
  projectId: '',
  costItemId: '',
  expenseAccountId: '',
  taxCostLimit: 0,
};

const text = (v: string | null | undefined) => v ?? '';
const id = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v));

/** Giá trị ban đầu của form: tài sản đang sửa hoặc form trống khi thêm mới */
export function buildInitialFormValues(asset?: FixedAsset | null): FixedAssetFormValues {
  if (!asset) return INITIAL_FIXED_ASSET_FORM;
  return {
    code: asset.code,
    name: asset.name,
    description: text(asset.description),
    assetGroup: asset.assetGroup,
    usageGroup: asset.usageGroup,
    acquisitionType: asset.acquisitionType,
    acquisitionDate: text(asset.acquisitionDate),
    inServiceDate: asset.inServiceDate,
    supplierId: id(asset.supplierId),
    serialNo: text(asset.serialNo),
    manufacturer: text(asset.manufacturer),
    location: text(asset.location),
    manufactureYear: id(asset.manufactureYear),
    originalCost: asset.originalCost,
    residualValue: asset.residualValue,
    isDepreciable: asset.isDepreciable,
    usefulLifeMonths: id(asset.usefulLifeMonths),
    depreciationMethod: asset.depreciationMethod,
    depreciationStartDate: asset.depreciationStartDate,
    openingAccumulated: asset.openingAccumulated,
    openingAsOf: text(asset.openingAsOf),
    openingRemainingMonths: asset.acquisitionType === 'opening' ? String(asset.basisRemainingMonths) : '',
    departmentId: id(asset.departmentId),
    projectId: id(asset.projectId),
    costItemId: id(asset.costItemId),
    expenseAccountId: id(asset.expenseAccountId),
    taxCostLimit: asset.taxCostLimit ?? 0,
  };
}

/** TK chi phí được chọn làm ghi đè: nhóm 6 và TK 154 (chi phí sản xuất kinh doanh dở dang) */
export const EXPENSE_ACCOUNT_PREFIXES = ['6', '154'];
