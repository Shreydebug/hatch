import type { NextRequest } from "next/server";
import { assertSameOrigin, fail, ok, parseJson } from "@/lib/api";
import { getCurrentSessionToken, requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { passwordChangeSchema } from "@/lib/validation";
import { changePassword } from "@/server/users";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("password-change", request, user.id), 5, 60 * 60 * 1000);
    const input = await parseJson(request, passwordChangeSchema);
    const token = await getCurrentSessionToken();
    await changePassword(user, input.currentPassword, input.newPassword, token);
    return ok({ changed: true });
  } catch (error) {
    return fail(error);
  }
}
