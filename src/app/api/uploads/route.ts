import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { ApiError, assertSameOrigin, fail, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { collections } from "@/lib/db";
import { enforceRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { LIMITS } from "@/lib/constants";
import { processUpload, type UploadKind } from "@/lib/storage";
import { toAssetView } from "@/server/presenters";

export const runtime = "nodejs";
export const maxDuration = 60;

const KINDS = new Set<UploadKind>(["cover", "screenshot", "video", "avatar"]);

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    enforceRateLimit(rateLimitKey("upload", request, user.id), LIMITS.uploadsPerHour, 60 * 60 * 1000);
    const { assets } = await collections();
    const recent = await assets.countDocuments({
      ownerId: new ObjectId(user.id),
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
    });
    if (recent >= LIMITS.uploadsPerHour) {
      throw new ApiError(
        429,
        "UPLOAD_QUOTA",
        "You have reached the hourly upload limit. Try again later.",
      );
    }
    const form = await request.formData();
    const kind = String(form.get("kind") ?? "");
    if (!KINDS.has(kind as UploadKind)) {
      throw new ApiError(422, "INVALID_KIND", "Choose a valid asset type.");
    }
    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new ApiError(422, "NO_FILE", "Choose a file to upload.");
    }
    const asset = await processUpload(file, kind as UploadKind, new ObjectId(user.id));
    return ok({ asset: toAssetView(asset) }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
