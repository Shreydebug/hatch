import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { assertSameOrigin, fail, notFound, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { deleteUnattachedAsset } from "@/lib/storage";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, context: Context) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound("Upload not found.");
    enforceRateLimit(rateLimitKey("upload-delete", request, user.id), 60, 60 * 60 * 1000);
    await deleteUnattachedAsset(new ObjectId(id), new ObjectId(user.id));
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
