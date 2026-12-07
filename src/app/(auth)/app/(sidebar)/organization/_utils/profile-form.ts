import type { OrganizationProfileInput, OrganizationTextFields, RepresentativeSalutation } from '@/types';
import { PROFILE_FIELD_GROUPS } from '../_constants/organization-form.constants';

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
