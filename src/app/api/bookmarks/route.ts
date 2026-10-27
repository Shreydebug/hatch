import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, ok, parseJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { bookmarkSchema, paginationQuerySchema } from "@/lib/validation";
import {
  getSavedProjects,
  removeBookmark,
  setBookmark,
} from "@/server/bookmarks";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const params = Object.fromEntries(request.nextUrl.searchParams.entries());
    const { page } = paginationQuerySchema.parse(params);
    const result = await getSavedProjects(new ObjectId(user.id), page);
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("bookmark", request, user.id), 120, 60 * 60 * 1000);
    const input = await parseJson(request, bookmarkSchema);
    const result = await setBookmark(user, new ObjectId(input.targetId));
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("bookmark-remove", request, user.id), 120, 60 * 60 * 1000);
    const input = await parseJson(request, bookmarkSchema);
    const result = await removeBookmark(user, new ObjectId(input.targetId));
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}
