import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { logError } from "./logger";

export interface ErrorEnvelope {
  code: string;
  message: string;
  requestId: string;
}

export class AppError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

export function errorResponse(err: unknown, requestId: string): NextResponse<ErrorEnvelope> {
  if (err instanceof AppError) {
    return NextResponse.json(
      { code: err.code, message: err.message, requestId },
      { status: err.status, headers: { "x-request-id": requestId } },
    );
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    const field = firstIssue?.path.length ? `${firstIssue.path.join(".")}: ` : "";
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: `${field}${firstIssue?.message ?? "Invalid request payload"}`,
        requestId,
      },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }

  // Handle Prisma unique constraint violation without leaking schema or SQL details
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  ) {
    return NextResponse.json(
      {
        code: "CONFLICT",
        message: "A resource with this identifier already exists.",
        requestId,
      },
      { status: 409, headers: { "x-request-id": requestId } },
    );
  }

  logError("Unhandled internal error", {
    requestId,
    errorName: err instanceof Error ? err.name : "UnknownError",
    errorMessage: err instanceof Error ? err.message : String(err),
  });

  return NextResponse.json(
    {
      code: "INTERNAL_ERROR",
      message: "An unexpected internal error occurred.",
      requestId,
    },
    { status: 500, headers: { "x-request-id": requestId } },
  );
}
