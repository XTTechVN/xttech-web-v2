'use client';

import { useState } from 'react';
import { Drawer, DrawerHeader } from '@/components-remake';
import { AutoTimekeepingSession } from './auto-timekeeping-session';

export interface AutoTimekeepingModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  hasCheckedIn?: boolean;
}

export default function AutoTimekeepingModal({
  open,
  onClose,
  onSuccess,
  hasCheckedIn = false,
}: AutoTimekeepingModalProps) {
  const [prevOpen, setPrevOpen] = useState(open);
  const [sessionKey, setSessionKey] = useState(() => (open ? 1 : 0));
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSessionKey((k) => k + 1);
      setIsSubmitting(false);
    }
  }

  const close = () => {
    if (!isSubmitting) onClose();
  };
  const title = hasCheckedIn ? 'Chấm công tan ca' : 'Chấm công vào ca';

  return (
    <Drawer isOpen={open} onClose={close} label={title}>
      <DrawerHeader compact title={title} onClose={close} />
      <AutoTimekeepingSession
        key={sessionKey}
        isOpen={open}
        hasCheckedIn={hasCheckedIn}
        onClose={onClose}
        onSuccess={onSuccess}
        onSubmittingChange={setIsSubmitting}
      />
    </Drawer>
  );
}
