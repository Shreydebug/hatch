import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, ok, parseJson } from "@/lib/api";
import { getSessionUser, requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { commentCreateSchema, commentQuerySchema } from "@/lib/validation";
import { createComment, listComments } from "@/server/comments";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const viewer = await getSessionUser();
    const params = Object.fromEntries(request.nextUrl.searchParams.entries());
    const query = commentQuerySchema.parse(params);
    const page = await listComments(
      new ObjectId(query.targetId),
      { sort: query.sort, page: query.page, pageSize: query.pageSize },
      viewer,
    );
    return ok(page);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("comment-create", request, user.id), 30, 60 * 60 * 1000);
    const input = await parseJson(request, commentCreateSchema);
    const comment = await createComment(
      new ObjectId(input.targetId),
      user,
      { body: input.body, parentId: input.parentId ?? null },
    );
    return ok({ comment }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
