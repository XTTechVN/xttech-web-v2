'use client';

import { Suspense } from 'react';
import { AccessDenied } from '@/components/access-denied';
import { useCan } from '@/hooks';
import { ChatApp } from './_components/chat-app';

const Page = () => {
  const { can, isReady } = useCan();
  if (!isReady) return <div className="h-full animate-pulse bg-slate-100" aria-busy="true" />;
  if (!can('chat:read')) return <AccessDenied />;
  // ChatApp đọc `?c=` (useSearchParams) nên cần Suspense để trang vẫn dựng tĩnh được
  return (
    <Suspense fallback={<div className="h-full animate-pulse bg-slate-100" aria-busy="true" />}>
      <ChatApp />
    </Suspense>
  );
};

export default Page;
