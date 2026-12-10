import type { Door } from '@/types';
import type { SceneCellNode, StudioMainTab } from './studio-types';

/** Thiết kế đang vẽ tại thời điểm mở hộp chọn mẫu khác */
export interface StudioDesignSnapshot {
  w: number;
  h: number;
  rootCell: SceneCellNode;
  aluminumColor: string;
  hardwareColor: string;
  specification: string;
}

export interface DoorStudioModalSaveData {
  name: string;
  code: string;
  type: string;
  doorSeriesId?: number | null;
  colorId?: number | null;
  width: number;
  height: number;
  /** Ghi chú của bộ cửa (ô "Quy cách kỹ thuật / Ghi chú"), đã cắt khoảng trắng */
  specification: string;
  systemConfig: Record<string, unknown>;
  imageB64?: string;
}

export interface DoorStudioModalProps {
  isOpen: boolean;
  /** Đang tải dữ liệu cửa: chỉ hiện khung chờ, Studio chưa nạp gì */
  isLoading?: boolean;
  /** Tab cần chấm cảnh báo và hiện dải thông báo */
  warningTabs?: StudioMainTab[];
  /** Dải thông báo đầu các tab trong `warningTabs` */
  renderTabBanner?: (hasUnsavedChanges: boolean) => React.ReactNode;
  onClose: () => void;
  door?: Door | null;
  defaultBrandId?: number | null;
  initialTab?: StudioMainTab;
  sketchMode?: boolean;
  templateDoorName?: string | null;
  /** Nội dung tab Lịch sử do route cung cấp; bỏ trống thì không hiện tab */
  historyContent?: React.ReactNode;
  onOpenTemplatePicker?: (design: StudioDesignSnapshot) => void;
  onSaveSuccess?: (savedDoor: Door) => void;
  onCustomSave?: (data: DoorStudioModalSaveData) => Promise<void>;
}
