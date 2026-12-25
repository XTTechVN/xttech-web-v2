'use client';

import { useParams } from 'next/navigation';
import { AccessDenied } from '@/components/access-denied';
import { useCan } from '@/hooks';
import { SettlementView } from './_components/settlement-view';

export default function PurchaseSettlementPage() {
  const { invoiceId } = useParams<{ invoiceId: string }>();
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('finance:read')) return <AccessDenied />;
  return <SettlementView key={invoiceId} invoiceId={Number(invoiceId)} />;
}
