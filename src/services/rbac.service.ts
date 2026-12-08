import type { OrgRole } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { findMembership } from "@/repositories/organization.repository";

export const ALL_ROLES: OrgRole[] = ["OWNER", "ADMIN", "MEMBER", "AUDITOR"];
export const SECRET_WRITE_ROLES: OrgRole[] = ["OWNER", "ADMIN", "MEMBER"];
export const SECRET_READ_ROLES: OrgRole[] = ["OWNER", "ADMIN", "MEMBER"];
export const ADMIN_ROLES: OrgRole[] = ["OWNER", "ADMIN"];

export async function requireOrgRole(
  userId: string,
  organizationId: string,
  allowedRoles: OrgRole[],
) {
  const membership = await findMembership(userId, organizationId);
  if (!membership || !allowedRoles.includes(membership.role)) {
    throw new AppError(
      "FORBIDDEN",
      403,
      "You do not have permission to access this organization resource.",
    );
  }
  return membership;
}
