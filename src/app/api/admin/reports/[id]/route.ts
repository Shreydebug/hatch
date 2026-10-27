import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, notFound, ok, parseJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { adminReportActionSchema } from "@/lib/validation";
import { adminReportAction } from "@/server/moderation";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound("Report not found.");
    enforceRateLimit(rateLimitKey("admin-report", request, admin.id), 120, 60 * 60 * 1000);
    const input = await parseJson(request, adminReportActionSchema);
    await adminReportAction(new ObjectId(id), admin, input);
    revalidatePath("/admin");
    revalidatePath("/admin/reports");
    revalidatePath("/admin/projects");
    return ok({ updated: true });
  } catch (error) {
    return fail(error);
  }
}
