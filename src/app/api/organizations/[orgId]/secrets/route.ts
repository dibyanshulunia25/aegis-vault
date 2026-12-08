import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import {
  getRequestContext,
  parseBody,
  parseQuery,
  requireAuthenticatedUser,
} from "@/lib/http";
import {
  createSecretSchema,
  listSecretsQuerySchema,
  uuidParamSchema,
} from "@/lib/validation";
import { createSecret, listSecrets } from "@/services/secret.service";

type RouteContext = { params: Promise<{ orgId: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const { orgId } = uuidParamSchema.parse(await context.params);
    const query = parseQuery(req, listSecretsQuerySchema);
    const secrets = await listSecrets(auth.userId, orgId, query);
    return NextResponse.json(
      { secrets },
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
    const body = await parseBody(req, createSecretSchema);
    const secret = await createSecret(auth.userId, orgId, body, ctx);
    return NextResponse.json(
      { secret },
      { status: 201, headers: { "x-request-id": ctx.requestId } },
    );
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
