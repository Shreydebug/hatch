import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, fail, ok, parseJson } from "@/lib/api";
import {
  authenticateUser,
  createSession,
  SESSION_COOKIE,
  sessionCookieOptions,
  toSessionUser,
} from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    enforceRateLimit(rateLimitKey("login", request), 20, 15 * 60 * 1000);
    const input = await parseJson(request, loginSchema);
    enforceRateLimit(
      rateLimitKey("login-account", request, input.identifier.toLowerCase()),
      8,
      15 * 60 * 1000,
    );
    const user = await authenticateUser(input.identifier, input.password);
    if (!user) {
      throw new ApiError(
        401,
        "INVALID_CREDENTIALS",
        "That email or password is not correct.",
      );
    }
    const session = await createSession(user._id, {
      userAgent: request.headers.get("user-agent") ?? undefined,
      ip: request.headers.get("x-forwarded-for") ?? undefined,
    });
    const response = ok({ user: toSessionUser(user) });
    response.cookies.set(
      SESSION_COOKIE,
      session.token,
      sessionCookieOptions(session.expiresAt),
    );
    return response;
  } catch (error) {
    return fail(error);
  }
}
