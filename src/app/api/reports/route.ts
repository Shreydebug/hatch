import type { NextRequest } from "next/server";
import { assertSameOrigin, fail, ok, parseJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { reportSchema } from "@/lib/validation";
import { createReport } from "@/server/moderation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("report", request, user.id), 10, 60 * 60 * 1000);
    const input = await parseJson(request, reportSchema);
    const result = await createReport(user, input);
    return ok(result, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
