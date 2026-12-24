'use client';

import { Toaster, ToastBar, type DefaultToastOptions } from 'react-hot-toast';

// Nền xám đen, chữ trắng; icon check / lỗi / loading là icon có sẵn của react-hot-toast, chỉ đổi màu cho hợp nền tối
const TOAST_OPTIONS: DefaultToastOptions = {
  style: {
    background: '#3d424b',
    color: '#ffffff',
    borderRadius: 12,
    padding: '10px 14px',
    fontSize: 14,
    lineHeight: '20px',
    maxWidth: 'min(92vw, 420px)',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.28)',
  },
  success: { iconTheme: { primary: '#4ade80', secondary: '#3d424b' } },
  error: { iconTheme: { primary: '#f87171', secondary: '#3d424b' } },
  loading: { iconTheme: { primary: '#ffffff', secondary: '#6b717c' } },
};

// Keyframes đi cùng component để không phụ thuộc file CSS toàn cục: vào thì trồi lên, nhỏ -> hơi to -> đúng cỡ; đóng thì thu nhỏ rồi mờ
const KEYFRAMES = `
@keyframes app-toast-in {
  0% { opacity: 0; transform: translateY(24px) scale(0.7); }
  60% { opacity: 1; transform: translateY(-4px) scale(1.06); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes app-toast-out {
  0% { opacity: 1; transform: translateY(0) scale(1); }
  100% { opacity: 0; transform: translateY(12px) scale(0.75); }
}
@media (prefers-reduced-motion: reduce) {
  @keyframes app-toast-in { from { opacity: 0; } to { opacity: 1; } }
  @keyframes app-toast-out { from { opacity: 1; } to { opacity: 0; } }
}
`;

// Thông báo nổi ở giữa phía dưới, nền xám đen, chữ trắng
export function AppToaster() {
  return (
    <>
      <style>{KEYFRAMES}</style>
      <Toaster
        position="bottom-center"
        gutter={8}
        containerStyle={{ bottom: 'calc(env(safe-area-inset-bottom) + var(--xt-bottom-nav, 0px) + 16px)' }}
        toastOptions={TOAST_OPTIONS}
      >
        {(t) => (
          <ToastBar
            toast={t}
            style={{
              ...t.style,
              animation: t.visible ? 'app-toast-in 0.45s cubic-bezier(0.21, 1.02, 0.73, 1) forwards' : 'app-toast-out 0.22s ease-in forwards',
            }}
          />
        )}
      </Toaster>
    </>
  );
}
