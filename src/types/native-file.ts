/** Plugin native `NativeFile` (Android: MediaStore Downloads, iOS: Thư viện ảnh / hộp "Lưu vào Tệp") */
export interface NativeFilePlugin {
  /** Android: chép tệp tạm vào thư mục Tải xuống. `uri` dùng để mở tệp sau đó */
  saveToDownloads(options: { path: string; name: string; mimeType: string }): Promise<{ uri: string; name: string }>;
  /** Android: mở tệp đã lưu bằng ứng dụng của máy */
  openFile(options: { uri: string; mimeType: string }): Promise<void>;
  /** iOS: ảnh/video vào Thư viện ảnh, tệp khác mở hộp "Lưu vào Tệp"; `cancelled` = người dùng đóng hộp */
  saveToDevice(options: { path: string }): Promise<{ location: 'photos' | 'files' | 'cancelled' }>;
}
