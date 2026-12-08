import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { ACCESS_COOKIE_NAME } from "./cookies";
import { AppError } from "./errors";
import { verifyAccessToken } from "./jwt";
import { checkSlidingWindowLimit } from "./rate-limit";

export interface RequestContext {
  requestId: string;
  ipAddress: string;
  userAgent: string;
}

export function getRequestContext(req: NextRequest): RequestContext {
  const requestId = req.headers.get("x-request-id") ?? crypto.randomUUID();
  const forwarded = req.headers.get("x-forwarded-for");
  const ipAddress = forwarded?.split(",")[0]?.trim() || "127.0.0.1";
  const userAgent = req.headers.get("user-agent") ?? "unknown";
  return { requestId, ipAddress, userAgent };
}

export async function parseBody<T extends z.ZodTypeAny>(
  req: NextRequest,
  schema: T,
): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new AppError("INVALID_JSON", 400, "Request body must be valid JSON.");
  }
  return schema.parse(raw);
}

export function parseQuery<T extends z.ZodTypeAny>(
  req: NextRequest,
  schema: T,
): z.infer<T> {
  const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
  return schema.parse(raw);
}

export async function requireAuthenticatedUser(
  req: NextRequest,
): Promise<{ userId: string; email: string }> {
  const token = req.cookies.get(ACCESS_COOKIE_NAME)?.value;
  if (!token) {
    throw new AppError("UNAUTHORIZED", 401, "Authentication required.");
  }

  try {
    const payload = await verifyAccessToken(token);
    return { userId: payload.sub, email: payload.email };
  } catch {
    throw new AppError("UNAUTHORIZED", 401, "Invalid or expired session.");
  }
}

export async function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<void> {
  const result = await checkSlidingWindowLimit({ key, limit, windowMs });
  if (!result.allowed) {
    throw new AppError(
      "RATE_LIMIT_EXCEEDED",
      429,
      `Too many requests. Retry after ${result.retryAfterSeconds} seconds.`,
    );
  }
}
