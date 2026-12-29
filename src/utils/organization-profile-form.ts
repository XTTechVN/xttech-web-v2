import {
  BUSINESS_INFO_FIELDS,
  PROFILE_FIELD_GROUPS,
  TAX_CODE_ERROR,
  TAX_CODE_PATTERN,
  type BusinessInfoFieldKey,
} from '@/config/organization-profile';
import type { OrganizationProfileInput, OrganizationTextFields, RepresentativeSalutation } from '@/types';

export type ProfileFormValues = Record<keyof OrganizationTextFields, string>;

const FIELD_KEYS = PROFILE_FIELD_GROUPS.flatMap((group) => group.fields.map((field) => field.key));

export const toFormValues = (profile: OrganizationTextFields): ProfileFormValues =>
  Object.fromEntries(FIELD_KEYS.map((key) => [key, profile[key] ?? ''])) as ProfileFormValues;

const toSalutation = (value: string): RepresentativeSalutation | null =>
  value === 'mr' || value === 'ms' ? value : null;

// PUT ghi đè toàn bộ trường chữ: chuỗi rỗng gửi null
export const toProfileInput = (values: ProfileFormValues): OrganizationProfileInput => {
  const entries = FIELD_KEYS.map((key) => [key, values[key].trim() || null]);
  return {
    ...(Object.fromEntries(entries) as OrganizationProfileInput),
    representativeSalutation: toSalutation(values.representativeSalutation),
  };
};

export type BusinessInfoErrors = Partial<Record<BusinessInfoFieldKey, string>>;

// Lỗi theo từng ô bắt buộc; rỗng nghĩa là hợp lệ
export const validateBusinessInfo = (values: ProfileFormValues): BusinessInfoErrors => {
  const errors: BusinessInfoErrors = {};
  BUSINESS_INFO_FIELDS.forEach(({ key, label }) => {
    const value = values[key].trim();
    if (!value) errors[key] = `Vui lòng nhập ${label.toLowerCase()}`;
    else if (key === 'taxCode' && !TAX_CODE_PATTERN.test(value)) errors[key] = TAX_CODE_ERROR;
  });
  return errors;
};
