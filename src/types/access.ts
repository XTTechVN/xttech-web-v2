import type { LeadSource } from './lead';

export type Scope = 'own' | 'dept' | 'org';
export type Effect = 'allow' | 'deny';

export interface PermissionCatalogItem {
  code: string;
  nameVi: string;
  module: string;
  scopes: Scope[];
}

export interface AccessRole {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  memberCount: number;
  permissionCount: number;
}

export interface Grant {
  code: string;
  scope: Scope;
  effect: Effect;
}

export interface AccessRoleDetail extends AccessRole {
  grants: Grant[];
}

export interface MemberRole {
  id: string;
  code: string;
  name: string;
}

export interface AccessMember {
  id: string;
  username: string;
  fullName?: string | null;
  email: string;
  status: 'active' | 'locked';
  mustChangePassword: boolean;
  roles: MemberRole[];
}

export interface MemberSecret {
  member: AccessMember;
  generatedPassword: string;
}

export interface EffectivePermission {
  code: string;
  nameVi: string;
  module: string;
  scope: Scope;
}

export interface Invitation {
  id: string;
  email: string;
  roleId: string;
  roleName: string;
  status: string;
  expiresAt: string;
  createdAt: string;
}

export interface InvitationCreated {
  invitation: Invitation;
  inviteLink: string;
  emailSent: boolean;
}

// Đăng ký doanh nghiệp (công khai)
export interface OrganizationRegisterValues {
  name: string;
  code: string;
  adminFullName: string;
  adminPhoneNumber: string;
  adminEmail: string;
  adminUsername: string;
  adminPassword: string;
}

export type OrganizationRegisterErrors = Partial<Record<keyof OrganizationRegisterValues, string>>;

/** Thông tin kèm theo của form CTA, dùng cho mail báo khách đăng ký mới. */
export interface OrganizationRegisterExtra {
  leadSource: LeadSource;
  region?: string;
  jobTitle?: string;
  note?: string;
}

export interface OrganizationRegisterRequest extends OrganizationRegisterValues, Partial<OrganizationRegisterExtra> {
  pageUrl?: string;
}

export interface OrganizationRegisterResponse {
  id: number;
  code: string;
  name: string;
}

export interface CreatedAccount {
  code: string;
  username: string;
  password: string;
}
