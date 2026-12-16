import { ShieldCheck } from 'lucide-react';
import { Button, DrawerBody, DrawerFooter } from '@/components-remake';
import { useAssistantStatus } from '@/hooks/use-assistant-status';
import { ASSISTANT_NAME, assistantPrivacyPoints } from '@/config/assistant';

/** Thông báo ở lần mở đầu tiên: phải đồng ý mới trò chuyện được */
export function PrivacyNotice({ onAccept }: { onAccept: () => void }) {
  const { status } = useAssistantStatus();
  const points = assistantPrivacyPoints(status?.providerLabel);
  return (
    <>
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-4">
          <p className="flex items-center gap-2 font-heading text-base font-semibold text-slate-900">
            <ShieldCheck size={20} className="flex-none text-primary" aria-hidden />
            Trước khi dùng {ASSISTANT_NAME}
          </p>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-slate-700">
            {points.map((point, index) => (
              <li key={index}>{point}</li>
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
