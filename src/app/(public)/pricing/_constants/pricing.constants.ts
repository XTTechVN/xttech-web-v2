import { GraduationCap, Video, Building2, Rocket, type LucideIcon } from 'lucide-react';

/* ---------- Types dùng chung cho các gói giá ---------- */
export interface PlanHighlight {
  bold: string;
  rest: string;
}

export type Cycle = 'm' | 'y1' | 'y2' | 'y3';

export interface PricingPlan {
  id: string;
  name: string;
  /** Giá trọn kỳ theo từng chu kỳ; gói miễn phí toàn 0 */
  prices: Record<Cycle, number>;
  /** Phụ thu khi dùng Kế toán có thuế; 0 = không phụ thu */
  taxes: Record<Cycle, number>;
  priceSubText: string | null;
  buttonText: string;
  isPopular: boolean;
  highlights: PlanHighlight[];
}

export interface AddOn {
  text: string;
  price: string;
}

export interface PricingSectionData {
  header: {
    title: string;
    badge: string;
    subTitle: string;
    resetNote: string;
  };
  plans: PricingPlan[];
  addOns: AddOn[];
  footerNote: string;
  /** Giá mua lẻ từng phân hệ theo hạng gói; price null = tặng kèm */
  retail: { tiers: { code: string; name: string }[]; rows: { name: string; prices: Record<string, Partial<Record<Cycle, number | null>>> }[]; gifts: string[] };
}

/* ---------- Helpers format & tính phần trăm ---------- */
export const formatVnd = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}đ`;
export const CYCLE_MONTHS: Record<Cycle, number> = { m: 1, y1: 12, y2: 24, y3: 36 };
export const savePercent = (monthly: number, total: number, months: number) => (monthly > 0 ? Math.round((1 - total / (monthly * months)) * 100) : 0);

/* ---------- 4. DỮ LIỆU CÁC GÓI TRIỂN KHAI & TÁI CẤU TRÚC ---------- */
export type ImplementationPlan = {
  id: string;
  name: string;
  icon: LucideIcon;
  price: string;
  unit: string;
  oldPrice?: string;
  subtitle?: string;
  features: string[];
  cta: string;
  highlight?: boolean;
  badge?: string;
  promo?: string;
  note?: string;
};

export const IMPLEMENTATION_PRICING_PLANS: ImplementationPlan[] = [
  {
    id: 'self',
    name: 'Tự học',
    icon: GraduationCap,
    price: '0đ',
    unit: '/Khóa',
    features: ['Kho video 120+ bài', 'Tài liệu & biểu mẫu', 'Cộng đồng hỗ trợ'],
    cta: 'Bắt đầu học',
  },
  {
    id: 'online',
    name: 'Đồng hành Online',
    icon: Video,
    price: '5tr',
    unit: '/Khóa',
    features: ['Quy trình báo giá → nghiệm thu', 'Bàn giao quản trị viên'],
    cta: 'Chọn gói Online',
  },
  {
    id: 'onsite',
    name: 'Đào tạo tận xưởng',
    icon: Building2,
    price: '8tr',
    unit: '/Khóa',
    subtitle: 'Chuyên gia đến tận nơi, cầm tay chỉ việc',
    features: ['Đào tạo 2 ca: văn phòng + xưởng', 'Chuẩn hóa kho, mã hàng', 'Kèm 1 tháng gói Aurum - Vàng'],
    cta: 'Đặt lịch xưởng',
  },
  {
    id: 'full',
    name: 'Tái cấu trúc toàn diện',
    icon: Rocket,
    price: '15tr',
    oldPrice: '30tr',
    unit: '/Khóa',
    promo: 'Tặng 1 tháng gói Aurum - Vàng • Combo Platinum - Bạch kim = 44.9tr năm đầu',
    features: [
      'Audit xưởng 3 ngày, vẽ lại flow',
      'Tái cấu trúc nhân sự + KPI',
      'Bàn giao gói Platinum - Bạch kim full không giới hạn',
      'Bảo hành vận hành 12 tháng',
    ],
    cta: 'Nhận combo 44.9tr',
    highlight: true,
    badge: 'BEST VALUE • TIẾT KIỆM 50%',
    note: 'Chỉ 5 suất / tháng • Đã bao gồm gói Platinum - Bạch kim 1TB + 1 tháng gói Aurum - Vàng',
  },
];

