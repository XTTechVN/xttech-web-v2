import type { Metadata } from 'next';
import { NO_INDEX_METADATA } from '@/config';

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: 'Phòng chat mời khách',
  referrer: 'no-referrer',
};

export default function GuestChatLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
