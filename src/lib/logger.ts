const REDACTED_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "accesstoken",
  "refreshtoken",
  "secret",
  "value",
  "ciphertext",
  "cookie",
  "authorization",
]);

function redactObject(input: unknown): unknown {
  if (input === null || typeof input !== "object") return input;
  if (Array.isArray(input)) return input.map(redactObject);

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(k.toLowerCase())) {
      out[k] = "[REDACTED]";
    } else if (typeof v === "object" && v !== null) {
      out[k] = redactObject(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function logInfo(message: string, meta?: Record<string, unknown>): void {
  if (process.env.NODE_ENV === "test") return;
  const entry = {
    level: "info",
    timestamp: new Date().toISOString(),
    message,
    ...(meta ? (redactObject(meta) as Record<string, unknown>) : {}),
  };
  console.info(JSON.stringify(entry));
}

export function logError(message: string, meta?: Record<string, unknown>): void {
  if (process.env.NODE_ENV === "test") return;
  const entry = {
    level: "error",
    timestamp: new Date().toISOString(),
    message,
    ...(meta ? (redactObject(meta) as Record<string, unknown>) : {}),
  };
  console.error(JSON.stringify(entry));
}
