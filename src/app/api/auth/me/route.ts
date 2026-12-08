import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { getRequestContext, requireAuthenticatedUser } from "@/lib/http";
import { getCurrentUser } from "@/services/auth.service";

export async function GET(req: NextRequest) {
  const ctx = getRequestContext(req);
  try {
    const auth = await requireAuthenticatedUser(req);
    const data = await getCurrentUser(auth.userId);
    return NextResponse.json(data, {
      status: 200,
      headers: { "x-request-id": ctx.requestId },
    });
  } catch (err) {
    return errorResponse(err, ctx.requestId);
  }
}
