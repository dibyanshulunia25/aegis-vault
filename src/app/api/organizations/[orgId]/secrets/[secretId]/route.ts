import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { getRequestContext, requireAuthenticatedUser } from "@/lib/http";
import { secretParamsSchema } from "@/lib/validation";
import { revokeSecret } from "@/services/secret.service";

type RouteContext = { params: Promise<{ orgId: string; secretId: string }> };

export async function DELETE(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const { orgId, secretId } = secretParamsSchema.parse(await context.params);
    await revokeSecret(auth.userId, orgId, secretId, ctx);
    return NextResponse.json(
      { success: true },
      { status: 200, headers: { "x-request-id": ctx.requestId } },
    );
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
