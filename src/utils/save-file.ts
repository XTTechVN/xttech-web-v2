/**
 * Lưu tệp tải từ tin nhắn chat vào máy. App Android: thư mục Tải xuống; app iOS: Thư viện ảnh (ảnh/video) hoặc hộp
 * "Lưu vào Tệp". Web, bản app cũ chưa có plugin hoặc máy không hỗ trợ: quay về `downloadOrShareBlob` (khay chia sẻ / tải của trình duyệt).
 */
import React from 'react';
import toast from 'react-hot-toast';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import type { NativeFilePlugin } from '@/types';
import { blobToBase64, downloadOrShareBlob } from '@/utils/file';

const plugin = registerPlugin<NativeFilePlugin>('NativeFile');

const isNativeSaveSupported = (): boolean => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('NativeFile');

/** Tên tệp an toàn làm đường dẫn trong cache (giữ nguyên tên hiển thị, bỏ ký tự cấm) */
const safeFileName = (name: string): string => name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim() || 'tep';

const openSavedToast = (uri: string, name: string, mimeType: string) =>
  toast(
    (t) =>
      React.createElement(
        'div',
        { className: 'flex items-center justify-between gap-3 py-0.5 text-sm' },
        React.createElement('span', { className: 'min-w-0 flex-1 truncate font-medium text-slate-800' }, `Đã lưu vào Tải xuống: ${name}`),
        React.createElement(
          'button',
          {
            type: 'button',
            onClick: () => {
              toast.dismiss(t.id);
              void plugin.openFile({ uri, mimeType }).catch(() => toast.error('Máy chưa có ứng dụng mở loại tệp này.'));
            },
            className: 'shrink-0 cursor-pointer rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white',
          },
          'Mở',
        ),
      ),
    { duration: 6000 },
  );

/** Ghi tệp tạm vào cache (tên tệp giữ nguyên) rồi nhờ native lưu; trả false nếu không lưu được để nơi gọi dùng cách dự phòng */
const saveNative = async (blob: Blob, filename: string, mimeType: string): Promise<boolean> => {
  const dir = `xt-save/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    const saved = await Filesystem.writeFile({
      path: `${dir}/${safeFileName(filename)}`,
      data: await blobToBase64(blob),
      directory: Directory.Cache,
      recursive: true,
    });
    if (Capacitor.getPlatform() === 'android') {
      const result = await plugin.saveToDownloads({ path: saved.uri, name: filename, mimeType });
      openSavedToast(result.uri, result.name, mimeType);
    } else {
      const { location } = await plugin.saveToDevice({ path: saved.uri });
      if (location === 'photos') toast.success('Đã lưu vào Thư viện ảnh');
      else if (location === 'files') toast.success('Đã lưu vào Tệp');
    }
    return true;
  } catch (error) {
    console.warn('Không lưu trực tiếp được, chuyển sang chia sẻ:', error);
    return false;
  } finally {
    void Filesystem.rmdir({ path: dir, directory: Directory.Cache, recursive: true }).catch(() => undefined);
  }
};

export const saveBlobToDevice = async (data: BlobPart, filename: string, mimeType: string = 'application/octet-stream'): Promise<void> => {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType });
  if (isNativeSaveSupported() && (await saveNative(blob, filename, mimeType))) return;
  await downloadOrShareBlob(blob, filename, mimeType);
};
