import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, notFound, ok, parseJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { commentUpdateSchema } from "@/lib/validation";
import { deleteComment, updateComment } from "@/server/comments";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

function parseId(id: string): ObjectId {
  if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound("Comment not found.");
  return new ObjectId(id);
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const commentId = parseId(id);
    enforceRateLimit(rateLimitKey("comment-edit", request, user.id), 60, 60 * 60 * 1000);
    const input = await parseJson(request, commentUpdateSchema);
    const comment = await updateComment(commentId, user, input.body);
    return ok({ comment });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const commentId = parseId(id);
    enforceRateLimit(rateLimitKey("comment-delete", request, user.id), 60, 60 * 60 * 1000);
    await deleteComment(commentId, user);
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
