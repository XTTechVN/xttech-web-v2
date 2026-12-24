'use client';

import { XTLogo } from '@/components/logo';
import { useSlideCurtainStore } from '@/stores/useSlideCurtainStore';

interface SlideCurtainTransitionProps {
  showLogo?: boolean;
}

// Gắn một lần ở root layout để màn che sống qua lần đổi route. Chuyển động nằm trong styles/slide-curtain.css.
export function SlideCurtainTransition({ showLogo = true }: SlideCurtainTransitionProps) {
  const phase = useSlideCurtainStore((s) => s.phase);
  if (phase === 'idle') return null;

  return (
    <div data-curtain={phase} aria-hidden="true" className="slide-curtain">
      <div className="slide-curtain-layer slide-curtain-lead bg-curtain-lead" />
      <div className="slide-curtain-layer slide-curtain-main bg-primary">
        {showLogo && (
          <div className="slide-curtain-logo flex items-center text-white">
            <XTLogo variant="solid" className="-ml-3.5 size-24 md:-ml-6 md:size-40" />
            <span className="font-heading text-4xl font-semibold md:text-6xl tracking-tight">XTTECH</span>
          </div>
        )}
      </div>
    </div>
  );
}
