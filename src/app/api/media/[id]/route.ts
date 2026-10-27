import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { fail, notFound } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { collections } from "@/lib/db";
import { readLocalAsset, signedAssetUrl } from "@/lib/storage";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound("Asset not found.");
    const assetId = new ObjectId(id);
    const { assets, projects, versions } = await collections();
    const asset = await assets.findOne({ _id: assetId });
    if (!asset) notFound("Asset not found.");

    const viewer = await getSessionUser();
    const isOwner = viewer ? asset.ownerId.equals(new ObjectId(viewer.id)) : false;
    const isAdmin = viewer?.role === "admin";

    const isPublicProject = (project: {
      status: string;
      moderationStatus: string;
      visibility: string;
    }) =>
      project.status === "published" &&
      project.moderationStatus === "visible" &&
      (project.visibility === "public" || project.visibility === "unlisted");

    let publicProject = false;
    if (asset.projectId) {
      const project = await projects.findOne({ _id: asset.projectId });
      publicProject = Boolean(project && isPublicProject(project));
    }

    // A published iteration keeps immutable asset references even after the
    // asset is detached from the project's current state. Those snapshots must
    // remain viewable wherever the project itself is viewable.
    if (!publicProject) {
      const version = await versions.findOne(
        {
          $or: [
            { "assetSnapshot.id": assetId },
            { "coverSnapshot.id": assetId },
          ],
        },
        { projection: { projectId: 1 } },
      );
      if (version) {
        const project = await projects.findOne({ _id: version.projectId });
        publicProject = Boolean(project && isPublicProject(project));
      }
    }
    if (!publicProject && !isOwner && !isAdmin) {
      notFound("Asset not found.");
    }

    if (asset.storageDriver === "s3") {
      const url = await signedAssetUrl(asset);
      return Response.redirect(url, 302);
    }

    const buffer = await readLocalAsset(asset);
    const headers = new Headers({
      "Content-Type": asset.mimeType,
      "Content-Length": String(buffer.length),
      "Cache-Control": publicProject
        ? "public, max-age=31536000, immutable"
        : "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    });
    return new Response(new Uint8Array(buffer), { status: 200, headers });
  } catch (error) {
    return fail(error);
  }
}
