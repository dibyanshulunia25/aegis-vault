import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import {
  enforceRateLimit,
  getRequestContext,
  requireAuthenticatedUser,
} from "@/lib/http";
import { secretParamsSchema } from "@/lib/validation";
import { revealSecret } from "@/services/secret.service";

type RouteContext = { params: Promise<{ orgId: string; secretId: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    await enforceRateLimit(`secret:reveal:${auth.userId}`, 30, 60_000);
    const { orgId, secretId } = secretParamsSchema.parse(await context.params);
    const revealed = await revealSecret(auth.userId, orgId, secretId, ctx);
    return NextResponse.json(revealed, {
      status: 200,
      headers: {
        "x-request-id": ctx.requestId,
        "cache-control": "no-store",
      },
    });
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
