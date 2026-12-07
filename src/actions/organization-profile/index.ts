import api from '@/utils/api';
import type { OrganizationImageKind, OrganizationProfileInput, OrganizationProfileResponse } from '@/types';

const BASE = '/api/v1/organization/profile';

export const getOrganizationProfile = async (): Promise<OrganizationProfileResponse> =>
  (await api.get(BASE)).data;

export const updateOrganizationProfile = async (
  data: OrganizationProfileInput,
): Promise<OrganizationProfileResponse> => (await api.put(BASE, data)).data;

export const uploadOrganizationImage = async (
  kind: OrganizationImageKind,
  file: File,
): Promise<OrganizationProfileResponse> => {
  const form = new FormData();
  form.append('file', file);
  return (await api.put(`${BASE}/images/${kind}`, form)).data;
};

export const deleteOrganizationImage = async (
  kind: OrganizationImageKind,
): Promise<OrganizationProfileResponse> => (await api.delete(`${BASE}/images/${kind}`)).data;
