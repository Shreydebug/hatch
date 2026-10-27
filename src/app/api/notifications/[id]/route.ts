import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, notFound, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { markNotificationRead } from "@/server/notifications";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound("Notification not found.");
    enforceRateLimit(rateLimitKey("notification-read", request, user.id), 120, 60 * 60 * 1000);
    const marked = await markNotificationRead(new ObjectId(id), new ObjectId(user.id));
    if (!marked) notFound("Notification not found.");
    return ok({ marked: true });
  } catch (error) {
    return fail(error);
  }
}
