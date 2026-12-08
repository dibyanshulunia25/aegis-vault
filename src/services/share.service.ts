import {
  decryptSecret,
  encryptSecret,
  generateSecureToken,
  hashToken,
} from "@/lib/crypto";
import { AppError } from "@/lib/errors";
import type { RequestContext } from "@/lib/http";
import * as shareRepo from "@/repositories/share.repository";
import * as secretRepo from "@/repositories/secret.repository";
import * as auditRepo from "@/repositories/audit.repository";
import { ALL_ROLES, requireOrgRole, SECRET_WRITE_ROLES } from "./rbac.service";

export async function listShares(userId: string, organizationId: string) {
  await requireOrgRole(userId, organizationId, ALL_ROLES);
  return shareRepo.listSharesByOrg(organizationId);
}

export async function createShare(
  userId: string,
  organizationId: string,
  input: {
    label?: string;
    value?: string;
    secretId?: string;
    ttlMinutes: number;
    maxViews?: number;
  },
  ctx: RequestContext,
) {
  await requireOrgRole(userId, organizationId, SECRET_WRITE_ROLES);

  let plaintext = input.value;
  if (!plaintext && input.secretId) {
    const secret = await secretRepo.findSecretByIdInOrg(input.secretId, organizationId);
    if (!secret || secret.status === "REVOKED") {
      throw new AppError("NOT_FOUND", 404, "Source secret not found or revoked.");
    }
    plaintext = decryptSecret({
      ciphertext: secret.ciphertext,
      iv: secret.iv,
      authTag: secret.authTag,
    });
  }

  if (!plaintext) {
    throw new AppError("BAD_REQUEST", 400, "Provide either a secret value or a valid secretId.");
  }

  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const encrypted = encryptSecret(plaintext);
  const expiresAt = new Date(Date.now() + input.ttlMinutes * 60 * 1000);

  const share = await shareRepo.createOneTimeShare({
    organizationId,
    createdById: userId,
    secretId: input.secretId,
    label: input.label,
    tokenHash,
    ...encrypted,
    expiresAt,
    maxViews: input.maxViews ?? 1,
  });

  await auditRepo.recordAudit({
    organizationId,
    actorId: userId,
    action: "SHARE_CREATED",
    targetType: "OneTimeShare",
    targetId: share.id,
    metadata: { label: share.label, expiresAt: share.expiresAt.toISOString(), maxViews: share.maxViews },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    requestId: ctx.requestId,
  });

  return { share, shareToken: rawToken };
}

export async function consumeShare(rawToken: string, ctx: RequestContext) {
  const tokenHash = hashToken(rawToken);
  const result = await shareRepo.consumeShareAtomically(tokenHash);

  if (result.status === "NOT_FOUND") {
    throw new AppError("SHARE_NOT_FOUND", 404, "One-time share link was not found.");
  }

  if (result.status === "EXPIRED") {
    throw new AppError("SHARE_EXPIRED", 410, "This one-time share link has expired.");
  }

  if (result.status === "CONSUMED") {
    throw new AppError(
      "SHARE_BURNED",
      410,
      "This one-time share link has already been viewed and burned.",
    );
  }

  const plaintext = decryptSecret({
    ciphertext: result.share.ciphertext,
    iv: result.share.iv,
    authTag: result.share.authTag,
  });

  await auditRepo.recordAudit({
    organizationId: result.share.organizationId,
    actorId: null,
    action: "SHARE_CONSUMED",
    targetType: "OneTimeShare",
    targetId: result.share.id,
    metadata: { remainingViews: result.remainingViews },
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    requestId: ctx.requestId,
  });

  return {
    id: result.share.id,
    label: result.share.label,
    value: plaintext,
    remainingViews: result.remainingViews,
  };
}
