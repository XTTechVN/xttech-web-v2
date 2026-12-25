'use client';

import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';

// Số chạy từ 0 lên giá trị. value theo kiểu vi-VN ("1.284").
export function CountUp({ value, svg }: { value: string; svg?: boolean }) {
  // Trong <text> của SVG phải dùng <tspan>
  const Tag = (svg ? 'tspan' : 'span') as 'span';
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node || reduced) return;
    const run = animate(0, Number(value.replaceAll('.', '')), {
      duration: 1.2,
      delay: 0.2,
      ease: 'easeOut',
      onUpdate: (v) => (node.textContent = Math.round(v).toLocaleString('vi-VN')),
    });
    return () => run.stop();
  }, [value, reduced]);

  return <Tag ref={ref}>{value}</Tag>;
}
