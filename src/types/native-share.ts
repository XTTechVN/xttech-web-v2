/** Một tệp app khác chia sẻ vào, đã được app chép sẵn vào bộ nhớ tạm */
export interface SharedFile {
  path: string;
  name: string;
  mimeType: string;
  size: number;
}

/** Một lần chia sẻ; `skipped` là số tệp app đã bỏ trước khi giao cho web */
export interface ShareBatch {
  id: string;
  files: SharedFile[];
  skipped: { tooLarge: number; overLimit: number; unreadable: number };
}

/** Plugin native `NativeShare` (Android): nhận tệp từ bảng "Chia sẻ" của hệ thống */
export interface NativeSharePlugin {
  getPending(): Promise<{ batch: ShareBatch | null }>;
  /** Không có `id` là xóa hết */
  clear(options: { id?: string }): Promise<void>;
  addListener(event: 'shareReceived', listener: () => void): Promise<{ remove: () => Promise<void> }>;
}
