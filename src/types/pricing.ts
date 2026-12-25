export type PricingCycle = 'm' | 'y1' | 'y2' | 'y3';

export interface PlanPriceItem {
  cycle: PricingCycle;
  price: number;
  taxSurcharge: number | null;
}

export interface PlanLimitItem {
  limitKey: string;
  limitValue: number | null; // null = không giới hạn
  unit: string;
  perMonth: boolean;
  label: string;
}

export interface PricingPlan {
  id: number;
  code: string;
  name: string;
  description: string;
  sortOrder: number;
  firstMonthOffPct: number;
  active: boolean;
  prices: PlanPriceItem[];
  limits: PlanLimitItem[];
  orgCount: number;
}

export type PricingPlanInput = Omit<PricingPlan, 'id' | 'code' | 'orgCount'> & { code?: string }; // code chỉ gửi khi tạo

export interface PricingModule {
  key: string;
  name: string;
  weight: number;
  requiresModuleKey: string | null;
  note: string;
  sortOrder: number;
}

export interface RetailPrice {
  moduleKey: string;
  tier: string;
  cycle: PricingCycle;
  price: number | null; // null = tặng kèm
}

export interface PricingAddonInput {
  moduleKey: string;
  limitKey: string; // trùng khoá phân hệ
  unitLabel: string;
  quantity: number;
  priceMonth: number;
  description: string;
  active: boolean;
}

export interface PricingAddon extends PricingAddonInput {
  id: number;
}

export type SubscriptionStatus = 'trial' | 'active' | 'expired' | 'cancelled';

export interface OrgSubscription {
  id: number;
  orgId: number;
  orgCode: string | null;
  orgName: string | null;
  planId: number;
  planCode: string;
  planName: string;
  cycle: PricingCycle | null;
  status: SubscriptionStatus;
  isTrial: boolean;
  startedAt: string;
  expiresAt: string | null;
  daysLeft: number | null;
  expiringSoon: boolean;
  note: string;
  /** Mua lẻ phân hệ; rỗng = gói trọn bộ */
  moduleKeys: string[];
  /** Hạn mức thực dùng = gói + mua thêm (chỉ có ở API chi tiết); baseValue = riêng gói */
  limits?: (PlanLimitItem & { baseValue: number | null })[];
  usage: { users: number; projects: number; customers: number; storageBytes: number; tasks: number; vouchers: number } | null;
}

export interface OrgSubscriptionChange {
  planId: number;
  moduleKeys?: string[];
  cycle?: PricingCycle | null;
  expiresAt?: string | null;
  note?: string;
}

export interface PricingSettings {
  trialPlanId: number;
  trialDays: number;
}

export interface OrgAddonItem {
  addonId: number;
  quantity: number;
}

/** Mục mua thêm đang mua của doanh nghiệp, kèm thông tin để hiển thị */
export interface MySubscriptionAddon {
  addonId: number;
  quantity: number;
  moduleKey: string;
  limitKey: string;
  unitLabel: string;
  unitQuantity: number; // mỗi đơn vị mục mua thêm cộng bao nhiêu vào hạn mức
  priceMonth: number; // giá/tháng của một đơn vị
}

/** Gói đăng ký của chính doanh nghiệp (GET /organization/subscription) */
export interface MySubscription {
  subscription: OrgSubscription;
  limits: (PlanLimitItem & { baseValue: number | null })[];
  addons: MySubscriptionAddon[];
  downgraded: { fromPlan: string; at: string } | null;
}

/** Trang bảng giá công khai */
export type PublicPlan = Pick<PricingPlan, 'code' | 'name' | 'description' | 'firstMonthOffPct' | 'prices' | 'limits'>;

export interface PublicPriceList {
  modules: Pick<PricingModule, 'key' | 'name' | 'requiresModuleKey'>[];
  retailPrices: RetailPrice[];
  addons: Pick<PricingAddon, 'moduleKey' | 'unitLabel' | 'priceMonth'>[];
}
