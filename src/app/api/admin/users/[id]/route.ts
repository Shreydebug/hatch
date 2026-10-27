import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, notFound, ok, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { adminUserActionSchema } from "@/lib/validation";
import { adminUserAction } from "@/server/moderation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound("User not found.");
    enforceRateLimit(rateLimitKey("admin-user", request, admin.id), 120, 60 * 60 * 1000);
    const input = await parseJson(request, adminUserActionSchema);
    await adminUserAction(new ObjectId(id), admin, input);
    revalidatePath("/admin");
    revalidatePath("/admin/users");
    return ok({ updated: true });
  } catch (error) {
    return fail(error);
  }
}
