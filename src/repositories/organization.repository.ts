import type { OrgRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function listUserOrganizations(userId: string) {
  return prisma.membership.findMany({
    where: { userId },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function findMembership(userId: string, organizationId: string) {
  return prisma.membership.findUnique({
    where: {
      userId_organizationId: {
        userId,
        organizationId,
      },
    },
  });
}

export async function createOrganizationWithOwner(input: {
  userId: string;
  name: string;
  slug: string;
  requestId: string;
  ipAddress: string;
  userAgent: string;
}) {
  return prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: {
        name: input.name,
        slug: input.slug,
      },
    });

    const membership = await tx.membership.create({
      data: {
        userId: input.userId,
        organizationId: organization.id,
        role: "OWNER",
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: organization.id,
        actorId: input.userId,
        action: "ORG_CREATED",
        targetType: "Organization",
        targetId: organization.id,
        metadata: { name: organization.name, slug: organization.slug },
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        requestId: input.requestId,
      },
    });

    return { organization, membership };
  });
}

export async function listMembersByOrg(organizationId: string) {
  return prisma.membership.findMany({
    where: { organizationId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function findMemberByIdInOrg(memberId: string, organizationId: string) {
  return prisma.membership.findFirst({
    where: { id: memberId, organizationId },
    include: {
      user: { select: { id: true, email: true, name: true } },
    },
  });
}

export async function upsertMembership(input: {
  userId: string;
  organizationId: string;
  role: OrgRole;
}) {
  return prisma.membership.upsert({
    where: {
      userId_organizationId: {
        userId: input.userId,
        organizationId: input.organizationId,
      },
    },
    update: { role: input.role },
    create: {
      userId: input.userId,
      organizationId: input.organizationId,
      role: input.role,
    },
    include: {
      user: { select: { id: true, email: true, name: true } },
    },
  });
}

export async function updateMembershipRoleInOrg(
  memberId: string,
  organizationId: string,
  role: OrgRole,
) {
  return prisma.membership.updateMany({
    where: { id: memberId, organizationId },
    data: { role },
  });
}

export async function removeMembershipInOrg(memberId: string, organizationId: string) {
  return prisma.membership.deleteMany({
    where: { id: memberId, organizationId },
  });
}
