import { NextResponse } from "next/server";
import { ZodError, type ZodTypeAny, type z } from "zod";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  headers?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
    headers?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.headers = headers;
  }
}

export type ApiSuccess<T> = { data: T };
export type ApiFailure = {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
    details?: unknown;
  };
};

export function ok<T>(data: T, init?: ResponseInit): NextResponse<ApiSuccess<T>> {
  return NextResponse.json(
    { data },
    {
      ...init,
      headers: {
        "Cache-Control": "no-store",
        ...(init?.headers ?? {}),
      },
    },
  );
}

export function fail(error: unknown): NextResponse<ApiFailure> {
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      {
        status: error.status,
        headers: {
          "Cache-Control": "no-store",
          ...(error.headers ?? {}),
        },
      },
    );
  }

  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "form";
      if (!fields[key]) fields[key] = issue.message;
    }
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Some fields need attention.",
          fields,
        },
      },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    );
  }

  const mongoError = error as { code?: number; keyPattern?: unknown; name?: string };
  if (mongoError?.code === 11000) {
    return NextResponse.json(
      {
        error: {
          code: "CONFLICT",
          message: "That record already exists.",
        },
      },
      { status: 409, headers: { "Cache-Control": "no-store" } },
    );
  }
  if ((error as { code?: string })?.code === "DB_NOT_CONFIGURED") {
    return NextResponse.json(
      {
        error: {
          code: "DB_NOT_CONFIGURED",
          message:
            "The database is not configured. Set MONGODB_URI, or use `npm run dev` for the local development database.",
        },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (
    mongoError?.name === "MongoServerSelectionError" ||
    mongoError?.name === "MongoNetworkError" ||
    mongoError?.name === "MongoTimeoutError"
  ) {
    return NextResponse.json(
      {
        error: {
          code: "DATABASE_UNAVAILABLE",
          message: "The database is temporarily unavailable. Please try again.",
        },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  console.error("[hatch] unhandled API error", error);
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong on our side. Please try again.",
      },
    },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export async function parseJson<S extends ZodTypeAny>(
  request: Request,
  schema: S,
): Promise<z.output<S>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new ApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Send this request as JSON.",
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "The request body is not valid JSON.");
  }
  return schema.parse(body);
}

/**
 * Same-origin check for state-changing requests. Combined with SameSite=Lax
 * cookies this closes the standard CSRF path for browser clients.
 */
export function assertSameOrigin(request: Request): void {
  if (process.env.HATCH_DISABLE_ORIGIN_CHECK === "1") return;
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    throw new ApiError(403, "CSRF_REJECTED", "Cross-site request rejected.");
  }
  if (!origin) return; // Native clients and curl do not send Origin.
  const allowed = new Set<string>();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl).origin);
    } catch {
      // Ignore malformed config; host comparison still applies.
    }
  }
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (host) {
    const proto =
      request.headers.get("x-forwarded-proto") ??
      (process.env.NODE_ENV === "production" ? "https" : "http");
    allowed.add(`${proto}://${host}`);
    allowed.add(`http://${host}`);
    allowed.add(`https://${host}`);
  }
  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    throw new ApiError(403, "CSRF_REJECTED", "Invalid request origin.");
  }
  if (!allowed.has(originUrl.origin)) {
    throw new ApiError(403, "CSRF_REJECTED", "Request origin is not allowed.");
  }
}

export function assertAuthenticated<T>(
  user: T | null | undefined,
): asserts user is T {
  if (!user) {
    throw new ApiError(401, "UNAUTHORIZED", "Sign in to continue.");
  }
}

export function notFound(message = "Not found."): never {
  throw new ApiError(404, "NOT_FOUND", message);
}

export function forbidden(message = "You do not have permission to do that."): never {
  throw new ApiError(403, "FORBIDDEN", message);
}
