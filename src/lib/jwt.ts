import { SignJWT, jwtVerify } from "jose";
import { getEnv } from "./env";

export interface AccessTokenPayload {
  sub: string;
  email: string;
}

export interface RefreshTokenPayload {
  sub: string;
  familyId: string;
  jti: string;
}

function encodeSecret(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  const { JWT_ACCESS_SECRET } = getEnv();
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(encodeSecret(JWT_ACCESS_SECRET));
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  const { JWT_ACCESS_SECRET } = getEnv();
  const { payload } = await jwtVerify(token, encodeSecret(JWT_ACCESS_SECRET));
  if (!payload.sub || typeof payload.email !== "string") {
    throw new Error("Invalid access token claims");
  }
  return { sub: payload.sub, email: payload.email };
}

export async function signRefreshToken(payload: RefreshTokenPayload): Promise<string> {
  const { JWT_REFRESH_SECRET } = getEnv();
  return new SignJWT({ familyId: payload.familyId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setJti(payload.jti)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(encodeSecret(JWT_REFRESH_SECRET));
}

export async function verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
  const { JWT_REFRESH_SECRET } = getEnv();
  const { payload } = await jwtVerify(token, encodeSecret(JWT_REFRESH_SECRET));
  if (
    !payload.sub ||
    typeof payload.familyId !== "string" ||
    typeof payload.jti !== "string"
  ) {
    throw new Error("Invalid refresh token claims");
  }
  return {
    sub: payload.sub,
    familyId: payload.familyId,
    jti: payload.jti,
  };
}
