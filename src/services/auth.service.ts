import crypto from "node:crypto";
import argon2 from "argon2";
import { AppError } from "@/lib/errors";
import { hashToken } from "@/lib/crypto";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "@/lib/jwt";
import type { RequestContext } from "@/lib/http";
import * as authRepo from "@/repositories/auth.repository";
import * as orgRepo from "@/repositories/organization.repository";
import * as auditRepo from "@/repositories/audit.repository";

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "org"}-${suffix}`;
}

async function issueSessionTokens(userId: string, email: string, familyId?: string) {
  const tokenFamilyId = familyId ?? crypto.randomUUID();
  const jti = crypto.randomUUID();

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken({ sub: userId, email }),
    signRefreshToken({ sub: userId, familyId: tokenFamilyId, jti }),
  ]);

  await authRepo.createRefreshToken({
    id: jti,
    userId,
    tokenHash: hashToken(refreshToken),
    familyId: tokenFamilyId,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });

  return { accessToken, refreshToken };
}

export async function registerUser(
  input: {
    email: string;
    name: string;
    password: string;
    organizationName: string;
  },
  ctx: RequestContext,
) {
  const existing = await authRepo.findUserByEmail(input.email);
  if (existing) {
    throw new AppError("EMAIL_EXISTS", 409, "An account with this email already exists.");
  }

  const passwordHash = await argon2.hash(input.password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });

  const { user, organization } = await authRepo.createUserWithDefaultOrg({
    email: input.email,
    name: input.name,
    passwordHash,
    organizationName: input.organizationName,
    organizationSlug: toSlug(input.organizationName),
    requestId: ctx.requestId,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  const tokens = await issueSessionTokens(user.id, user.email);
  return { user, organization, tokens };
}

export async function loginUser(
  input: { email: string; password: string },
  ctx: RequestContext,
) {
  const user = await authRepo.findUserByEmail(input.email);
  if (!user) {
    throw new AppError("INVALID_CREDENTIALS", 401, "Invalid email or password.");
  }

  const valid = await argon2.verify(user.passwordHash, input.password);
  if (!valid) {
    throw new AppError("INVALID_CREDENTIALS", 401, "Invalid email or password.");
  }

  const memberships = await orgRepo.listUserOrganizations(user.id);
  const primaryOrgId = memberships[0]?.organization.id;
  if (primaryOrgId) {
    await auditRepo.recordAudit({
      organizationId: primaryOrgId,
      actorId: user.id,
      action: "AUTH_LOGIN",
      targetType: "User",
      targetId: user.id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
      requestId: ctx.requestId,
    });
  }

  const tokens = await issueSessionTokens(user.id, user.email);
  return {
    user: { id: user.id, email: user.email, name: user.name },
    organizations: memberships.map((m) => ({
      ...m.organization,
      role: m.role,
    })),
    tokens,
  };
}

export async function refreshSession(rawRefreshToken: string, ctx: RequestContext) {
  let claims;
  try {
    claims = await verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError("UNAUTHORIZED", 401, "Invalid or expired refresh token.");
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await authRepo.findRefreshTokenByHash(tokenHash);

  if (!stored || stored.expiresAt <= new Date()) {
    throw new AppError("UNAUTHORIZED", 401, "Refresh session not found or expired.");
  }

  // Reuse detection: if a previously rotated/revoked token is presented again, revoke the whole family
  if (stored.revokedAt !== null) {
    await authRepo.revokeTokenFamily(stored.familyId);
    throw new AppError(
      "TOKEN_REUSE_DETECTED",
      401,
      "Refresh token reuse detected. Session family revoked.",
    );
  }

  await authRepo.revokeRefreshToken(stored.id);
  const tokens = await issueSessionTokens(stored.user.id, stored.user.email, stored.familyId);

  const memberships = await orgRepo.listUserOrganizations(stored.user.id);
  const primaryOrgId = memberships[0]?.organization.id;
  if (primaryOrgId) {
    await auditRepo.recordAudit({
      organizationId: primaryOrgId,
      actorId: stored.user.id,
      action: "AUTH_REFRESH",
      targetType: "User",
      targetId: stored.user.id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
      requestId: ctx.requestId,
    });
  }

  return { user: stored.user, tokens };
}

export async function logoutSession(rawRefreshToken: string | undefined, ctx: RequestContext) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  const stored = await authRepo.findRefreshTokenByHash(tokenHash);
  if (!stored) return;

  await authRepo.revokeTokenFamily(stored.familyId);
  const memberships = await orgRepo.listUserOrganizations(stored.userId);
  const primaryOrgId = memberships[0]?.organization.id;
  if (primaryOrgId) {
    await auditRepo.recordAudit({
      organizationId: primaryOrgId,
      actorId: stored.userId,
      action: "AUTH_LOGOUT",
      targetType: "User",
      targetId: stored.userId,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
      requestId: ctx.requestId,
    });
  }
}

export async function getCurrentUser(userId: string) {
  const user = await authRepo.findUserById(userId);
  if (!user) {
    throw new AppError("UNAUTHORIZED", 401, "User account not found.");
  }
  const memberships = await orgRepo.listUserOrganizations(userId);
  return {
    user,
    organizations: memberships.map((m) => ({
      ...m.organization,
      role: m.role,
    })),
  };
}
