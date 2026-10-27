import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, notFound, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { setCommentHelpful } from "@/server/comments";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

function parseId(id: string): ObjectId {
  if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound("Comment not found.");
  return new ObjectId(id);
}

async function handle(request: NextRequest, context: Context, helpful: boolean) {
  assertSameOrigin(request);
  const user = await requireUser();
  const { id } = await context.params;
  enforceRateLimit(rateLimitKey("comment-helpful", request, user.id), 120, 60 * 60 * 1000);
  const result = await setCommentHelpful(parseId(id), user, helpful);
  return ok(result);
}

export async function PUT(request: NextRequest, context: Context) {
  try {
    return await handle(request, context, true);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    return await handle(request, context, false);
  } catch (error) {
    return fail(error);
  }
}
