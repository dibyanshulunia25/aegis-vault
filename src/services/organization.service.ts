import crypto from "node:crypto";
import type { OrgRole } from "@prisma/client";
import { AppError } from "@/lib/errors";
import type { RequestContext } from "@/lib/http";
import * as authRepo from "@/repositories/auth.repository";
import * as orgRepo from "@/repositories/organization.repository";
import * as auditRepo from "@/repositories/audit.repository";
import { ADMIN_ROLES, ALL_ROLES, requireOrgRole } from "./rbac.service";

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "org"}-${suffix}`;
}

export async function listOrganizations(userId: string) {
  const memberships = await orgRepo.listUserOrganizations(userId);
  return memberships.map((m) => ({
    ...m.organization,
    role: m.role,
  }));
}

export async function createOrganization(
  userId: string,
  name: string,
  ctx: RequestContext,
) {
  const { organization, membership } = await orgRepo.createOrganizationWithOwner({
    userId,
    name,
    slug: toSlug(name),
    requestId: ctx.requestId,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });
  return { ...organization, role: membership.role };
}

export async function listMembers(userId: string, organizationId: string) {
  await requireOrgRole(userId, organizationId, ALL_ROLES);
  return orgRepo.listMembersByOrg(organizationId);
}

export async function inviteMember(
  actorId: string,
  organizationId: string,
  input: { email: string; role: OrgRole },
  ctx: RequestContext,
) {
  const actorMembership = await requireOrgRole(actorId, organizationId, ADMIN_ROLES);
  if (input.role === "OWNER" && actorMembership.role !== "OWNER") {
    throw new AppError("FORBIDDEN", 403, "Only an organization OWNER can assign the OWNER role.");
  }

  const targetUser = await authRepo.findUserByEmail(input.email);
  if (!targetUser) {
    throw new AppError(
      "USER_NOT_FOUND",
      404,
      "No registered AegisVault user found with that email address.",
    );
  }

  const membership = await orgRepo.upsertMembership({
    userId: targetUser.id,
    organizationId,
    role: input.role,
  });

  await auditRepo.recordAudit({
    organizationId,
    actorId,
    action: "MEMBER_INVITED",
    targetType: "Membership",
    targetId: membership.id,
    metadata: { email: targetUser.email, role: input.role },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    requestId: ctx.requestId,
  });

  return membership;
}

export async function updateMemberRole(
  actorId: string,
  organizationId: string,
  memberId: string,
  role: OrgRole,
  ctx: RequestContext,
) {
  const actorMembership = await requireOrgRole(actorId, organizationId, ADMIN_ROLES);
  const target = await orgRepo.findMemberByIdInOrg(memberId, organizationId);
  if (!target) {
    throw new AppError("NOT_FOUND", 404, "Organization member not found.");
  }

  if ((target.role === "OWNER" || role === "OWNER") && actorMembership.role !== "OWNER") {
    throw new AppError("FORBIDDEN", 403, "Only an OWNER can modify OWNER roles.");
  }

  await orgRepo.updateMembershipRoleInOrg(memberId, organizationId, role);

  await auditRepo.recordAudit({
    organizationId,
    actorId,
    action: "MEMBER_ROLE_UPDATED",
    targetType: "Membership",
    targetId: memberId,
    metadata: { previousRole: target.role, newRole: role },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    requestId: ctx.requestId,
  });

  return { ...target, role };
}

export async function removeMember(
  actorId: string,
  organizationId: string,
  memberId: string,
  ctx: RequestContext,
) {
  const actorMembership = await requireOrgRole(actorId, organizationId, ADMIN_ROLES);
  const target = await orgRepo.findMemberByIdInOrg(memberId, organizationId);
  if (!target) {
    throw new AppError("NOT_FOUND", 404, "Organization member not found.");
  }

  if (target.role === "OWNER" && actorMembership.role !== "OWNER") {
    throw new AppError("FORBIDDEN", 403, "Only an OWNER can remove another OWNER.");
  }

  if (target.userId === actorId) {
    throw new AppError("BAD_REQUEST", 400, "You cannot remove yourself from the organization.");
  }

  await orgRepo.removeMembershipInOrg(memberId, organizationId);

  await auditRepo.recordAudit({
    organizationId,
    actorId,
    action: "MEMBER_REMOVED",
    targetType: "Membership",
    targetId: memberId,
    metadata: { removedUserId: target.userId },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    requestId: ctx.requestId,
  });
}
