import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, ok, parseJson } from "@/lib/api";
import { getSessionUser, requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { settingsSchema } from "@/lib/validation";
import { unreadNotificationCount } from "@/server/notifications";
import { getSettingsUser, toPublicUser, updateProfile } from "@/server/users";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return ok({ user: null, unread: 0 });
    const unread = await unreadNotificationCount(new ObjectId(user.id));
    return ok({ user, unread });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("settings", request, user.id), 20, 60 * 60 * 1000);
    const input = await parseJson(request, settingsSchema);
    const updated = await updateProfile(user, input);
    const settings = await getSettingsUser(user);
    return ok({ user: toPublicUser(updated), avatar: settings.avatar });
  } catch (error) {
    return fail(error);
  }
}
