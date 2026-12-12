'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { afterLayerBack } from '@/components-remake/layers';
import { useGuideStore } from '@/stores/useGuideStore';
import { runGuide } from './guide-driver';

// Không vẽ gì: đưa người dùng tới trang của kịch bản rồi chạy. Dựng lại (`key={run}`) mỗi lần bắt đầu hoặc làm lại.
export function GuideRunner() {
  const router = useRouter();
  const pathname = usePathname();
  const tour = useGuideStore((s) => s.tour);
  const status = useGuideStore((s) => s.status);
  const onPage = !!tour && pathname === tour.path;
  const arrivedRef = useRef(false);
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!tour || onPage) return;
    if (arrivedRef.current) {
      useGuideStore.getState().halt('paused'); // đã tới trang rồi mà rời đi
    } else if (!pushedRef.current) {
      pushedRef.current = true;
      afterLayerBack(() => router.push(tour.path));
    }
  }, [tour, onPage, router]);

  useEffect(() => {
    if (!tour || !onPage || status !== 'running') return;
    arrivedRef.current = true;
    const { setStep, halt, setBubble, stop } = useGuideStore.getState();
    return runGuide(tour, { onStep: setStep, onHalt: halt, onBubble: setBubble, onExit: stop });
  }, [tour, onPage, status]);

  return null;
}
