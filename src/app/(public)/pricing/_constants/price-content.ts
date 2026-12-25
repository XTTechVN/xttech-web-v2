import { moduleShortName, retailGroups } from '@/utils';
import type { PublicPlan, PublicPriceList } from '@/types';
import type { Cycle, PlanHighlight, PricingSectionData } from './pricing.constants';

// Nội dung bảng giá dựng từ dữ liệu hệ thống; ba tab ngành dùng chung giá, chỉ khác thứ tự mục nổi bật
export const INDUSTRY_TABS = [
  {
    id: 'aluminum',
    title: 'Xưởng Nhôm & Nội Thất',
    badge: 'Dự án & báo giá',
    subTitle: 'XMS Fab — Quản lý báo giá, sản xuất, lắp đặt',
    order: ['project', 'quotation_save', 'hr', 'doc', 'task', 'customer', 'chat', 'attendance', 'accounting', 'news'],
  },
  {
    id: 'builder',
    title: 'Ngành xây dựng và đội thợ',
    badge: 'Nhân công & công việc',
    subTitle: 'XMS Build — Công trình, kho bãi, nhân công',
    order: ['hr', 'attendance', 'project', 'task', 'doc', 'chat', 'customer', 'accounting', 'quotation_save', 'news'],
  },
  {
    id: 'business',
    title: 'HCNS, Kế Toán, Kinh doanh',
    badge: 'Nhân sự & chứng từ',
    subTitle: 'XMS Biz — CRM & Office, nhân sự, hóa đơn',
    order: ['hr', 'customer', 'accounting', 'task', 'doc', 'attendance', 'chat', 'project', 'quotation_save', 'news'],
  },
];

const CYCLES: Cycle[] = ['m', 'y1', 'y2', 'y3'];
const FREE_CODE = 'cu';

const NOUN: Record<string, string> = { project: 'Dự án', task: 'Công việc', customer: 'Khách hàng', accounting: 'Chứng từ kế toán', hr: 'Nhân sự', doc: 'Lưu trữ', chat: 'Nhắn tin', news: 'Tin tức' };

function highlight(plan: PublicPlan, key: string): PlanHighlight | null {
  const l = plan.limits.find((x) => x.limitKey === key);
  if (!l) return null;
  // Chấm công và Bản đồ đi theo số nhân sự nên gộp một dòng
  if (key === 'attendance') return { bold: 'Chấm công & bản đồ', rest: l.label.toLowerCase() };
  if (key === 'quotation_save') return l.limitValue === null ? null : { bold: `${l.limitValue} lần lưu báo giá`, rest: 'mỗi dự án' };
  if (l.limitValue === null) return { bold: NOUN[key] ?? moduleShortName(key), rest: 'không giới hạn' };
  const [value, period] = l.label.replace(/^Tối đa /i, '').split(' / tháng');
  const rest = period === undefined ? '' : '/ tháng';
  if (key === 'hr') return { bold: value.replace('người', 'nhân sự'), rest };
  if (key === 'doc') return { bold: value, rest: 'lưu trữ' };
  if (key === 'accounting') return { bold: value, rest: `kế toán ${rest}`.trim() };
  return { bold: value, rest };
}

const byCycle = (get: (c: Cycle) => number) => Object.fromEntries(CYCLES.map((c) => [c, get(c)])) as Record<Cycle, number>;
export const shortName = (name: string) => name.split(' (')[0];
const thousand = (n: number) => `${(n / 1000).toLocaleString('vi-VN')}k`;

export function buildSection(tabId: string, plans: PublicPlan[], list: PublicPriceList): PricingSectionData {
  const tab = INDUSTRY_TABS.find((t) => t.id === tabId) ?? INDUSTRY_TABS[0];
  const paid = plans.filter((p) => p.code !== FREE_CODE);
  const retail = retailGroups(list.modules, list.retailPrices);
  return {
    header: { title: tab.title, badge: tab.badge, subTitle: tab.subTitle, resetNote: 'Hạn mức tháng đếm lại theo ngày đăng ký' },
    plans: plans.map((p) => ({
      id: p.code,
      name: p.name,
      prices: byCycle((c) => p.prices.find((x) => x.cycle === c)?.price ?? 0),
      taxes: byCycle((c) => p.prices.find((x) => x.cycle === c)?.taxSurcharge ?? 0),
      priceSubText: p.code === FREE_CODE ? 'Không cần trả tiền, không hết hạn' : null,
      buttonText: `Chọn ${shortName(p.name)}`,
      isPopular: p.code === 'au',
      highlights: tab.order.map((key) => highlight(p, key)).filter((h) => h !== null),
    })),
    addOns: list.addons.map((a) => ({ text: a.unitLabel.replace(/^Thêm /, '').replace(' / tháng', ''), price: `${thousand(a.priceMonth)}/tháng` })),
    footerNote: '* Mua thêm tính theo tháng, dùng chung cho mọi gói. Gói hết hạn thì về Cu, dữ liệu giữ nguyên. Đăng ký: liên hệ XTTECH.',
    retail: {
      tiers: paid.map((p) => ({ code: p.code, name: shortName(p.name) })),
      rows: retail.sold.map((m) => ({
        name: m.name,
        prices: Object.fromEntries(
          paid.map((p) => [p.code, Object.fromEntries(list.retailPrices.filter((r) => r.moduleKey === m.key && r.tier === p.code).map((r) => [r.cycle, r.price]))]),
        ),
      })),
      gifts: retail.gifts,
    },
  };
}
