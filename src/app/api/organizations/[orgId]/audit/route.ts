import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import {
  getRequestContext,
  parseQuery,
  requireAuthenticatedUser,
} from "@/lib/http";
import { auditQuerySchema, uuidParamSchema } from "@/lib/validation";
import { listAuditLogs } from "@/services/audit.service";

type RouteContext = { params: Promise<{ orgId: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const { orgId } = uuidParamSchema.parse(await context.params);
    const query = parseQuery(req, auditQuerySchema);
    const logs = await listAuditLogs(auth.userId, orgId, query.limit, query.cursor);
    return NextResponse.json(
      { logs },
      { status: 200, headers: { "x-request-id": ctx.requestId } },
    );
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
