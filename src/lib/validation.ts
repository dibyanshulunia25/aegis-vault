import { z } from "zod";

export const uuidParamSchema = z.object({
  orgId: z.string().uuid("Invalid organization ID"),
});

export const secretParamsSchema = z.object({
  orgId: z.string().uuid("Invalid organization ID"),
  secretId: z.string().uuid("Invalid secret ID"),
});

export const memberParamsSchema = z.object({
  orgId: z.string().uuid("Invalid organization ID"),
  memberId: z.string().uuid("Invalid member ID"),
});

export const shareTokenParamSchema = z.object({
  token: z.string().min(16, "Invalid share token").max(256),
});

export const registerSchema = z.object({
  email: z.string().email().max(254),
  name: z.string().trim().min(2).max(80),
  password: z.string().min(12, "Password must be at least 12 characters").max(128),
  organizationName: z.string().trim().min(2).max(80),
});

export const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

export const createOrgSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export const inviteMemberSchema = z.object({
  email: z.string().email().max(254),
  role: z.enum(["OWNER", "ADMIN", "MEMBER", "AUDITOR"]),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(["OWNER", "ADMIN", "MEMBER", "AUDITOR"]),
});

export const createSecretSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[A-Z0-9_.-]+$/i, "Secret name may only contain letters, numbers, _, ., and -"),
  description: z.string().trim().max(300).optional(),
  environment: z.enum(["production", "staging", "development"]).default("production"),
  value: z.string().min(1, "Secret value is required").max(16384),
});

export const rotateSecretSchema = z.object({
  value: z.string().min(1, "New secret value is required").max(16384),
});

export const listSecretsQuerySchema = z.object({
  environment: z.enum(["production", "staging", "development"]).optional(),
  status: z.enum(["ACTIVE", "ROTATED", "REVOKED"]).optional(),
});

export const createShareSchema = z
  .object({
    label: z.string().trim().max(120).optional(),
    value: z.string().min(1).max(16384).optional(),
    secretId: z.string().uuid().optional(),
    ttlMinutes: z.coerce.number().int().min(1).max(10080).default(60),
    maxViews: z.coerce.number().int().min(1).max(5).default(1),
  })
  .refine((d) => Boolean(d.value || d.secretId), {
    message: "Either value or secretId must be provided",
  });

export const auditQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().uuid().optional(),
});
