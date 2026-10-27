import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin, fail, ok, parseJson } from "@/lib/api";
import { getSessionUser, requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { feedQuerySchema, projectCreateSchema } from "@/lib/validation";
import { createProject, listFeed } from "@/server/projects";
import type { FeedQuery } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const viewer = await getSessionUser();
    const params = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = feedQuerySchema.parse(params);
    const query: FeedQuery = {
      mode: parsed.mode as FeedQuery["mode"],
      page: parsed.page,
      q: parsed.q,
      category: parsed.category,
      technology: parsed.technology,
      stage: parsed.stage,
      feedbackOnly: parsed.feedback === "1",
      sort: parsed.sort,
      topic: parsed.topic,
      username: parsed.username,
      updatedWithinDays: parsed.updatedWithinDays,
      view: parsed.view,
    };
    const feed = await listFeed(query, viewer);
    return ok(feed);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("project-create", request, user.id), 12, 60 * 60 * 1000);
    const input = await parseJson(request, projectCreateSchema);
    const { project, versionId } = await createProject(input, user);
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/studio");
    return ok(
      {
        id: project._id.toHexString(),
        slug: project.slug,
        status: project.status,
        versionId: versionId?.toHexString() ?? null,
      },
      { status: 201 },
    );
  } catch (error) {
    return fail(error);
  }
}
