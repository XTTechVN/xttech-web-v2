import type { Metadata } from 'next';
import { Wireframe } from './_components/wireframe';

export const metadata: Metadata = { title: 'Wireframe quản trị nền tảng', robots: { index: false, follow: false } };

export default async function WireframePage({ searchParams }: { searchParams: Promise<{ bare?: string }> }) {
  return <Wireframe bare={(await searchParams).bare === '1'} />;
}
