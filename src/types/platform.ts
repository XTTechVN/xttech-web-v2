import type { AssistantFeedbackReason } from './assistant';

// Số tích lũy tại cuối mỗi tháng, cũ trước
export interface PlatformMonthStat {
  month: string; // YYYY-MM
  organizations: number;
  users: number;
  paid: number;
  trial: number;
}

export interface PlatformOrganization {
  id: number;
  code: string;
  name: string;
  kind: string;
  status: string;
  createdAt: string;
  userCount: number;
  planCode: string | null; // gói đang dùng; null với org quản trị
  planName: string | null;
  subscriptionStatus: 'trial' | 'active' | null;
  planExpiresAt: string | null;
}

export interface PlatformUser {
  id: string;
  username: string;
  fullName?: string | null;
  email: string;
  phoneNumber: string | null;
  createdAt?: string | null;
  deletedAt?: string | null;
  roles: string[];
}

export interface PlatformGlobalUser extends PlatformUser {
  orgId: number;
  orgCode: string;
  orgName: string;
}

export interface PlatformPermission {
  code: string;
  nameVi: string;
  module: string;
  scopes: string[];
  platformOnly: boolean;
}

export interface PlatformGrant {
  code: string;
  scope: 'own' | 'dept' | 'org';
  effect: 'allow' | 'deny';
}

export interface PlatformRole {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  memberCount: number;
  grants: PlatformGrant[];
}

export type PlatformAssistantBlockedReason = 'not_standard' | 'inactive';

export interface PlatformAssistant {
  enabled: boolean;
  requiresConsent: boolean; // ngoài doanh nghiệp nội bộ: bật phải kèm legalOk
  blockedReason: PlatformAssistantBlockedReason | null; // khác null: không được bật
  providerConfigured: boolean;
  modules: PlatformAssistantModule[]; // các nhóm tắt được (không gồm nhóm lõi)
  disabledModules: string[];
  monthlyBudgetUsd: number | null; // null: theo mức chung
  defaultMonthlyBudgetUsd: number;
}

export interface PlatformAssistantModule {
  key: string;
  label: string;
  lockedOff: boolean; // đang bị tắt khẩn ở máy chủ
}

export interface PlatformAssistantSettings {
  disabledModules: string[];
  monthlyBudgetUsd: number | null;
}

// Chỉ có số đếm: không nội dung, không tên người
export interface PlatformAssistantUsage {
  month: string;
  userMessages: number;
  activeUsers: number;
  costUsd: number;
  budgetUsd: number;
  answers: number;
  failedAnswers: number;
  averageLatencyMs: number | null;
  ratedUp: number;
  ratedDown: number;
  downReasons: Array<{ reason: AssistantFeedbackReason | null; count: number }>;
  tools: Array<{ name: string; calls: number; errors: number; ratedDown: number }>;
}
