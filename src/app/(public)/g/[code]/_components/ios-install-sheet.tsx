'use client';

import { CircleCheck, Share, SquarePlus } from 'lucide-react';
import { Button, Drawer, DrawerBody, DrawerHeader } from '@/components-remake';

const TITLE = 'Thêm vào màn hình chính';
const STEPS = [
  { icon: Share, text: 'Trong Safari, bấm nút Chia sẻ ở thanh công cụ.' },
  { icon: SquarePlus, text: 'Kéo xuống, chọn "Thêm vào Màn hình chính".' },
  // Để bật thì lối tắt có kho lưu riêng, khách bị mất phiên vào phòng
  { icon: CircleCheck, text: 'Nếu có ô "Mở dưới dạng ứng dụng web" thì tắt đi, rồi bấm "Thêm".' },
];

export function IosInstallSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Drawer sheet isOpen={isOpen} onClose={onClose} label={TITLE}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      <DrawerBody>
        <ol className="flex flex-col gap-3 pt-3">
          {STEPS.map((step, i) => (
            <li key={step.text} className="flex items-center gap-3">
              <span className="flex size-10 flex-none items-center justify-center rounded-control bg-primary/10 text-primary">
                <step.icon size={20} strokeWidth={1.5} aria-hidden />
              </span>
              <p className="min-w-0 text-sm text-slate-900">
                <span className="font-medium">Bước {i + 1}.</span> {step.text}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-slate-500">Đang mở link trong Zalo hay ứng dụng khác thì hãy mở lại bằng Safari.</p>
        <div className="mt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button className="w-full" onClick={onClose}>
            Đã hiểu
          </Button>
        </div>
      </DrawerBody>
    </Drawer>
  );
}
