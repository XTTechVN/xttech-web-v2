'use client';

import { Drawer, DrawerHeader } from '@/components-remake';
import { ApexBadge } from '@/components/assistant/apex-mark';
import { PrivacyNotice } from '@/components/assistant/privacy-notice';
import { ASSISTANT_NAME } from '@/config/assistant';

interface Props {
  isOpen: boolean;
  onAccept: () => void;
  onClose: () => void;
}

/** Lần đầu gõ @APEX: phải đọc và đồng ý chính sách riêng tư của trợ lý (dùng chung khóa đồng ý với cửa sổ trợ lý) */
export function ApexConsent({ isOpen, onAccept, onClose }: Props) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={`Gọi ${ASSISTANT_NAME}`}>
      <DrawerHeader compact title={<ApexBadge />} onClose={onClose} />
      <PrivacyNotice onAccept={onAccept} />
    </Drawer>
  );
}
