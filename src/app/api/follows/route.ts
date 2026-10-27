import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, ok, parseJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { followSchema } from "@/lib/validation";
import { followUser, unfollowUser } from "@/server/follows";

export const runtime = "nodejs";

export async function PUT(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("follow", request, user.id), 60, 60 * 60 * 1000);
    const input = await parseJson(request, followSchema);
    const result = await followUser(user, new ObjectId(input.userId));
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("unfollow", request, user.id), 60, 60 * 60 * 1000);
    const input = await parseJson(request, followSchema);
    const result = await unfollowUser(user, new ObjectId(input.userId));
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}
