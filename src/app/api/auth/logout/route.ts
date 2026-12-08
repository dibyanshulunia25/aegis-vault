import { NextRequest, NextResponse } from "next/server";
import { clearAuthCookies, REFRESH_COOKIE_NAME } from "@/lib/cookies";
import { errorResponse } from "@/lib/errors";
import { getRequestContext } from "@/lib/http";
import { logoutSession } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  const ctx = getRequestContext(req);
  try {
    const rawRefresh = req.cookies.get(REFRESH_COOKIE_NAME)?.value;
    await logoutSession(rawRefresh, ctx);

    const res = NextResponse.json(
      { success: true },
      { status: 200, headers: { "x-request-id": ctx.requestId } },
    );
    clearAuthCookies(res);
    return res;
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
