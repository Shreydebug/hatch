import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { notificationsQuerySchema } from "@/lib/validation";
import {
  listNotifications,
  markAllNotificationsRead,
} from "@/server/notifications";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const params = Object.fromEntries(request.nextUrl.searchParams.entries());
    const query = notificationsQuerySchema.parse(params);
    const result = await listNotifications(new ObjectId(user.id), {
      page: query.page,
      unreadOnly: query.unread === "1",
    });
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("notifications-read", request, user.id), 60, 60 * 60 * 1000);
    const count = await markAllNotificationsRead(new ObjectId(user.id));
    return ok({ marked: count });
  } catch (error) {
    return fail(error);
  }
}
