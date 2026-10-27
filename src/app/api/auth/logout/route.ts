import type { NextRequest } from "next/server";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import {
  destroySessionByToken,
  getCurrentSessionToken,
  SESSION_COOKIE,
} from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const token = await getCurrentSessionToken();
    if (token) await destroySessionByToken(token);
    const response = ok({ signedOut: true });
    response.cookies.set(SESSION_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    return fail(error);
  }
}
