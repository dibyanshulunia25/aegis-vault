import { NextRequest, NextResponse } from "next/server";
import { setAuthCookies } from "@/lib/cookies";
import { errorResponse } from "@/lib/errors";
import { enforceRateLimit, getRequestContext, parseBody } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { loginUser } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  const ctx = getRequestContext(req);
  try {
    await enforceRateLimit(`auth:login:${ctx.ipAddress}`, 15, 60_000);
    const body = await parseBody(req, loginSchema);
    const { user, organizations, tokens } = await loginUser(body, ctx);

    const res = NextResponse.json(
      { user, organizations },
      { status: 200, headers: { "x-request-id": ctx.requestId } },
    );
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    return res;
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
