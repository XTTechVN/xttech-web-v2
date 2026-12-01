import {
  ArrowLeftRight,
  Building2,
  Link2,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface JetpayFeatureCardMeta {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  etaBadge: string;
}

export const JETPAY_FEATURE_CARDS: JetpayFeatureCardMeta[] = [
  {
    id: 'connect',
    title: 'Kết nối ngân hàng trực tiếp (Open Banking API)',
    description:
      'Ủy quyền kết nối an toàn chuẩn OAuth2 / Token ngân hàng doanh nghiệp mà không cần xuất file Excel thủ công.',
    icon: Link2,
    etaBadge: 'Giai đoạn 2',
  },
  {
    id: 'sync',
    title: 'Đồng bộ sao kê tự động 24/7',
    description:
      'Tự động lấy giao dịch Báo Có / Báo Nợ theo thời gian thực và gợi ý đối khớp khách hàng 131 / NCC 331.',
    icon: RefreshCw,
    etaBadge: 'Đang phát triển',
  },
  {
    id: 'transfer',
    title: 'Chuyển tiền & Ký duyệt Ủy nhiệm chi trực tuyến',
    description:
      'Lập lệnh chuyển tiền hàng loạt từ phiếu chi ngân hàng đã duyệt, Giám đốc ký duyệt OTP ngay trên ERP.',
    icon: Send,
    etaBadge: 'Sắp ra mắt',
  },
];

export const JETPAY_SECURITY_ITEMS: Array<{ label: string; icon: LucideIcon }> = [
  { label: 'Mã hóa TLS 1.3 & Token tách lớp', icon: ShieldCheck },
  { label: 'Đối soát Sổ Tài chính & Hóa đơn tự động', icon: ArrowLeftRight },
  { label: 'Hỗ trợ 10+ ngân hàng thương mại VN', icon: Building2 },
];
