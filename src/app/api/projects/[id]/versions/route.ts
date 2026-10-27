import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, notFound, ok, parseJson } from "@/lib/api";
import { getSessionUser, requireUser } from "@/lib/auth";
import { collections } from "@/lib/db";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { iterationSchema } from "@/lib/validation";
import {
  getProjectDetail,
  getVersionsForProject,
  publishIteration,
} from "@/server/projects";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

function parseId(id: string): ObjectId {
  if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound("Project not found.");
  return new ObjectId(id);
}

export async function GET(_request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    const projectId = parseId(id);
    const { projects } = await collections();
    const project = await projects.findOne({ _id: projectId });
    if (!project) notFound("Project not found.");
    const viewer = await getSessionUser();
    const detail = await getProjectDetail(project.slug, viewer);
    if (!detail) notFound("Project not found.");
    const versions = await getVersionsForProject(projectId);
    return ok({ versions });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest, context: Context) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const projectId = parseId(id);
    enforceRateLimit(rateLimitKey("iteration", request, user.id), 20, 60 * 60 * 1000);
    const input = await parseJson(request, iterationSchema);
    const version = await publishIteration(projectId, user, input);
    revalidatePath("/studio");
    const { projects } = await collections();
    const project = await projects.findOne({ _id: projectId });
    if (project) revalidatePath(`/project/${project.slug}`);
    return ok(
      {
        id: version._id.toHexString(),
        versionLabel: version.versionLabel,
      },
      { status: 201 },
    );
  } catch (error) {
    return fail(error);
  }
}
