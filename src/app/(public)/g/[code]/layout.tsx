import type { Metadata } from 'next';
import { NO_INDEX_METADATA } from '@/config';

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  return {
    ...NO_INDEX_METADATA,
    title: 'Phòng chat mời khách',
    referrer: 'no-referrer',
    manifest: `/g/${encodeURIComponent(code)}/manifest.webmanifest`,
    appleWebApp: { capable: false, title: 'Phòng chat' },
  };
}

export default function GuestChatLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
