import { Moon, Sun, Sunset, type LucideIcon } from 'lucide-react';

// Nút làm mới: quay tối thiểu một nhịp (mạng nhanh vẫn thấy phản hồi), rồi hiện dấu tích ngắn
export const REFRESH_MIN_SPIN_MS = 700;
export const REFRESH_DONE_VISIBLE_MS = 1400;

export type GreetingPeriodKey = 'morning' | 'afternoon' | 'evening';

export interface GreetingPeriod {
  label: string;
  icon: LucideIcon;
  // Lớp Tailwind viết nguyên chữ (không ghép chuỗi) để được sinh ra khi build.
  // Nền nhạt + chữ đậm cùng tông (tương phản >= 4.5:1) để đọc rõ ngoài nắng.
  chip: string;
}

export const GREETING_PERIODS: Record<GreetingPeriodKey, GreetingPeriod> = {
  morning: {
    label: 'Chào buổi sáng',
    icon: Sun,
    chip: 'bg-amber-50 text-amber-700 ring-amber-200/80',
  },
  afternoon: {
    label: 'Chào buổi chiều',
    icon: Sunset,
    chip: 'bg-orange-50 text-orange-700 ring-orange-200/80',
  },
  evening: {
    label: 'Chào buổi tối',
    icon: Moon,
    chip: 'bg-sky-50 text-sky-700 ring-sky-200/80',
  },
};
