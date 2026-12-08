import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { enforceRateLimit, getRequestContext } from "@/lib/http";
import { shareTokenParamSchema } from "@/lib/validation";
import { consumeShare } from "@/services/share.service";

type RouteContext = { params: Promise<{ token: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    await enforceRateLimit(`share:consume:${ctx.ipAddress}`, 20, 60_000);
    const { token } = shareTokenParamSchema.parse(await context.params);
    const data = await consumeShare(token, ctx);
    return NextResponse.json(data, {
      status: 200,
      headers: { "x-request-id": ctx.requestId, "cache-control": "no-store" },
    });
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
