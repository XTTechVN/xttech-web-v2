'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { RegisterInlineForm } from '@/components';
import { HERO_MOBILE_HIGHLIGHTS } from './hero.constants';
import { HeroDashboardMockup } from './hero-dashboard-mockup';

// Glass: nền trong mờ + ép màu chữ/ô nhập của form sang tông sáng (chỉ trong khung này)
const GLASS_FORM_CLASS = [
  'rounded-2xl border border-white/20 bg-white/10 p-4 shadow-xl shadow-black/20 backdrop-blur-md',
  '[&_h3]:text-white [&_h3_span]:bg-clip-text [&_h3_span]:text-transparent [&_h3_span]:[background-image:var(--hero-accent-raw)]',
  '[&_label]:text-teal-50/90',
  '[&_input]:border-white/25 [&_input]:bg-white/10 [&_input]:text-white [&_input]:placeholder:text-white/45',
  '[&_[data-password-toggle]]:text-white/70',
  '[&_input:focus]:border-hero-accent [&_input:focus]:ring-hero-accent/30',
  '[&_button[type=submit]]:text-white [&_button[type=submit]]:[background-image:var(--hero-accent-raw)] [&_button[type=submit]:hover]:[background-image:var(--hero-accent-hover-raw)]',
].join(' ');

const MOCKUP_BASE_WIDTH = 660;
const MOCKUP_DEFAULT_SCALE = 0.4;
/** Mockup chiếm 84% bề rộng khung, căn giữa. */
const MOCKUP_FILL_RATIO = 0.84;

/** Tỉ lệ thu nhỏ mockup = bề rộng khung chứa / 660px, cập nhật liên tục theo kích thước thực của màn hình. */
function useFitScale() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(MOCKUP_DEFAULT_SCALE);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, (entry.contentRect.width * MOCKUP_FILL_RATIO) / MOCKUP_BASE_WIDTH));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { containerRef, scale };
}

/**
 * Banner trang chủ cho mobile/tablet (< lg), xếp dọc theo thứ tự:
 * 1) tiêu đề, 2) mockup, 3) 4 ý chính (2x2, có dấu tích), 4) form đăng ký glass.
 */
export function HeroMobileBanner() {
  const [formResetKey, setFormResetKey] = useState(0);
  const [isDone, setIsDone] = useState(false);
  const { containerRef, scale } = useFitScale();

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      {/* 1. Tiêu đề */}
      <div className="space-y-1.5 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-teal-100/80">Nền tảng quản trị</p>
        <h1 className="text-[22px] font-black uppercase leading-[1.25] tracking-tight text-hero-accent sm:text-3xl">
          Xưởng nhôm kính &amp;
          <br />
          <span className="whitespace-nowrap">xây dựng công trình</span>
        </h1>
      </div>

      {/* 2. Mockup trên nền ánh sáng; `zoom` giữ đúng tỉ lệ, không cuộn ngang */}
      <div ref={containerRef} className="relative flex justify-center" aria-hidden="true">
        <div className="pointer-events-none absolute inset-x-6 top-1/4 h-2/3 rounded-full bg-hero-accent/20 blur-3xl" />
        <div className="relative" style={{ width: MOCKUP_BASE_WIDTH, zoom: scale }}>
          <HeroDashboardMockup />
        </div>
      </div>

      {/* 3. Bốn ý chính: lưới 2x2, mỗi ý một dấu tích */}
      <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-sm">
        {HERO_MOBILE_HIGHLIGHTS.map((label) => (
          <li key={label} className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-hero-accent" />
            <span className="text-[12.5px] font-semibold leading-tight text-white">{label}</span>
          </li>
        ))}
      </ul>

      {/* 4. Form đăng ký dạng glass; đăng ký xong chuyển sang thẻ trắng để màn thành công đọc rõ */}
      <div
        className={
          isDone
            ? 'rounded-2xl border border-white/50 bg-white p-4 shadow-2xl shadow-black/30'
            : GLASS_FORM_CLASS
        }
      >
        <RegisterInlineForm
          key={`hero-mobile-form-${formResetKey}`}
          variant="compact"
          onSuccess={() => setIsDone(true)}
          onBack={() => {
            setIsDone(false);
            setFormResetKey((prev) => prev + 1);
          }}
        />
      </div>
    </div>
  );
}
