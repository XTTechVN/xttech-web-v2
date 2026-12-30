import type { Metadata } from 'next';
import { Gallery } from './_components/gallery';

export const metadata: Metadata = { title: 'Wireframe quản trị nền tảng: các màn', robots: { index: false, follow: false } };

export default function PlatformWireframePage() {
  return <Gallery />;
}
