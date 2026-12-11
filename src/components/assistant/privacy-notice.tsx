import { ShieldCheck } from 'lucide-react';
import { Button, DrawerBody, DrawerFooter } from '@/components-remake';
import { ASSISTANT_NAME, ASSISTANT_PRIVACY_POINTS } from '@/config/assistant';

/** Thông báo ở lần mở đầu tiên: phải đồng ý mới trò chuyện được */
export function PrivacyNotice({ onAccept }: { onAccept: () => void }) {
  return (
    <>
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-4">
          <p className="flex items-center gap-2 font-heading text-base font-semibold text-slate-900">
            <ShieldCheck size={20} className="flex-none text-primary" aria-hidden />
            Trước khi dùng {ASSISTANT_NAME}
          </p>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-slate-700">
            {ASSISTANT_PRIVACY_POINTS.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <Button className="w-full" onClick={onAccept}>
          Tôi đã hiểu và đồng ý
        </Button>
      </DrawerFooter>
    </>
  );
}
