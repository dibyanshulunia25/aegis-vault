import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { getRequestContext, parseBody, requireAuthenticatedUser } from "@/lib/http";
import { memberParamsSchema, updateMemberRoleSchema } from "@/lib/validation";
import { removeMember, updateMemberRole } from "@/services/organization.service";

type RouteContext = { params: Promise<{ orgId: string; memberId: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const { orgId, memberId } = memberParamsSchema.parse(await context.params);
    const body = await parseBody(req, updateMemberRoleSchema);
    const member = await updateMemberRole(auth.userId, orgId, memberId, body.role, ctx);
    return NextResponse.json(
      { member },
      { status: 200, headers: { "x-request-id": ctx.requestId } },
    );
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const { orgId, memberId } = memberParamsSchema.parse(await context.params);
    await removeMember(auth.userId, orgId, memberId, ctx);
    return NextResponse.json(
      { success: true },
      { status: 200, headers: { "x-request-id": ctx.requestId } },
    );
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
