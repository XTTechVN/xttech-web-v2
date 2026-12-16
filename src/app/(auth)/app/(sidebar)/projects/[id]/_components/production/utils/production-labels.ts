import type { ProductionOrder, ProgressStepCode } from '@/types';
import type { BadgeVariant, StepSectionConfig } from '../types';

export const ORDER_STATUS_LABEL: Record<ProductionOrder['status'], string> = {
  pending: 'Chờ xưởng',
  in_progress: 'Đang gia công',
  completed: 'Hoàn tất KCS',
  cancelled: 'Đã hủy',
};

export const ORDER_STATUS_VARIANT: Record<ProductionOrder['status'], BadgeVariant> = {
  pending: 'default',
  in_progress: 'primary',
  completed: 'success',
  cancelled: 'danger',
};

export const DOOR_TYPE_LABEL: Record<string, string> = {
  door: 'Cửa đi',
  window: 'Cửa sổ',
};

export const PROGRESS_STEP_ORDER: ProgressStepCode[] = [
  'surveyed',
  'producing',
  'factory_done',
  'installed',
  'accepted',
];

// Thứ tự đầy đủ các trạng thái chuẩn của bộ cửa (khớp progress_rules ở backend)
export const FULL_STATUS_ORDER: ProgressStepCode[] = [
  'draft',
  'awaiting_measure',
  'surveyed',
  'producing',
  'factory_done',
  'installed',
  'accepted',
];

export const DISPLAY_STEPS_ORDER: ProgressStepCode[] = [
  'surveyed',
  'producing',
  'factory_done',
  'installed',
  'accepted',
];

export const STEP_SECTION_CONFIG: Record<string, StepSectionConfig> = {
  surveyed: {
    label: 'Chờ sản xuất',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  producing: {
    label: 'Đang sản xuất',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  factory_done: {
    label: 'Đã sản xuất - chờ lắp đặt',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  installed: {
    label: 'Đã lắp đặt',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  accepted: {
    label: 'Đã nghiệm thu',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  awaiting_measure: {
    label: 'Chờ đo thực tế',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  draft: {
    label: 'Đang thiết kế',
    badgeClass: 'bg-slate-50 text-slate-500 border-slate-200',
  },
};

export const PROGRESS_STEP_LABEL: Record<ProgressStepCode, string> = {
  draft: 'Đang thiết kế',
  awaiting_measure: 'Chờ đo thực tế',
  surveyed: 'Chờ sản xuất',
  producing: 'Đang sản xuất',
  factory_done: 'Đã sản xuất - chờ lắp đặt',
  installed: 'Đã lắp đặt',
  accepted: 'Đã nghiệm thu',
};

export const PROGRESS_ACTION_LABEL: Record<ProgressStepCode, string> = {
  draft: 'Đang thiết kế',
  awaiting_measure: 'Chờ đo',
  surveyed: 'Đã đo',
  producing: 'Bắt đầu sản xuất',
  factory_done: 'Báo sản xuất xong',
  installed: 'Báo đã lắp xong',
  accepted: 'Nghiệm thu',
};

export const PROGRESS_COLUMN_LABEL: Record<ProgressStepCode, string> = {
  draft: 'Thiết kế',
  awaiting_measure: 'Chờ đo',
  surveyed: 'Đo đạc',
  producing: 'Sản xuất',
  factory_done: 'Xong xưởng',
  installed: 'Lắp đặt',
  accepted: 'Nghiệm thu',
};  

const isProgressStep = (status: string): status is ProgressStepCode =>
  PROGRESS_STEP_ORDER.includes(status as ProgressStepCode);

export const getStepIndex = (status: string): number =>
  isProgressStep(status) ? PROGRESS_STEP_ORDER.indexOf(status) : -1;

// Mốc kế tiếp thao tác được từ giao diện tiến độ hằng ngày.
// Bỏ qua mốc tùy chọn (đang vận chuyển / đang lắp đặt). 'installed' -> nghiệm thu phải lập biên bản
// 2 bên ký (tab Nghiệm thu), 'surveyed' -> sản xuất do lệnh sản xuất tạo, nên không có mốc kế tiếp ở đây.
const NEXT_STEP_BY_STATUS: Partial<Record<ProgressStepCode, ProgressStepCode>> = {
  producing: 'factory_done',
  factory_done: 'installed',
};

export const mapToStandardProgressStep = (status: string): ProgressStepCode => {
  if (status === 'delivering' || status === 'delivered' || status === 'installing') return 'producing';
  return status as ProgressStepCode;
};

export const getNextStep = (status: string): ProgressStepCode | null =>
  NEXT_STEP_BY_STATUS[status as ProgressStepCode] ?? null;

export const formatProductionDate = (value?: string | null): string =>
  value ? new Date(value).toLocaleDateString('vi-VN') : '—';

export interface DailyProgressActionState {
  nextStep: ProgressStepCode | null;
  isOutsourcedOnly: boolean;
  blockedHint: string | null;
  hideAdvanceButton: boolean;
}

export function resolveDailyProgressActionState(
  selectedStep: ProgressStepCode | null,
  selectedPositions: { fulfillmentType?: string }[],
  canManageOutsourcedProcurement: boolean,
  isMixedStep = false,
): DailyProgressActionState {
  // Chọn lẫn nhiều mốc (chỉ xảy ra khi chọn đủ cửa cùng lệnh để lùi): không cho tiến mốc
  if (isMixedStep) {
    return {
      nextStep: null,
      isOutsourcedOnly: false,
      blockedHint: '(Đang chọn lẫn nhiều mốc: chỉ lùi mốc được)',
      hideAdvanceButton: true,
    };
  }
  if (!selectedStep || selectedPositions.length === 0) {
    return { nextStep: null, isOutsourcedOnly: false, blockedHint: null, hideAdvanceButton: false };
  }
  const hasOutsourced = selectedPositions.some((p) => p.fulfillmentType === 'outsourced');
  const hasInHouse = selectedPositions.some((p) => p.fulfillmentType !== 'outsourced');
  const isOutsourcedOnly = hasOutsourced && !hasInHouse;

  if (selectedStep === 'surveyed') {
    if (hasOutsourced && hasInHouse) {
      return {
        nextStep: null,
        isOutsourcedOnly: false,
        blockedHint: '(Không thể gộp cửa tự SX và cửa nhập NCC khi chuyển bước)',
        hideAdvanceButton: false,
      };
    }
    if (isOutsourcedOnly) {
      if (!canManageOutsourcedProcurement) {
        return {
          nextStep: null,
          isOutsourcedOnly: true,
          blockedHint: '(Tài khoản xưởng không thao tác tiến độ cửa nhập NCC)',
          hideAdvanceButton: true,
        };
      }
      return {
        nextStep: 'producing',
        isOutsourcedOnly: true,
        blockedHint: null,
        hideAdvanceButton: false,
      };
    }
    return {
      nextStep: null,
      isOutsourcedOnly: false,
      blockedHint: '(Chờ lập lệnh sản xuất)',
      hideAdvanceButton: false,
    };
  }

  if (selectedStep === 'producing' && hasOutsourced && !canManageOutsourcedProcurement) {
    return {
      nextStep: null,
      isOutsourcedOnly,
      blockedHint: '(Tài khoản xưởng không thao tác tiến độ cửa nhập NCC)',
      hideAdvanceButton: true,
    };
  }

  return {
    nextStep: getNextStep(selectedStep),
    isOutsourcedOnly,
    blockedHint: null,
    hideAdvanceButton: false,
  };
}


