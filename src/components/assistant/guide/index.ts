import dynamic from 'next/dynamic';

export { TourCard } from './tour-card';

// driver.js, CSS của nó và khung nhỏ chỉ được tải khi một kịch bản bắt đầu
export const GuideRunner = dynamic(() => import('./guide-runner').then((m) => m.GuideRunner), { ssr: false });
export const GuidePanel = dynamic(() => import('./guide-panel').then((m) => m.GuidePanel), { ssr: false });
