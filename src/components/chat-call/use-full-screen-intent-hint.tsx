'use client';

import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { Button } from '@/components-remake';
import { NativeCall } from '@/utils/native-call';

const HINT_KEY = 'xt-call-fsi-hint';
const HINT_MS = 15_000;

const alreadyHinted = (): boolean => {
  try {
    return localStorage.getItem(HINT_KEY) === '1';
  } catch {
    return false;
  }
};

const rememberHinted = () => {
  try {
    localStorage.setItem(HINT_KEY, '1');
  } catch {
    // Không lưu được: chỉ có thể nhắc lại lần sau
  }
};

/**
 * Android 14+: app chưa được cấp quyền hiện cuộc gọi toàn màn hình thì cuộc gọi khi khóa máy chỉ hiện dạng thông báo.
 * Nhắc MỘT lần (cờ trong localStorage), không chặn gì; nơi khác (web, iOS, Android cũ) không làm gì.
 */
export function useFullScreenIntentHint(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !NativeCall.isSupported() || alreadyHinted()) return;
    let active = true;
    void NativeCall.canUseFullScreenIntent().then((allowed) => {
      if (!active || allowed || alreadyHinted()) return;
      rememberHinted();
      toast(
        (t) => (
          <div className="flex items-center gap-3">
            <span className="min-w-0 flex-1 text-sm">Bật &quot;Hiển thị toàn màn hình khi có cuộc gọi&quot; để thấy cuộc gọi đến cả khi máy đang khóa.</span>
            <Button
              variant="outline"
              onClick={() => {
                toast.dismiss(t.id);
                void NativeCall.openFullScreenIntentSettings();
              }}
            >
              Mở cài đặt
            </Button>
          </div>
        ),
        { duration: HINT_MS },
      );
    });
    return () => {
      active = false;
    };
  }, [enabled]);
}
