/** Kiểu tay gạt: cửa sổ (đế bầu dục ngắn) hoặc cửa đi (ốp khóa dài có lỗ khóa) */
export type LeverHandleStyle = 'window' | 'door';

/** Kích thước thực (mm) của bộ tay gạt, dùng chung cho bản vẽ 2D và mô hình 3D */
export interface LeverHandleSpec {
  PLATE_LENGTH_MM: number;
  PLATE_WIDTH_MM: number;
  /** Bán kính bo góc đế theo tỉ lệ bề rộng đế (0.5 = bầu dục) */
  PLATE_CORNER_RATIO: number;
  /** Khoảng cách từ đỉnh đế tới trục cần gạt (trục nằm đúng cao độ tay nắm) */
  PIVOT_FROM_TOP_MM: number;
  LEVER_LENGTH_MM: number;
  LEVER_THICKNESS_MM: number;
  /** Khoảng cách từ đỉnh đế tới lỗ khóa; null = không có lỗ khóa */
  KEYHOLE_FROM_TOP_MM: number | null;
  /** Khoảng cách vít bắt tới hai đầu đế; null = không vẽ vít */
  SCREW_INSET_MM: number | null;
}

const LEVER_HANDLE_SPECS: Record<LeverHandleStyle, LeverHandleSpec> = {
  window: {
    PLATE_LENGTH_MM: 100,
    PLATE_WIDTH_MM: 32,
    PLATE_CORNER_RATIO: 0.5,
    PIVOT_FROM_TOP_MM: 50,
    LEVER_LENGTH_MM: 110,
    LEVER_THICKNESS_MM: 14,
    KEYHOLE_FROM_TOP_MM: null,
    SCREW_INSET_MM: null,
  },
  door: {
    PLATE_LENGTH_MM: 220,
    PLATE_WIDTH_MM: 30,
    PLATE_CORNER_RATIO: 0.12,
    PIVOT_FROM_TOP_MM: 70,
    LEVER_LENGTH_MM: 130,
    LEVER_THICKNESS_MM: 15,
    KEYHOLE_FROM_TOP_MM: 180,
    SCREW_INSET_MM: 14,
  },
};

/**
 * Cấu hình Hằng số Bản vẽ Kỹ thuật CAD 2D (DoorCadRenderer)
 * Toàn bộ kích thước khai báo bằng mm; bản vẽ quy đổi px = mm × scale (tỉ lệ thực tuyệt đối).
 */
export const CAD_CONFIG = {
  FRAME: {
    /** Bản rộng mặt cắt khung bao mặc định (mm) khi chưa gán profile cụ thể */
    DEFAULT_MM: 50,
  },
  SASH: {
    /** Chiều cao tối thiểu (mm) để coi một bộ là cửa đi khi không có thông tin hệ cánh */
    DOOR_MIN_HEIGHT_MM: 1800,
    /** Bản rộng cánh cửa đi mặc định (mm) - H >= 1800mm */
    DOOR_DEFAULT_MM: 85,
    /** Bản rộng cánh cửa sổ mặc định (mm) - H < 1800mm */
    WINDOW_DEFAULT_MM: 76,
    /** Bản rộng cánh hệ Slim mặc định (mm) */
    SLIM_DEFAULT_MM: 28,
  },
  BEAD: {
    /** Bản rộng nẹp kính tiêu chuẩn mặc định (mm) */
    DEFAULT_MM: 18,
    /** Bản rộng nẹp kính hệ Slim mặc định (mm) */
    SLIM_DEFAULT_MM: 10,
  },
  MULLION: {
    /** Bản rộng đố tĩnh (Đố T) mặc định (mm) */
    DEFAULT_MM: 50,
    /** Bản rộng đố động (astragal) mặc định giữa 2 cánh mở quay (mm) khi chưa gán profile */
    ASTRAGAL_DEFAULT_MM: 22,
  },
  REVERSAL: {
    /** Bản rộng thanh đảo khung mặc định (mm) khi chưa gán profile */
    DEFAULT_MM: 28,
  },
  /** Ngưỡng độ dày tối thiểu (px) — CHỈ áp dụng cho thumbnail (hideDimensions) để nét không biến mất */
  THUMBNAIL_MIN_PX: 1.5,
  /** Kích thước phụ kiện thực (mm) — nhân scale khi vẽ, có ngưỡng nhìn thấy tối thiểu */
  HARDWARE: {
    /** Ngưỡng nhìn thấy tối thiểu (px) để phụ kiện không biến mất ở cửa rất lớn */
    MIN_VISIBLE_PX: 1.2,
    /** Tay nắm chữ D (cửa lùa) */
    D_HANDLE: { LENGTH_MM: 140, PLATE_WIDTH_MM: 24, REACH_MM: 60 },
    /** Khóa sập âm dài (cửa lùa) */
    SLIDING_LOCK: { LENGTH_MM: 150, WIDTH_MM: 22, CYLINDER_LENGTH_MM: 50, KEY_LENGTH_MM: 25 },
    /** Tay gạt (cánh mở quay / quay lật), riêng cho cửa sổ và cửa đi */
    LEVER: LEVER_HANDLE_SPECS,
    /** Thanh tay nắm ống dài (cửa thủy lực) */
    PULL_BAR: { LENGTH_MM: 750, WIDTH_MM: 32, CAP_LENGTH_MM: 18 },
    /** Tay gạt cánh hất / lật (thanh ngang nhỏ) */
    AWNING_BAR: { LENGTH_MM: 90, THICKNESS_MM: 20 },
  },
} as const;
