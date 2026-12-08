export type OrgRole = "OWNER" | "ADMIN" | "MEMBER" | "AUDITOR";
export type SecretStatus = "ACTIVE" | "ROTATED" | "REVOKED";

export interface OrganizationItem {
  id: string;
  name: string;
  slug: string;
  role: OrgRole;
  createdAt: string;
}

export interface SecretItem {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  environment: string;
  keyPrefix: string;
  version: number;
  status: SecretStatus;
  lastRotatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface ShareItem {
  id: string;
  label: string | null;
  expiresAt: string;
  consumedAt: string | null;
  maxViews: number;
  viewCount: number;
  createdAt: string;
  createdBy?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface MemberItem {
  id: string;
  userId: string;
  organizationId: string;
  role: OrgRole;
  createdAt: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

export interface AuditLogItem {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, unknown>;
  ipAddress: string | null;
  requestId: string;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    email: string;
  } | null;
}
