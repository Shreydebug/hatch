import type { NextRequest } from "next/server";
import { assertSameOrigin, fail, ok, parseJson } from "@/lib/api";
import {
  createSession,
  registerUser,
  SESSION_COOKIE,
  sessionCookieOptions,
  toSessionUser,
} from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { signupSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    enforceRateLimit(rateLimitKey("signup", request), 6, 60 * 60 * 1000);
    const input = await parseJson(request, signupSchema);
    const user = await registerUser(input);
    const session = await createSession(user._id, {
      userAgent: request.headers.get("user-agent") ?? undefined,
      ip: request.headers.get("x-forwarded-for") ?? undefined,
    });
    const response = ok({ user: toSessionUser(user) }, { status: 201 });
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
