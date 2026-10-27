import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, notFound, ok, parseJson } from "@/lib/api";
import { getSessionUser, requireUser } from "@/lib/auth";
import { collections } from "@/lib/db";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { projectUpdateSchema } from "@/lib/validation";
import {
  deleteProject,
  getProjectDetail,
  updateProject,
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
    return ok(detail);
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const projectId = parseId(id);
    enforceRateLimit(rateLimitKey("project-update", request, user.id), 60, 60 * 60 * 1000);
    const input = await parseJson(request, projectUpdateSchema);
    const project = await updateProject(projectId, input, user);
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/studio");
    revalidatePath(`/project/${project.slug}`);
    return ok({
      id: project._id.toHexString(),
      slug: project.slug,
      status: project.status,
      updatedAt: project.updatedAt.toISOString(),
    });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const projectId = parseId(id);
    enforceRateLimit(rateLimitKey("project-delete", request, user.id), 20, 60 * 60 * 1000);
    await deleteProject(projectId, user);
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/studio");
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
