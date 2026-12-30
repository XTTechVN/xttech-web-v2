import api from '@/utils/api';
import type { AuditLog, PlatformAssistant, PlatformAssistantSettings, PlatformAssistantUsage, PlatformGlobalUser, PlatformMonthStat, PlatformOrganization, PlatformPermission, PlatformRole, PlatformUser } from '@/types';

const BASE = '/api/v1/platform';

export interface PlatformPage<T> {
  items: T[];
  meta: { total: number; offset: number; limit: number; next: boolean };
}

export const getPlatformStats = async (): Promise<PlatformMonthStat[]> => (await api.get(`${BASE}/stats`)).data;
export const getPlatformOrganizations = async (): Promise<PlatformOrganization[]> => (await api.get(`${BASE}/organizations`)).data;

export const deletePlatformOrganization = async (orgId: number, confirmName: string): Promise<{ filesComplete: boolean }> =>
  (await api.delete(`${BASE}/organizations/${orgId}`, { data: { confirmName } })).data;

export const getPlatformOrgUsers = async (orgId: number, offset = 0, limit = 20): Promise<PlatformPage<PlatformUser>> =>
  (await api.get(`${BASE}/organizations/${orgId}/users`, { params: { offset, limit } })).data;

export const getPlatformOrgAuditLogs = async (orgId: number, offset = 0, limit = 20): Promise<PlatformPage<AuditLog>> =>
  (await api.get(`${BASE}/organizations/${orgId}/audit-logs`, { params: { offset, limit } })).data;

export const getPlatformPermissions = async (): Promise<PlatformPermission[]> => (await api.get(`${BASE}/permissions`)).data;

export const getPlatformOrgRoles = async (orgId: number): Promise<PlatformRole[]> => (await api.get(`${BASE}/organizations/${orgId}/roles`)).data;

export const searchPlatformUsers = async (search: string, offset = 0, limit = 20): Promise<PlatformPage<PlatformGlobalUser>> =>
  (await api.get(`${BASE}/users`, { params: { search: search || undefined, offset, limit } })).data;

export const getPlatformOrgAssistant = async (orgId: number): Promise<PlatformAssistant> =>
  (await api.get(`${BASE}/organizations/${orgId}/assistant`)).data;

export const updatePlatformOrgAssistant = async (orgId: number, body: { enabled: boolean; legalOk: boolean }): Promise<PlatformAssistant> =>
  (await api.put(`${BASE}/organizations/${orgId}/assistant`, body)).data;

export const updatePlatformOrgAssistantSettings = async (orgId: number, body: PlatformAssistantSettings): Promise<PlatformAssistant> =>
  (await api.put(`${BASE}/organizations/${orgId}/assistant/settings`, body)).data;

export const getPlatformOrgAssistantUsage = async (orgId: number, month: string): Promise<PlatformAssistantUsage> =>
  (await api.get(`${BASE}/organizations/${orgId}/assistant/usage`, { params: { month } })).data;
