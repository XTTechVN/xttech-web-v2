import { Capacitor, registerPlugin } from '@capacitor/core';
import type { NativeSharePlugin, ShareBatch, SharedFile } from '@/types';

// Plugin tự viết cho app Android (xem NativeSharePlugin.java). Web, iOS và bản app cũ chưa có plugin: isSupported() = false
const plugin = registerPlugin<NativeSharePlugin>('NativeShare');

const isSupported = (): boolean => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('NativeShare');

export const NativeShare = {
  isSupported,

  /** Lô tệp đang chờ; null nếu không có (hoặc đã quá hạn) */
  async getPending(): Promise<ShareBatch | null> {
    if (!isSupported()) return null;
    try {
      return (await plugin.getPending()).batch;
    } catch {
      return null;
    }
  },

  /** Xóa tệp chờ của một lần chia sẻ; bỏ trống `id` là xóa hết */
  async clear(id?: string): Promise<void> {
    if (!isSupported()) return;
    try {
      await plugin.clear(id ? { id } : {});
    } catch {
      // Không xóa được thì app tự dọn khi quá hạn
    }
  },

  /** Nghe app báo có tệp chia sẻ mới; trả hàm hủy đăng ký */
  onReceived(listener: () => void): () => void {
    if (!isSupported()) return () => undefined;
    const handle = plugin.addListener('shareReceived', listener);
    return () => void handle.then((h) => h.remove()).catch(() => undefined);
  },

  /** Đọc một tệp chờ thành `File` qua máy chủ tệp cục bộ của Capacitor (đọc theo luồng, không qua base64) */
  async readFile(shared: SharedFile, signal?: AbortSignal): Promise<File> {
    const response = await fetch(Capacitor.convertFileSrc(shared.path), { signal });
    if (!response.ok) throw new Error('Không đọc được tệp đã chia sẻ.');
    const blob = await response.blob();
    if (blob.size !== shared.size) throw new Error('Không đọc đủ tệp đã chia sẻ.');
    return new File([blob], shared.name, { type: shared.mimeType });
  },
};
