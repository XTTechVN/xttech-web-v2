export type MediaPermission = 'granted' | 'limited' | 'denied' | 'prompt';

export interface MediaAlbum {
  id: string;
  name: string;
  count: number;
}

export interface MediaAlbums {
  total: number;
  videos: number;
  albums: MediaAlbum[];
}

export interface MediaAsset {
  id: string;
  kind: 'image' | 'video';
  durationMs: number;
  width: number;
  height: number;
  /** Ảnh nhỏ dạng data URL; rỗng nếu máy không tạo được */
  thumb: string;
}

export interface MediaPage {
  items: MediaAsset[];
  hasMore: boolean;
}

export interface MediaPrepared {
  handle: string;
  name: string;
  mimeType: string;
  size: number;
  /** App đã thu nhỏ ảnh theo `maxSide`; bản app cũ không trả trường này */
  resized?: boolean;
}

/** Plugin native `NativeMedia` (Android: MediaStore, iOS: PhotoKit): thư viện ảnh/video cho bảng chọn trong chat */
export interface NativeMediaPlugin {
  getPermission(): Promise<{ status: MediaPermission }>;
  requestPermission(): Promise<{ status: MediaPermission }>;
  /** Quyền "một số ảnh": mở hộp thoại hệ thống để chọn thêm ảnh cho app */
  openLimitedPicker(): Promise<{ status: MediaPermission }>;
  openSettings(): Promise<void>;
  getAlbums(): Promise<MediaAlbums>;
  getAssets(options: { albumId: string; offset: number; limit: number }): Promise<MediaPage>;
  /** Chuẩn bị tệp để đọc (iOS: xuất ra tệp tạm, HEIC đổi JPEG, video xuất MP4). Có `maxSide` thì ảnh được thu nhỏ sẵn; bản app cũ bỏ qua và trả tệp gốc */
  prepareAsset(options: { id: string; maxSide?: number }): Promise<MediaPrepared>;
  /** Đọc một khúc tệp, dạng base64 */
  readChunk(options: { handle: string; offset: number; length: number }): Promise<{ data: string; length: number }>;
  releaseAsset(options: { handle: string }): Promise<void>;
}
