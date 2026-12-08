import type { SecretStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function listSecretsByOrg(
  organizationId: string,
  filters?: { environment?: string; status?: SecretStatus },
) {
  return prisma.secret.findMany({
    where: {
      organizationId,
      ...(filters?.environment ? { environment: filters.environment } : {}),
      ...(filters?.status ? { status: filters.status } : {}),
    },
    select: {
      id: true,
      organizationId: true,
      name: true,
      description: true,
      environment: true,
      keyPrefix: true,
      version: true,
      status: true,
      lastRotatedAt: true,
      createdAt: true,
      updatedAt: true,
      createdBy: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function findSecretByIdInOrg(secretId: string, organizationId: string) {
  return prisma.secret.findFirst({
    where: { id: secretId, organizationId },
  });
}

export async function createSecretInOrg(input: {
  organizationId: string;
  createdById: string;
  name: string;
  description?: string;
  environment: string;
  keyPrefix: string;
  ciphertext: string;
  iv: string;
  authTag: string;
}) {
  return prisma.secret.create({
    data: input,
    select: {
      id: true,
      organizationId: true,
      name: true,
      description: true,
      environment: true,
      keyPrefix: true,
      version: true,
      status: true,
      lastRotatedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function rotateSecretInOrg(
  secretId: string,
  organizationId: string,
  input: {
    keyPrefix: string;
    ciphertext: string;
    iv: string;
    authTag: string;
  },
) {
  const result = await prisma.secret.updateMany({
    where: {
      id: secretId,
      organizationId,
      status: { not: "REVOKED" },
    },
    data: {
      keyPrefix: input.keyPrefix,
      ciphertext: input.ciphertext,
      iv: input.iv,
      authTag: input.authTag,
      status: "ROTATED",
      lastRotatedAt: new Date(),
      version: { increment: 1 },
    },
  });

  if (result.count === 0) return null;

  return prisma.secret.findFirst({
    where: { id: secretId, organizationId },
    select: {
      id: true,
      organizationId: true,
      name: true,
      description: true,
      environment: true,
      keyPrefix: true,
      version: true,
      status: true,
      lastRotatedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function revokeSecretInOrg(secretId: string, organizationId: string) {
  const result = await prisma.secret.updateMany({
    where: { id: secretId, organizationId },
    data: { status: "REVOKED" },
  });
  return result.count > 0;
}
