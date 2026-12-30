import type { Metadata } from 'next';
import { Single } from '../_components/gallery';

export const metadata: Metadata = { title: 'Wireframe quản trị nền tảng', robots: { index: false, follow: false } };

export default async function PlatformWireframeScreen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Single id={id} />;
}
