import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { getRequestContext, parseBody, requireAuthenticatedUser } from "@/lib/http";
import { createOrgSchema } from "@/lib/validation";
import { createOrganization, listOrganizations } from "@/services/organization.service";

export async function GET(req: NextRequest) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const organizations = await listOrganizations(auth.userId);
    return NextResponse.json(
      { organizations },
      { status: 200, headers: { "x-request-id": ctx.requestId } },
    );
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}

export async function POST(req: NextRequest) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const body = await parseBody(req, createOrgSchema);
    const organization = await createOrganization(auth.userId, body.name, ctx);
    return NextResponse.json(
      { organization },
      { status: 201, headers: { "x-request-id": ctx.requestId } },
    );
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
