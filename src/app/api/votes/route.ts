import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, ok, parseJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { voteDeleteSchema, voteSchema } from "@/lib/validation";
import { removeVote, setVote } from "@/server/votes";

export const runtime = "nodejs";

export async function PUT(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("vote", request, user.id), 120, 60 * 60 * 1000);
    const input = await parseJson(request, voteSchema);
    const result = await setVote(
      user,
      input.targetType,
      new ObjectId(input.targetId),
      input.value,
    );
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("vote-remove", request, user.id), 120, 60 * 60 * 1000);
    const input = await parseJson(request, voteDeleteSchema);
    const result = await removeVote(
      user,
      input.targetType,
      new ObjectId(input.targetId),
    );
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}
