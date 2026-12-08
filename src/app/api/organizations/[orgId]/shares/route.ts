import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { getRequestContext, parseBody, requireAuthenticatedUser } from "@/lib/http";
import { createShareSchema, uuidParamSchema } from "@/lib/validation";
import { createShare, listShares } from "@/services/share.service";

type RouteContext = { params: Promise<{ orgId: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const { orgId } = uuidParamSchema.parse(await context.params);
    const shares = await listShares(auth.userId, orgId);
    return NextResponse.json(
      { shares },
      { status: 200, headers: { "x-request-id": ctx.requestId } },
    );
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const { orgId } = uuidParamSchema.parse(await context.params);
    const body = await parseBody(req, createShareSchema);
    const result = await createShare(auth.userId, orgId, body, ctx);
    return NextResponse.json(result, {
      status: 201,
      headers: { "x-request-id": ctx.requestId, "cache-control": "no-store" },
    });
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
