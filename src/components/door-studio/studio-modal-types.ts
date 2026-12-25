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
  /** Chỉ có khi APEX đổi kính bản đang vẽ */
  glassId?: number | null;
  width: number;
  height: number;
  /** Ghi chú của bộ cửa (ô "Quy cách kỹ thuật / Ghi chú"), đã cắt khoảng trắng */
  specification: string;
  systemConfig: Record<string, unknown>;
  imageB64?: string;
}

/** Studio của trang dự án: cho APEX đọc và sửa bản đang vẽ. Bỏ trống ở trang mẫu cửa, danh mục */
export interface StudioApexContext {
  projectId: number;
  /** null: cửa chưa lưu */
  positionId: number | null;
  revision: number | null;
  glassId: number | null;
}

export interface DoorStudioModalProps {
  apexContext?: StudioApexContext;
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
