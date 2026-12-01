'use client';

import React from 'react';
import { MotionConfig } from 'motion/react';
import { RegisterModal } from '@/components';
import { IntroduceAudienceSection } from './introduce-audience-section';
import { IntroduceBenefitsSection } from './introduce-benefits-section';
import { IntroduceHeroSection } from './introduce-hero-section';
import { IntroduceMissionVisionSection } from './introduce-mission-vision-section';
import { IntroduceVideoSection } from './introduce-video-section';

const AUTO_REGISTER_MODAL_DELAY_MS = 8000;

export function IntroducePageClient() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip bg-white text-slate-900">
        <IntroduceHeroSection />
        <IntroduceVideoSection />
        <IntroduceMissionVisionSection />
        <IntroduceBenefitsSection />
        <IntroduceAudienceSection />

        {/* Mỗi lần vào trang giới thiệu đều tự mở modal đăng ký sau 8s */}
        <RegisterModal autoOpenDelayMs={AUTO_REGISTER_MODAL_DELAY_MS} />
      </div>
    </MotionConfig>
  );
}
