'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Cài ứng dụng (PWA): Chrome/Android có hộp thoại riêng, iPhone chỉ có hướng dẫn thêm vào màn hình chính
const IOS_HINT = 'Trên iPhone: bấm Chia sẻ ở thanh dưới Safari, rồi chọn Thêm vào Màn hình chính.';

/** otherHint: câu cho máy không phải iPhone mà trình duyệt không đưa hộp thoại cài */
export function useInstallApp({ otherHint = IOS_HINT } = {}) {
  const [deferred, setDeferred] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    const timer = window.setTimeout(() => setInstalled(standalone), 0);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferred) {
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      toast(ios ? IOS_HINT : otherHint, { duration: 8000 });
      return;
    }
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === 'accepted') setDeferred(null);
  };

  return { installed, install };
}
