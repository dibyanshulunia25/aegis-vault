import { NextRequest, NextResponse } from "next/server";
import {
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
} from "@/lib/cookies";
import { AppError, errorResponse } from "@/lib/errors";
import { enforceRateLimit, getRequestContext } from "@/lib/http";
import { refreshSession } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  const ctx = getRequestContext(req);
  try {
    await enforceRateLimit(`auth:refresh:${ctx.ipAddress}`, 30, 60_000);
    const rawRefresh = req.cookies.get(REFRESH_COOKIE_NAME)?.value;
    if (!rawRefresh) {
      throw new AppError("UNAUTHORIZED", 401, "Refresh token cookie missing.");
    }

    const { user, tokens } = await refreshSession(rawRefresh, ctx);
    const res = NextResponse.json(
      { user },
      { status: 200, headers: { "x-request-id": ctx.requestId } },
    );
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    return res;
  } catch (err) {
    const res = errorResponse(err, ctx.requestId);
    if (res.status === 401) {
      clearAuthCookies(res);
    }
    return res;
  }
}
