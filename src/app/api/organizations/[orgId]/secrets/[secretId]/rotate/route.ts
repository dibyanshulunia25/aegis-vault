import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import {
  enforceRateLimit,
  getRequestContext,
  parseBody,
  requireAuthenticatedUser,
} from "@/lib/http";
import { rotateSecretSchema, secretParamsSchema } from "@/lib/validation";
import { rotateSecret } from "@/services/secret.service";

type RouteContext = { params: Promise<{ orgId: string; secretId: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    await enforceRateLimit(`secret:rotate:${auth.userId}`, 20, 60_000);
    const { orgId, secretId } = secretParamsSchema.parse(await context.params);
    const body = await parseBody(req, rotateSecretSchema);
    const secret = await rotateSecret(auth.userId, orgId, secretId, body.value, ctx);
    return NextResponse.json(
      { secret },
      { status: 200, headers: { "x-request-id": ctx.requestId } },
    );
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
