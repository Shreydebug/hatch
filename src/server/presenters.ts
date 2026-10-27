import type { ObjectId } from "mongodb";
import { collections } from "@/lib/db";
import type {
  AssetView,
  AuthorView,
  ProjectAssetDoc,
  ProjectCardView,
  ProjectDoc,
  UserDoc,
} from "@/lib/types";
import { publicAssetUrl } from "@/lib/storage";
import { iso } from "@/lib/format";

export function toAssetView(asset: ProjectAssetDoc | null | undefined): AssetView | null {
  if (!asset) return null;
  return {
    id: asset._id.toHexString(),
    url: publicAssetUrl(asset),
    mimeType: asset.mimeType,
    width: asset.width,
    height: asset.height,
    assetType: asset.assetType,
    alt: asset.alt,
  };
}

export function toAuthorView(
  user: Pick<UserDoc, "_id" | "username" | "displayName" | "avatarUrl" | "bio" | "isSample"> | null | undefined,
): AuthorView {
  if (!user) {
    return {
      id: "000000000000000000000000",
      username: "unknown",
      displayName: "Unknown builder",
      avatarUrl: null,
    };
  }
  return {
    id: user._id.toHexString(),
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl ?? null,
    bio: user.bio,
    isSample: user.isSample,
  };
}

export async function buildProjectCards(
  projects: ProjectDoc[],
  viewerId?: ObjectId | null,
): Promise<ProjectCardView[]> {
  if (!projects.length) return [];
  const { users, assets, versions, votes, bookmarks } = await collections();
  const ownerIds = [...new Set(projects.map((p) => p.ownerId.toHexString()))].map(
    (id) => projects.find((p) => p.ownerId.toHexString() === id)!.ownerId,
  );
  const coverIds = projects
    .map((p) => p.coverAssetId)
    .filter((id): id is ObjectId => Boolean(id));
  const versionIds = projects
    .map((p) => p.currentVersionId)
    .filter((id): id is ObjectId => Boolean(id));
  const projectIds = projects.map((p) => p._id);

  const [ownerDocs, coverDocs, versionDocs, viewerVotes, viewerBookmarks] =
    await Promise.all([
      ownerIds.length ? users.find({ _id: { $in: ownerIds } }).toArray() : [],
      coverIds.length ? assets.find({ _id: { $in: coverIds } }).toArray() : [],
      versionIds.length
        ? versions.find({ _id: { $in: versionIds } }).toArray()
        : [],
      viewerId
        ? votes
            .find({
              userId: viewerId,
              targetType: "project",
              targetId: { $in: projectIds },
            })
            .toArray()
        : [],
      viewerId
        ? bookmarks
            .find({
              userId: viewerId,
              targetType: "project",
              targetId: { $in: projectIds },
            })
            .toArray()
        : [],
    ]);

  const owners = new Map(ownerDocs.map((user) => [user._id.toHexString(), user]));
  const covers = new Map(coverDocs.map((asset) => [asset._id.toHexString(), asset]));
  const versionMap = new Map(
    versionDocs.map((version) => [version._id.toHexString(), version]),
  );
  const voteMap = new Map(
    viewerVotes.map((vote) => [vote.targetId.toHexString(), vote.value]),
  );
  const bookmarkSet = new Set(
    viewerBookmarks.map((bookmark) => bookmark.targetId.toHexString()),
  );

  return projects.map((project) => {
    const cover = project.coverAssetId
      ? covers.get(project.coverAssetId.toHexString())
      : undefined;
    const version = project.currentVersionId
      ? versionMap.get(project.currentVersionId.toHexString())
      : undefined;
    return {
      id: project._id.toHexString(),
      slug: project.slug,
      title: project.title,
      tagline: project.tagline,
      category: project.category,
      technologies: project.technologies,
      stage: project.stage,
      cover: toAssetView(cover ?? null),
      author: toAuthorView(owners.get(project.ownerId.toHexString())),
      voteScore: project.voteScore,
      commentCount: project.commentCount,
      bookmarkCount: project.bookmarkCount,
      versionLabel: version?.versionLabel ?? null,
      versionNumber: project.versionNumber,
      feedbackRequested: project.feedbackRequested,
      previewType: project.previewType,
      isSample: project.isSample,
      publishedAt: iso(project.publishedAt ?? null),
      updatedAt: iso(project.updatedAt) ?? new Date().toISOString(),
      viewerVote: (voteMap.get(project._id.toHexString()) ?? 0) as 1 | -1 | 0,
      viewerBookmarked: bookmarkSet.has(project._id.toHexString()),
    };
  });
}
