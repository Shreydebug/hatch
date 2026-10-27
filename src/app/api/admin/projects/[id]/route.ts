import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, notFound, ok, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { adminProjectActionSchema } from "@/lib/validation";
import { adminProjectAction } from "@/server/moderation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound("Project not found.");
    enforceRateLimit(rateLimitKey("admin-project", request, admin.id), 120, 60 * 60 * 1000);
    const input = await parseJson(request, adminProjectActionSchema);
    await adminProjectAction(new ObjectId(id), admin, input);
    revalidatePath("/admin");
    revalidatePath("/admin/projects");
    revalidatePath("/explore");
    return ok({ updated: true });
  } catch (error) {
    return fail(error);
  }
}
