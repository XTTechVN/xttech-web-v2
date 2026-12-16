import { Capacitor, registerPlugin } from '@capacitor/core';
import type { MediaAlbums, MediaAsset, MediaPage, MediaPermission, NativeMediaPlugin } from '@/types';

// Plugin tự viết cho app Android / iOS (xem NativeMediaPlugin.java / .swift). Web và bản app cũ chưa có plugin: isSupported() = false
// và nơi gọi dùng lại <input type="file">.
const plugin = registerPlugin<NativeMediaPlugin>('NativeMedia');

/** 1MB mỗi khúc: sau base64 khoảng 1,4MB, đủ nhỏ cho một lần gọi cầu nối */
const CHUNK_BYTES = 1024 * 1024;

export class MediaReadError extends Error {}

const isSupported = (): boolean => {
  const platform = Capacitor.getPlatform();
  return (platform === 'android' || platform === 'ios') && Capacitor.isPluginAvailable('NativeMedia');
};

const toBlob = async (base64: string): Promise<Blob> => (await fetch(`data:application/octet-stream;base64,${base64}`)).blob();

export const NativeMedia = {
  isSupported,

  async getPermission(): Promise<MediaPermission> {
    try {
      return (await plugin.getPermission()).status;
    } catch {
      return 'denied';
    }
  },

  async requestPermission(): Promise<MediaPermission> {
    try {
      return (await plugin.requestPermission()).status;
    } catch {
      return 'denied';
    }
  },

  /** Quyền giới hạn: cho chọn thêm ảnh. Trả quyền sau khi đóng hộp thoại */
  async openLimitedPicker(): Promise<MediaPermission> {
    try {
      return (await plugin.openLimitedPicker()).status;
    } catch {
      return 'limited';
    }
  },

  async openSettings(): Promise<void> {
    try {
      await plugin.openSettings();
    } catch {
      // Máy không mở được màn cài đặt: bỏ qua
    }
  },

  getAlbums(): Promise<MediaAlbums> {
    return plugin.getAlbums();
  },

  getAssets(albumId: string, offset: number, limit: number): Promise<MediaPage> {
    return plugin.getAssets({ albumId, offset, limit });
  },

  /** Đọc tệp gốc của một ảnh/video thành `File` (đọc từng khúc để video lớn không nằm trọn trong một lần gọi). Lỗi: ném MediaReadError */
  async readFile(asset: MediaAsset): Promise<File> {
    let handle: string | null = null;
    try {
      const prepared = await plugin.prepareAsset({ id: asset.id });
      handle = prepared.handle;
      const parts: Blob[] = [];
      let offset = 0;
      for (;;) {
        const chunk = await plugin.readChunk({ handle, offset, length: CHUNK_BYTES });
        if (chunk.length <= 0) break;
        parts.push(await toBlob(chunk.data));
        offset += chunk.length;
        if (chunk.length < CHUNK_BYTES) break;
      }
      if (offset === 0) throw new MediaReadError('Tệp rỗng');
      return new File(parts, prepared.name, { type: prepared.mimeType });
    } catch (e) {
      throw e instanceof MediaReadError ? e : new MediaReadError('Không đọc được ảnh hoặc video đã chọn.');
    } finally {
      if (handle) void plugin.releaseAsset({ handle }).catch(() => undefined);
    }
  },
};
