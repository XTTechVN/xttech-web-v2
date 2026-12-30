import api from '@/utils/api';
import type {
  MySubscription,
  OrgAddonItem,
  OrgSubscription,
  OrgSubscriptionChange,
  PricingAddon,
  PricingAddonInput,
  PricingModule,
  PricingPlan,
  PricingPlanInput,
  PricingSettings,
  PublicPlan,
  PublicPriceList,
  RetailPrice,
} from '@/types';

// Quản trị nền tảng: bảng giá và đăng ký của doanh nghiệp
const BASE = '/api/v1/platform';

export const getPricingPlans = async (): Promise<PricingPlan[]> => (await api.get(`${BASE}/plans`)).data;

export const createPricingPlan = async (data: PricingPlanInput): Promise<PricingPlan> => (await api.post(`${BASE}/plans`, data)).data;

export const updatePricingPlan = async (id: number, data: PricingPlanInput): Promise<PricingPlan> => (await api.put(`${BASE}/plans/${id}`, data)).data;

export const getPricingModules = async (): Promise<PricingModule[]> => (await api.get(`${BASE}/modules`)).data;

export const getRetailPrices = async (): Promise<RetailPrice[]> => (await api.get(`${BASE}/retail-prices`)).data;
export const updateRetailPrices = async (items: RetailPrice[]): Promise<RetailPrice[]> => (await api.put(`${BASE}/retail-prices`, items)).data;

export const getPricingAddons = async (): Promise<PricingAddon[]> => (await api.get(`${BASE}/addons`)).data;

export const createPricingAddon = async (data: PricingAddonInput): Promise<PricingAddon> => (await api.post(`${BASE}/addons`, data)).data;

export const updatePricingAddon = async (id: number, data: PricingAddonInput): Promise<PricingAddon> => (await api.put(`${BASE}/addons/${id}`, data)).data;

export const changeOrgSubscription = async (orgId: number, data: OrgSubscriptionChange): Promise<OrgSubscription> =>
  (await api.put(`${BASE}/organizations/${orgId}/subscription`, data)).data;

export const getPricingSettings = async (): Promise<PricingSettings> => (await api.get(`${BASE}/pricing-settings`)).data;

export const updatePricingSettings = async (data: PricingSettings): Promise<PricingSettings> => (await api.put(`${BASE}/pricing-settings`, data)).data;

export const getOrgSubscriptionAddons = async (orgId: number): Promise<OrgAddonItem[]> =>
  (await api.get(`${BASE}/organizations/${orgId}/subscription/addons`)).data;

export const setOrgSubscriptionAddons = async (orgId: number, items: OrgAddonItem[]): Promise<OrgAddonItem[]> =>
  (await api.put(`${BASE}/organizations/${orgId}/subscription/addons`, { items })).data;

export const getOrgSubscription = async (orgId: number): Promise<OrgSubscription> => (await api.get(`${BASE}/organizations/${orgId}/subscription`)).data;

// Gói đăng ký của chính doanh nghiệp đang đăng nhập (cần quyền subscription:read)
export const getOrganizationSubscription = async (): Promise<MySubscription> => (await api.get('/api/v1/organization/subscription')).data;

// Trang bảng giá công khai, không cần đăng nhập
export const getPublicPlans = async (): Promise<PublicPlan[]> => (await api.get('/api/v1/public/plans')).data;

export const getPublicPriceList = async (): Promise<PublicPriceList> => (await api.get('/api/v1/public/price-list')).data;
