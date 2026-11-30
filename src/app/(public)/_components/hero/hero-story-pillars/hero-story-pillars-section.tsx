'use client';

import React, { useState } from 'react';
import { RegisterModal } from '@/components';
import { AiAssistantSection } from './ai-assistant-section';
import { BenefitsSection } from './benefits-section';
import { PainPointsSection } from './pain-points-section';
import { PillarsSection } from './pillars-section';
import { ProjectReportsSection } from './project-reports-section';

export const HeroStoryPillarsSection = () => {
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);

  return (
    <>
      {/* KHỐI 1: THỰC TRẠNG DOANH NGHIỆP */}
      <PainPointsSection />

      {/* KHỐI 2: CẢI TIẾN QUẢN LÝ VỚI XT Tech */}
      <BenefitsSection />

      {/* KHỐI 3: HÀNG LOẠT BÁO CÁO THI CÔNG & DỰ ÁN (CIRCULAR CAROUSEL) */}
      <ProjectReportsSection />

      {/* KHỐI 4: CÔNG NGHỆ AI TRỢ LÝ THÔNG MINH */}
      <AiAssistantSection onOpenDemo={() => setIsDemoModalOpen(true)} />

      {/* KHỐI 5: 8 TRỤ CỘT GIẢI PHÁP CỐT LÕI XT Tech */}
      <PillarsSection />

      {/* Modal đăng ký trải nghiệm khi bấm nút */}
      <RegisterModal isOpen={isDemoModalOpen} onClose={() => setIsDemoModalOpen(false)} />
    </>
  );
};

export default HeroStoryPillarsSection;
