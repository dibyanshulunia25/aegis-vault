import type { SecretStatus } from "@prisma/client";
import { decryptSecret, encryptSecret, maskKeyPrefix } from "@/lib/crypto";
import { AppError } from "@/lib/errors";
import type { RequestContext } from "@/lib/http";
import * as secretRepo from "@/repositories/secret.repository";
import * as auditRepo from "@/repositories/audit.repository";
import {
  ADMIN_ROLES,
  ALL_ROLES,
  requireOrgRole,
  SECRET_READ_ROLES,
  SECRET_WRITE_ROLES,
} from "./rbac.service";

export async function listSecrets(
  userId: string,
  organizationId: string,
  filters?: { environment?: string; status?: SecretStatus },
) {
  await requireOrgRole(userId, organizationId, ALL_ROLES);
  return secretRepo.listSecretsByOrg(organizationId, filters);
}

export async function createSecret(
  userId: string,
  organizationId: string,
  input: {
    name: string;
    description?: string;
    environment: string;
    value: string;
  },
  ctx: RequestContext,
) {
  await requireOrgRole(userId, organizationId, SECRET_WRITE_ROLES);
  const encrypted = encryptSecret(input.value);
  const keyPrefix = maskKeyPrefix(input.value);

  const secret = await secretRepo.createSecretInOrg({
    organizationId,
    createdById: userId,
    name: input.name,
    description: input.description,
    environment: input.environment,
    keyPrefix,
    ...encrypted,
  });

  await auditRepo.recordAudit({
    organizationId,
    actorId: userId,
    action: "SECRET_CREATED",
    targetType: "Secret",
    targetId: secret.id,
    metadata: { name: secret.name, environment: secret.environment },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    requestId: ctx.requestId,
  });

  return secret;
}

export async function revealSecret(
  userId: string,
  organizationId: string,
  secretId: string,
  ctx: RequestContext,
) {
  await requireOrgRole(userId, organizationId, SECRET_READ_ROLES);

  const secret = await secretRepo.findSecretByIdInOrg(secretId, organizationId);
  if (!secret) {
    throw new AppError("NOT_FOUND", 404, "Secret not found in this organization.");
  }

  if (secret.status === "REVOKED") {
    throw new AppError("SECRET_REVOKED", 410, "This secret has been revoked and cannot be revealed.");
  }

  const plaintext = decryptSecret({
    ciphertext: secret.ciphertext,
    iv: secret.iv,
    authTag: secret.authTag,
  });

  await auditRepo.recordAudit({
    organizationId,
    actorId: userId,
    action: "SECRET_REVEALED",
    targetType: "Secret",
    targetId: secret.id,
    metadata: { name: secret.name, environment: secret.environment, version: secret.version },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    requestId: ctx.requestId,
  });

  return {
    id: secret.id,
    name: secret.name,
    environment: secret.environment,
    version: secret.version,
    value: plaintext,
  };
}

export async function rotateSecret(
  userId: string,
  organizationId: string,
  secretId: string,
  newValue: string,
  ctx: RequestContext,
) {
  await requireOrgRole(userId, organizationId, SECRET_WRITE_ROLES);

  const encrypted = encryptSecret(newValue);
  const keyPrefix = maskKeyPrefix(newValue);

  const rotated = await secretRepo.rotateSecretInOrg(secretId, organizationId, {
    keyPrefix,
    ...encrypted,
  });

  if (!rotated) {
    throw new AppError("NOT_FOUND", 404, "Active secret not found or already revoked.");
  }

  await auditRepo.recordAudit({
    organizationId,
    actorId: userId,
    action: "SECRET_ROTATED",
    targetType: "Secret",
    targetId: rotated.id,
    metadata: { name: rotated.name, version: rotated.version },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    requestId: ctx.requestId,
  });

  return rotated;
}

export async function revokeSecret(
  userId: string,
  organizationId: string,
  secretId: string,
  ctx: RequestContext,
) {
  await requireOrgRole(userId, organizationId, ADMIN_ROLES);

  const revoked = await secretRepo.revokeSecretInOrg(secretId, organizationId);
  if (!revoked) {
    throw new AppError("NOT_FOUND", 404, "Secret not found in this organization.");
  }

  await auditRepo.recordAudit({
    organizationId,
    actorId: userId,
    action: "SECRET_REVOKED",
    targetType: "Secret",
    targetId: secretId,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    requestId: ctx.requestId,
  });
}
