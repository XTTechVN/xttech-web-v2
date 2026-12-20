'use client';

import { useId, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/utils';
import { GLOW_STOPS, PANEL_STOPS, WAVE } from './trial-welcome.constants';

interface WavePanelProps {
  side: 'top' | 'bottom';
  reduced: boolean;
  children: ReactNode;
}

const stops = (colors: readonly string[]) => colors.map((color, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />);

// Một dải màu trượt vào từ mép màn hình, viền lượn sóng phát sáng đổi màu
export function WavePanel({ side, reduced, children }: WavePanelProps) {
  const id = useId();
  const isTop = side === 'top';
  const [from, to] = WAVE[side];
  const close = isTop ? ' L1440,0 L0,0 Z' : ' L1440,120 L0,120 Z';
  const morph = (suffix: string) =>
    !reduced && <animate attributeName="d" dur="9s" repeatCount="indefinite" values={`${from}${suffix};${to}${suffix};${from}${suffix}`} />;

  const edge = (width: number, className?: string) => (
    <svg aria-hidden viewBox="0 0 1440 120" preserveAspectRatio="none" className={cn('absolute inset-0 size-full overflow-visible', className)}>
      <path d={from} fill="none" stroke={`url(#${id}glow)`} strokeWidth={width} vectorEffect="non-scaling-stroke">
        {morph('')}
      </path>
    </svg>
  );

  const waveHeight = 'h-14 md:h-[10vh]';

  // nền đặc gộp chung một lớp rồi mới làm trong suốt, để chỗ ghép dải và sóng không lộ đường kẻ
  const background = (
    <div aria-hidden className="absolute inset-0 flex flex-col opacity-[0.86]">
      <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className={cn('w-full flex-none', waveHeight, isTop ? 'order-last -mt-px' : '-mb-px')}>
        <defs>
          <linearGradient id={`${id}fill`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1440" y2="0">
            {stops(PANEL_STOPS)}
          </linearGradient>
        </defs>
        <path d={from + close} fill={`url(#${id}fill)`}>
          {morph(close)}
        </path>
      </svg>
      <div className="flex-1" style={{ background: `linear-gradient(90deg, ${PANEL_STOPS.join(', ')})` }} />
    </div>
  );

  const glow = (
    <div aria-hidden className={cn('relative w-full flex-none', waveHeight)}>
      <svg className="absolute size-0">
        <defs>
          <linearGradient id={`${id}glow`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="960" y2="0" spreadMethod="repeat">
            {stops(GLOW_STOPS)}
            {!reduced && (
              <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="960 0" dur="6s" repeatCount="indefinite" />
            )}
          </linearGradient>
        </defs>
      </svg>
      {edge(18, 'blur-xl opacity-70 motion-safe:animate-pulse')}
      {edge(7, 'blur-[4px] opacity-90')}
      {edge(2)}
    </div>
  );

  const offscreen = reduced ? { opacity: 0 } : { y: isTop ? '-100%' : '100%' };

  return (
    <motion.div
      initial={offscreen}
      animate={reduced ? { opacity: 1 } : { y: 0 }}
      exit={offscreen}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex w-full flex-none flex-col"
    >
      {background}
      {!isTop && glow}
      <div className="relative">{children}</div>
      {isTop && glow}
    </motion.div>
  );
}
