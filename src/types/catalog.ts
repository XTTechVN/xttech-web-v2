export interface SharedCatalogFields {
  /** Bản ghi dùng chung của nền tảng */
  isSystem?: boolean;
  /** ID bản gốc hệ thống nếu là bản đã tùy chỉnh (Copy-on-Write) */
  systemSourceId?: number | null;
  /** True khi bản ghi đã được tùy chỉnh từ bản gốc hệ thống */
  isCustomized?: boolean;
}
