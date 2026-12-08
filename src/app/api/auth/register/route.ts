import { NextRequest, NextResponse } from "next/server";
import { setAuthCookies } from "@/lib/cookies";
import { errorResponse } from "@/lib/errors";
import { enforceRateLimit, getRequestContext, parseBody } from "@/lib/http";
import { registerSchema } from "@/lib/validation";
import { registerUser } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  const ctx = getRequestContext(req);
  try {
    await enforceRateLimit(`auth:register:${ctx.ipAddress}`, 10, 60_000);
    const body = await parseBody(req, registerSchema);
    const { user, organization, tokens } = await registerUser(body, ctx);

    const res = NextResponse.json(
      { user, organization },
      { status: 201, headers: { "x-request-id": ctx.requestId } },
    );
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    return res;
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
