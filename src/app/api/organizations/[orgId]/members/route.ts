import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { getRequestContext, parseBody, requireAuthenticatedUser } from "@/lib/http";
import { inviteMemberSchema, uuidParamSchema } from "@/lib/validation";
import { inviteMember, listMembers } from "@/services/organization.service";

type RouteContext = { params: Promise<{ orgId: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const { orgId } = uuidParamSchema.parse(await context.params);
    const members = await listMembers(auth.userId, orgId);
    return NextResponse.json(
      { members },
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
    const body = await parseBody(req, inviteMemberSchema);
    const member = await inviteMember(auth.userId, orgId, body, ctx);
    return NextResponse.json(
      { member },
      { status: 201, headers: { "x-request-id": ctx.requestId } },
    );
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
