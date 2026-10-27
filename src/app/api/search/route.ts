import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { searchQuerySchema } from "@/lib/validation";
import { globalSearch } from "@/server/search";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    enforceRateLimit(rateLimitKey("search", request), 120, 60 * 1000);
    const params = Object.fromEntries(request.nextUrl.searchParams.entries());
    const { q } = searchQuerySchema.parse(params);
    const viewer = await getSessionUser();
    const results = await globalSearch(q, viewer);
    return ok(results);
  } catch (error) {
    return fail(error);
  }
}
