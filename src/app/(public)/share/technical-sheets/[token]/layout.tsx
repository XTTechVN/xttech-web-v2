import type { Metadata } from 'next';
import { NO_INDEX_METADATA } from '@/config';

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: 'Hồ sơ kỹ thuật bộ cửa',
};

export default function ShareTechnicalSheetsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
