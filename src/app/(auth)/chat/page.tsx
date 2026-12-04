'use client';

import { AccessDenied } from '@/components/access-denied';
import { useCan } from '@/hooks';
import { ChatApp } from './_components/chat-app';

const Page = () => {
  const { can, isReady } = useCan();
  if (!isReady) return <div className="h-full animate-pulse bg-slate-100" aria-busy="true" />;
  if (!can('chat:read')) return <AccessDenied />;
  return <ChatApp />;
};

export default Page;
