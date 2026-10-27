import { ObjectId, type Filter, type Sort } from "mongodb";
import { ApiError, notFound } from "@/lib/api";
import { collections } from "@/lib/db";
import { CATEGORIES, PAGE_SIZE, type Category } from "@/lib/constants";
import { iso } from "@/lib/format";
import { rankProjects } from "@/lib/rank";
import { uniqueProjectSlug } from "@/lib/slug";
import {
  attachAssetsToProject,
  publicAssetUrl,
  validateAssetsForProject,
} from "@/lib/storage";
import type {
  AssetView,
  FeedQuery,
  FeedResult,
  ProjectAssetDoc,
  ProjectCardView,
  ProjectDetailView,
  ProjectDoc,
  ProjectEditView,
  ProjectVersionDoc,
  SessionUser,
  StudioProjectView,
  TopicDoc,
  TopicView,
  VersionView,
} from "@/lib/types";
import type { ProjectCreateInput, ProjectUpdateInput } from "@/lib/validation";
import { buildProjectCards, toAssetView, toAuthorView } from "./presenters";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toLowerTags(tags: string[]): string[] {
  return [...new Set(tags.map((tag) => tag.trim().toLowerCase()))];
}

function publicProjectFilter(): Filter<ProjectDoc> {
  return {
    status: "published",
    visibility: "public",
    moderationStatus: "visible",
  };
}

async function resolveTopic(slug: string): Promise<TopicDoc | null> {
  const { topics } = await collections();
  return topics.findOne({ slug });
}

async function findMatchingOwnerIds(q: string): Promise<ObjectId[]> {
  const { users } = await collections();
  const regex = new RegExp(escapeRegex(q.slice(0, 60)), "i");
  const docs = await users
    .find(
      { $or: [{ username: regex }, { displayName: regex }], status: "active" },
      { projection: { _id: 1 }, limit: 12 },
    )
    .toArray();
  return docs.map((user) => user._id);
}

export async function listFeed(
  query: FeedQuery,
  viewer?: SessionUser | null,
): Promise<FeedResult> {
  const {
    projects: projectCollection,
    users,
    follows,
    votes,
  } = await collections();

  const page = Math.max(1, Math.min(100, query.page || 1));
  const filters: Filter<ProjectDoc>[] = [publicProjectFilter()];

  if (query.category) filters.push({ category: query.category });
  if (query.technology) {
    filters.push({ technologiesLower: query.technology.trim().toLowerCase() });
  }
  if (query.stage) filters.push({ stage: query.stage });
  if (query.feedbackOnly) filters.push({ feedbackRequested: true });
  if (query.updatedWithinDays) {
    filters.push({
      updatedAt: {
        $gte: new Date(Date.now() - query.updatedWithinDays * 86_400_000),
      },
    });
  }
  if (query.username) {
    const { users: userCollection } = await collections();
    const owner = await userCollection.findOne(
      { usernameLower: query.username.toLowerCase() },
      { projection: { _id: 1 } },
    );
    if (!owner) {
      return {
        projects: [],
        total: 0,
        page,
        pageSize: PAGE_SIZE,
        hasMore: false,
        mode: query.mode,
      };
    }
    filters.push({ ownerId: owner._id });
  }

  let topic: TopicDoc | null = null;
  if (query.topic) {
    topic = await resolveTopic(query.topic);
    if (!topic) {
      return {
        projects: [],
        total: 0,
        page,
        pageSize: PAGE_SIZE,
        hasMore: false,
        mode: query.mode,
      };
    }
    const topicOr: Filter<ProjectDoc>[] = [];
    if (topic.category) topicOr.push({ category: topic.category });
    if (topic.technologies.length) {
      topicOr.push({ technologiesLower: { $in: toLowerTags(topic.technologies) } });
    }
    if (topicOr.length) filters.push({ $or: topicOr });
  }

  const cleanQuery = (query.q ?? "").replace(/["\\]/g, " ").trim();
  if (cleanQuery) {
    const ownerIds = await findMatchingOwnerIds(cleanQuery);
    const searchOr: Filter<ProjectDoc>[] = [{ $text: { $search: cleanQuery } }];
    if (ownerIds.length) searchOr.push({ ownerId: { $in: ownerIds } });
    filters.push({ $or: searchOr });
  }

  let followingIds: string[] = [];
  if (query.mode === "following" || (query.mode === "for-you" && viewer)) {
    if (!viewer) {
      return {
        projects: [],
        total: 0,
        page,
        pageSize: PAGE_SIZE,
        hasMore: false,
        mode: query.mode,
      };
    }
    const followDocs = await follows
      .find({ followerId: new ObjectId(viewer.id) }, { projection: { followingId: 1 } })
      .toArray();
    followingIds = followDocs.map((follow) => follow.followingId.toHexString());
    if (query.mode === "following") {
      if (!followingIds.length) {
        return {
          projects: [],
          total: 0,
          page,
          pageSize: PAGE_SIZE,
          hasMore: false,
          mode: query.mode,
        };
      }
      filters.push({
        ownerId: { $in: followingIds.map((id) => new ObjectId(id)) },
      });
    }
  }

  if (query.mode === "feedback") filters.push({ feedbackRequested: true });
  if (query.mode === "shipped") filters.push({ stage: "shipped" });

  const filter: Filter<ProjectDoc> =
    filters.length === 1 ? filters[0]! : { $and: filters };

  const total = await projectCollection.countDocuments(filter);

  let explicitSort = query.sort;
  if (explicitSort === "relevance" && !cleanQuery) explicitSort = undefined;
  const wantsRanked =
    !explicitSort &&
    (query.mode === "trending" ||
      query.mode === "for-you" ||
      query.mode === "feedback" ||
      query.mode === "shipped");
  const useRanking = explicitSort === "trending" || wantsRanked;

  if (useRanking) {
    const candidates = await projectCollection
      .find(filter)
      .sort({ publishedAt: -1, _id: -1 })
      .limit(240)
      .toArray();
    const ids = candidates.map((project) => project._id);
    const recentVotes =
      ids.length > 0
        ? await votes
            .aggregate<{ _id: ObjectId; total: number }>([
              {
                $match: {
                  targetType: "project",
                  targetId: { $in: ids },
                  value: 1,
                  createdAt: { $gte: new Date(Date.now() - 7 * 86_400_000) },
                },
              },
              { $group: { _id: "$targetId", total: { $sum: 1 } } },
            ])
            .toArray()
        : [];
    const recentVoteMap = new Map(
      recentVotes.map((entry) => [entry._id.toHexString(), entry.total]),
    );

    let viewerInterests: string[] = [];
    if (viewer && query.mode === "for-you") {
      const viewerDoc = await users.findOne(
        { _id: new ObjectId(viewer.id) },
        { projection: { interests: 1, skills: 1 } },
      );
      viewerInterests = [
        ...(viewerDoc?.interests ?? []),
        ...(viewerDoc?.skills ?? []),
      ];
    }

    const ranked = rankProjects(candidates, {
      now: new Date(),
      viewer: query.mode === "for-you" ? viewer : null,
      viewerInterests,
      followingIds:
        query.mode === "for-you" ? new Set(followingIds) : undefined,
      recentVotes: recentVoteMap,
    });
    const start = (page - 1) * PAGE_SIZE;
    const paged = ranked.slice(start, start + PAGE_SIZE);
    const cards = await buildProjectCards(paged, viewer ? new ObjectId(viewer.id) : null);
    return {
      projects: cards,
      total,
      page,
      pageSize: PAGE_SIZE,
      hasMore: start + PAGE_SIZE < total,
      mode: query.mode,
    };
  }

  let sort: Sort = { publishedAt: -1, _id: -1 };
  if (explicitSort === "fresh" || query.mode === "fresh") {
    sort = { publishedAt: -1, _id: -1 };
  } else if (explicitSort === "updated") {
    sort = { updatedAt: -1, _id: -1 };
  } else if (explicitSort === "top") {
    sort = { voteScore: -1, publishedAt: -1 };
  } else if (explicitSort === "relevance" && cleanQuery) {
    sort = { score: { $meta: "textScore" }, publishedAt: -1 } as Sort;
  } else if (query.mode === "following") {
    sort = { publishedAt: -1, _id: -1 };
  }

  const projection =
    explicitSort === "relevance" && cleanQuery
      ? ({ score: { $meta: "textScore" } } as Record<string, unknown>)
      : undefined;

  const docs = await projectCollection
    .find(filter, projection ? { projection } : undefined)
    .sort(sort)
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .toArray();

  const cards = await buildProjectCards(docs, viewer ? new ObjectId(viewer.id) : null);
  return {
    projects: cards,
    total,
    page,
    pageSize: PAGE_SIZE,
    hasMore: page * PAGE_SIZE < total,
    mode: query.mode,
  };
}

export async function getFeaturedProject(
  viewer?: SessionUser | null,
): Promise<ProjectCardView | null> {
  const feed = await listFeed(
    { mode: "trending", page: 1, sort: "trending" },
    viewer,
  );
  return feed.projects[0] ?? null;
}

export async function getHomeStats(): Promise<{
  projects: number;
  builders: number;
  feedbackResolved: number;
  topics: number;
}> {
  const { projects, users, topics } = await collections();
  const [projectCount, builderCount, feedbackAgg, topicCount] = await Promise.all([
    projects.countDocuments(publicProjectFilter()),
    users.countDocuments({ status: "active" }),
    projects
      .aggregate<{ _id: null; resolved: number }>([
        { $match: publicProjectFilter() },
        { $group: { _id: null, resolved: { $sum: "$resolvedCount" } } },
      ])
      .toArray(),
    topics.countDocuments(),
  ]);
  return {
    projects: projectCount,
    builders: builderCount,
    feedbackResolved: feedbackAgg[0]?.resolved ?? 0,
    topics: topicCount,
  };
}

export async function getProjectDetail(
  slug: string,
  viewer?: SessionUser | null,
): Promise<ProjectDetailView | null> {
  const { projects, assets, users, follows, versions } = await collections();
  const project = await projects.findOne({ slug });
  if (!project || project.status === "deleted") return null;

  const viewerId = viewer ? new ObjectId(viewer.id) : null;
  const isOwner = viewerId ? project.ownerId.equals(viewerId) : false;
  const isAdmin = viewer?.role === "admin";
  if (project.status === "draft" && !isOwner && !isAdmin) return null;
  if (project.moderationStatus === "hidden" && !isOwner && !isAdmin) return null;
  if (project.visibility === "unlisted" && !isOwner && !isAdmin && project.status !== "published") {
    return null;
  }

  const cardList = await buildProjectCards([project], viewerId);
  const card = cardList[0]!;
  const authorDoc = await users.findOne({ _id: project.ownerId });
  const galleryIds = project.assetIds;
  const galleryDocs = galleryIds.length
    ? await assets.find({ _id: { $in: galleryIds } }).toArray()
    : [];
  const galleryMap = new Map(
    galleryDocs.map((asset) => [asset._id.toHexString(), asset]),
  );
  const gallery = galleryIds
    .map((id) => galleryMap.get(id.toHexString()))
    .filter((asset): asset is ProjectAssetDoc => Boolean(asset))
    .map((asset) => toAssetView(asset)!);
  const currentVersion = project.currentVersionId
    ? await versions.findOne({ _id: project.currentVersionId })
    : null;
  const viewerFollowing = viewerId
    ? Boolean(
        await follows.findOne({
          followerId: viewerId,
          followingId: project.ownerId,
        }),
      )
    : false;

  return {
    ...card,
    description: project.description,
    assets: gallery,
    demoUrl: project.demoUrl,
    repositoryUrl: project.repositoryUrl,
    docsUrl: project.docsUrl,
    resources: project.resources ?? [],
    feedbackPrompt: project.feedbackPrompt,
    status: project.status,
    visibility: project.visibility,
    moderationStatus: project.moderationStatus,
    currentVersionId: project.currentVersionId?.toHexString() ?? null,
    versionLabel: currentVersion?.versionLabel ?? card.versionLabel,
    viewerIsOwner: isOwner,
    viewerIsFollowingAuthor: viewerFollowing,
    author: {
      ...toAuthorView(authorDoc),
      followerCount: authorDoc?.followerCount ?? 0,
      projectCount: authorDoc?.projectCount ?? 0,
      createdAt: iso(authorDoc?.createdAt ?? null) ?? undefined,
    },
  };
}

function snapshotAsset(asset: ProjectAssetDoc) {
  return {
    id: asset._id,
    url: publicAssetUrl(asset),
    mimeType: asset.mimeType,
    width: asset.width,
    height: asset.height,
    assetType: asset.assetType,
    alt: asset.alt,
  };
}

function snapshotAssetView(asset: {
  id: ObjectId;
  url: string;
  mimeType: string;
  width?: number;
  height?: number;
  assetType: string;
  alt?: string;
}): AssetView {
  return {
    id: asset.id.toHexString(),
    url: asset.url,
    mimeType: asset.mimeType,
    width: asset.width,
    height: asset.height,
    assetType: asset.assetType,
    alt: asset.alt,
  };
}

async function createVersionSnapshot(options: {
  project: ProjectDoc;
  versionLabel: string;
  changeSummary: string;
  authorId: ObjectId;
  linkedFeedbackIds?: ObjectId[];
  cover?: ProjectAssetDoc | null;
  gallery?: ProjectAssetDoc[];
}): Promise<ProjectVersionDoc> {
  const { assets } = await collections();
  let cover = options.cover;
  let gallery = options.gallery;
  if (!cover && !gallery) {
    const coverDoc = options.project.coverAssetId
      ? await assets.findOne({ _id: options.project.coverAssetId })
      : null;
    const galleryDocs = options.project.assetIds.length
      ? await assets.find({ _id: { $in: options.project.assetIds } }).toArray()
      : [];
    const galleryMap = new Map(
      galleryDocs.map((asset) => [asset._id.toHexString(), asset]),
    );
    gallery = options.project.assetIds
      .map((id) => galleryMap.get(id.toHexString()))
      .filter((asset): asset is ProjectAssetDoc => Boolean(asset));
    cover = coverDoc ?? null;
  }
  const now = new Date();
  return {
    _id: new ObjectId(),
    projectId: options.project._id,
    versionLabel: options.versionLabel,
    changeSummary: options.changeSummary,
    titleSnapshot: options.project.title,
    taglineSnapshot: options.project.tagline,
    descriptionSnapshot: options.project.description,
    stageSnapshot: options.project.stage,
    categorySnapshot: options.project.category,
    technologiesSnapshot: options.project.technologies,
    assetSnapshot: (gallery ?? []).map(snapshotAsset),
    coverSnapshot: cover ? snapshotAsset(cover) : null,
    demoUrlSnapshot: options.project.demoUrl,
    repositoryUrlSnapshot: options.project.repositoryUrl,
    docsUrlSnapshot: options.project.docsUrl,
    previewTypeSnapshot: options.project.previewType,
    authorId: options.authorId,
    linkedFeedbackIds: options.linkedFeedbackIds ?? [],
    isSample: options.project.isSample,
    createdAt: now,
  };
}

export async function createProject(
  input: ProjectCreateInput,
  owner: SessionUser,
): Promise<{ project: ProjectDoc; versionId: ObjectId | null }> {
  const { projects, versions, users } = await collections();
  const ownerId = new ObjectId(owner.id);
  const slug = await uniqueProjectSlug(input.title);
  const projectId = new ObjectId();
  const published = input.status === "published";
  const now = new Date();
  const versionId = published ? new ObjectId() : null;

  const coverAssetId = input.coverAssetId ? new ObjectId(input.coverAssetId) : null;
  const assetIds = input.assetIds.map((id) => new ObjectId(id));

  const { assets: galleryDocs, cover } = await validateAssetsForProject({
    assetIds,
    coverAssetId,
    projectId,
    ownerId,
  });

  const project: ProjectDoc = {
    _id: projectId,
    slug,
    ownerId,
    collaboratorIds: [],
    title: input.title.trim(),
    tagline: input.tagline.trim(),
    description: input.description.trim(),
    category: input.category,
    technologies: input.technologies,
    technologiesLower: toLowerTags(input.technologies),
    stage: input.stage,
    coverAssetId: cover?._id ?? null,
    assetIds: galleryDocs.map((asset) => asset._id),
    repositoryUrl: input.repositoryUrl,
    demoUrl: input.demoUrl,
    docsUrl: input.docsUrl,
    resources: input.resources,
    previewType: input.previewType as ProjectDoc["previewType"],
    feedbackRequested: input.feedbackRequested,
    feedbackPrompt: input.feedbackPrompt,
    visibility: input.visibility,
    status: input.status,
    currentVersionId: versionId,
    versionNumber: published ? 1 : 0,
    voteScore: 0,
    upvoteCount: 0,
    downvoteCount: 0,
    commentCount: 0,
    bookmarkCount: 0,
    helpfulCount: 0,
    resolvedCount: 0,
    viewCount: 0,
    moderationStatus: "visible",
    isSample: false,
    publishedAt: published ? now : null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  await projects.insertOne(project);

  try {
    if (published && versionId) {
      const version = await createVersionSnapshot({
        project,
        versionLabel: input.versionLabel || "v1",
        changeSummary: input.changeSummary || "Initial publication.",
        authorId: ownerId,
        cover,
        gallery: galleryDocs,
      });
      version._id = versionId;
      await versions.insertOne(version);
    }
    await attachAssetsToProject({
      assetIds: galleryDocs.map((asset) => asset._id),
      coverAssetId: cover?._id ?? null,
      projectId,
      ownerId,
    });
    if (published) {
      await users.updateOne({ _id: ownerId }, { $inc: { projectCount: 1 } });
    }
  } catch (error) {
    await versions.deleteMany({ projectId });
    await projects.deleteOne({ _id: projectId });
    throw error;
  }

  return { project, versionId };
}

export async function updateProject(
  projectId: ObjectId,
  input: ProjectUpdateInput,
  owner: SessionUser,
): Promise<ProjectDoc> {
  const { projects, versions, users } = await collections();
  const ownerId = new ObjectId(owner.id);
  const project = await projects.findOne({ _id: projectId, ownerId });
  if (!project || project.status === "deleted") notFound("Project not found.");

  const set: Partial<ProjectDoc> = { updatedAt: new Date() };
  const unset: Record<string, ""> = {};
  const assignUrl = (
    field: "repositoryUrl" | "demoUrl" | "docsUrl",
    value: string | null | undefined,
  ) => {
    if (value === null) unset[field] = "";
    else if (value !== undefined) set[field] = value;
  };
  if (input.title !== undefined) set.title = input.title.trim();
  if (input.tagline !== undefined) set.tagline = input.tagline.trim();
  if (input.description !== undefined) set.description = input.description.trim();
  if (input.category !== undefined) set.category = input.category;
  if (input.technologies !== undefined) {
    set.technologies = input.technologies;
    set.technologiesLower = toLowerTags(input.technologies);
  }
  if (input.stage !== undefined) set.stage = input.stage;
  assignUrl("repositoryUrl", input.repositoryUrl);
  assignUrl("demoUrl", input.demoUrl);
  assignUrl("docsUrl", input.docsUrl);
  if (input.resources !== undefined) set.resources = input.resources;
  if (input.previewType !== undefined) {
    set.previewType = input.previewType as ProjectDoc["previewType"];
  }
  if (input.feedbackRequested !== undefined) set.feedbackRequested = input.feedbackRequested;
  if (input.feedbackPrompt !== undefined) set.feedbackPrompt = input.feedbackPrompt;
  if (input.visibility !== undefined) set.visibility = input.visibility;

  const nextPreview = input.previewType ?? project.previewType;
  const nextDemo =
    input.demoUrl !== undefined ? input.demoUrl : project.demoUrl;
  const nextFeedback = input.feedbackRequested ?? project.feedbackRequested;
  const nextFeedbackPrompt =
    input.feedbackPrompt !== undefined ? input.feedbackPrompt : project.feedbackPrompt;
  if (nextPreview === "runnable") {
    throw new ApiError(
      422,
      "PREVIEW_UNAVAILABLE",
      "Runnable code environments are not enabled on this deployment.",
    );
  }
  if (nextPreview === "hosted" && !nextDemo) {
    throw new ApiError(
      422,
      "DEMO_REQUIRED",
      "Add a hosted demo URL before selecting a hosted preview.",
    );
  }
  if (nextFeedback && !nextFeedbackPrompt) {
    throw new ApiError(
      422,
      "FEEDBACK_PROMPT_REQUIRED",
      "Tell people what kind of feedback would be useful.",
    );
  }

  const nextCoverId =
    input.coverAssetId !== undefined
      ? input.coverAssetId
        ? new ObjectId(input.coverAssetId)
        : null
      : project.coverAssetId ?? null;
  const nextAssetIds =
    input.assetIds !== undefined
      ? input.assetIds.map((id) => new ObjectId(id))
      : project.assetIds;
  const { assets: galleryDocs, cover } = await validateAssetsForProject({
    assetIds: nextAssetIds,
    coverAssetId: nextCoverId,
    projectId,
    ownerId,
  });
  if (input.coverAssetId !== undefined) set.coverAssetId = cover?._id ?? null;
  if (input.assetIds !== undefined) set.assetIds = galleryDocs.map((asset) => asset._id);

  const nextStatus = input.status;
  let shouldCreateFirstVersion = false;
  if (nextStatus) {
    if (nextStatus === "published" && project.status === "draft") {
      set.publishedAt = project.publishedAt ?? new Date();
      set.status = "published";
      shouldCreateFirstVersion = !project.currentVersionId;
    } else if (nextStatus === "draft") {
      set.status = "draft";
      set.publishedAt = null;
    } else if (nextStatus === "archived") {
      set.status = "archived";
    }
  }

  let firstVersionId: ObjectId | null = null;
  if (shouldCreateFirstVersion) {
    firstVersionId = new ObjectId();
    const mergedProject: ProjectDoc = {
      ...project,
      ...set,
      title: set.title ?? project.title,
      tagline: set.tagline ?? project.tagline,
      description: set.description ?? project.description,
      category: set.category ?? project.category,
      technologies: set.technologies ?? project.technologies,
      stage: set.stage ?? project.stage,
      technologiesLower: set.technologiesLower ?? project.technologiesLower,
      coverAssetId: cover?._id ?? null,
      assetIds: galleryDocs.map((asset) => asset._id),
      status: "published",
    };
    const version = await createVersionSnapshot({
      project: mergedProject,
      versionLabel: "v1",
      changeSummary: input.changeSummary || "Initial publication.",
      authorId: ownerId,
      cover,
      gallery: galleryDocs,
    });
    version._id = firstVersionId;
    await versions.insertOne(version);
    set.currentVersionId = firstVersionId;
    set.versionNumber = 1;
  }

  try {
    await projects.updateOne(
      { _id: projectId, ownerId },
      Object.keys(unset).length ? { $set: set, $unset: unset } : { $set: set },
    );
    await attachAssetsToProject({
      assetIds: galleryDocs.map((asset) => asset._id),
      coverAssetId: cover?._id ?? null,
      projectId,
      ownerId,
    });
    if (project.status === "draft" && nextStatus === "published") {
      await users.updateOne({ _id: ownerId }, { $inc: { projectCount: 1 } });
    }
    if ((project.status === "published" || project.status === "archived") && nextStatus === "draft") {
      await users.updateOne({ _id: ownerId }, { $inc: { projectCount: -1 } });
    }
  } catch (error) {
    if (firstVersionId) await versions.deleteOne({ _id: firstVersionId });
    throw error;
  }

  const updated = await projects.findOne({ _id: projectId });
  if (!updated) notFound("Project not found.");
  return updated;
}

export async function archiveProject(
  projectId: ObjectId,
  owner: SessionUser,
): Promise<void> {
  const { projects } = await collections();
  const result = await projects.updateOne(
    { _id: projectId, ownerId: new ObjectId(owner.id), status: { $ne: "deleted" } },
    { $set: { status: "archived", updatedAt: new Date() } },
  );
  if (!result.matchedCount) notFound("Project not found.");
}

export async function deleteProject(
  projectId: ObjectId,
  owner: SessionUser,
): Promise<void> {
  const { projects, users } = await collections();
  const ownerId = new ObjectId(owner.id);
  const project = await projects.findOne({ _id: projectId, ownerId });
  if (!project || project.status === "deleted") notFound("Project not found.");
  await projects.updateOne(
    { _id: projectId, ownerId },
    {
      $set: {
        status: "deleted",
        deletedAt: new Date(),
        visibility: "unlisted",
        updatedAt: new Date(),
      },
    },
  );
  if (project.status === "published" || project.status === "archived") {
    await users.updateOne({ _id: ownerId }, { $inc: { projectCount: -1 } });
  }
}

export async function publishIteration(
  projectId: ObjectId,
  owner: SessionUser,
  input: {
    versionLabel: string;
    changeSummary: string;
    linkedFeedbackIds: string[];
  },
): Promise<ProjectVersionDoc> {
  const { projects, versions, comments, users, notifications } = await collections();
  const ownerId = new ObjectId(owner.id);
  const project = await projects.findOne({ _id: projectId, ownerId });
  if (!project || project.status === "deleted") notFound("Project not found.");
  if (project.status !== "published") {
    throw new ApiError(
      409,
      "NOT_PUBLISHED",
      "Publish the project before publishing an iteration.",
    );
  }

  const linkedIds = input.linkedFeedbackIds.map((id) => new ObjectId(id));
  const linkedComments = linkedIds.length
    ? await comments
        .find({
          _id: { $in: linkedIds },
          targetType: "project",
          targetId: projectId,
          status: "active",
        })
        .toArray()
    : [];
  if (linkedComments.length !== linkedIds.length) {
    throw new ApiError(
      422,
      "INVALID_FEEDBACK",
      "One or more linked feedback items are not part of this project.",
    );
  }

  const version = await createVersionSnapshot({
    project,
    versionLabel: input.versionLabel,
    changeSummary: input.changeSummary,
    authorId: ownerId,
    linkedFeedbackIds: linkedIds,
  });

  try {
    await versions.insertOne(version);
  } catch (error) {
    const mongoError = error as { code?: number };
    if (mongoError.code === 11000) {
      throw new ApiError(
        409,
        "VERSION_EXISTS",
        "That version label is already used. Choose a new one.",
      );
    }
    throw error;
  }

  await projects.updateOne(
    { _id: projectId, ownerId },
    {
      $set: {
        currentVersionId: version._id,
        versionNumber: (project.versionNumber || 0) + 1,
        updatedAt: new Date(),
      },
    },
  );

  for (const comment of linkedComments) {
    const newlyResolved = !comment.resolved;
    await comments.updateOne(
      { _id: comment._id },
      {
        $set: {
          resolved: true,
          resolvedAt: comment.resolvedAt ?? new Date(),
          addressedInVersionId: version._id,
        },
      },
    );
    if (newlyResolved && !comment.authorId.equals(ownerId)) {
      await users.updateOne(
        { _id: comment.authorId },
        { $inc: { resolvedFeedbackCount: 1 } },
      );
      await notifications.insertOne({
        _id: new ObjectId(),
        recipientId: comment.authorId,
        actorId: ownerId,
        type: "resolved",
        targetType: "version",
        targetId: version._id,
        projectId,
        href: `/project/${project.slug}?v=${version._id.toHexString()}`,
        message: `Your feedback was linked in ${version.versionLabel} of ${project.title}.`,
        readAt: null,
        createdAt: new Date(),
      });
    }
  }

  return version;
}

export async function getVersionsForProject(
  projectId: ObjectId,
): Promise<VersionView[]> {
  const { versions, users, comments } = await collections();
  const docs = await versions
    .find({ projectId })
    .sort({ createdAt: -1 })
    .limit(60)
    .toArray();
  if (!docs.length) return [];
  const authorIds = [...new Set(docs.map((doc) => doc.authorId.toHexString()))].map(
    (id) => new ObjectId(id),
  );
  const authors = await users
    .find({ _id: { $in: authorIds } }, { projection: { username: 1, displayName: 1, avatarUrl: 1, bio: 1, isSample: 1 } })
    .toArray();
  const authorMap = new Map(authors.map((user) => [user._id.toHexString(), user]));

  const allFeedbackIds = docs.flatMap((doc) => doc.linkedFeedbackIds);
  const feedbackDocs = allFeedbackIds.length
    ? await comments.find({ _id: { $in: allFeedbackIds } }).toArray()
    : [];
  const feedbackAuthorIds = [
    ...new Set(feedbackDocs.map((comment) => comment.authorId.toHexString())),
  ].map((id) => new ObjectId(id));
  const feedbackAuthors = feedbackAuthorIds.length
    ? await users
        .find(
          { _id: { $in: feedbackAuthorIds } },
          { projection: { username: 1, displayName: 1, avatarUrl: 1, bio: 1, isSample: 1 } },
        )
        .toArray()
    : [];
  const feedbackAuthorMap = new Map(
    feedbackAuthors.map((user) => [user._id.toHexString(), user]),
  );
  const feedbackMap = new Map(
    feedbackDocs.map((comment) => [comment._id.toHexString(), comment]),
  );

  return docs.map((doc) => ({
    id: doc._id.toHexString(),
    versionLabel: doc.versionLabel,
    changeSummary: doc.changeSummary,
    title: doc.titleSnapshot,
    tagline: doc.taglineSnapshot,
    description: doc.descriptionSnapshot,
    stage: doc.stageSnapshot,
    category: doc.categorySnapshot,
    technologies: doc.technologiesSnapshot,
    assets: doc.assetSnapshot.map(snapshotAssetView),
    cover: doc.coverSnapshot ? snapshotAssetView(doc.coverSnapshot) : null,
    demoUrl: doc.demoUrlSnapshot,
    repositoryUrl: doc.repositoryUrlSnapshot,
    docsUrl: doc.docsUrlSnapshot,
    previewType: doc.previewTypeSnapshot,
    author: toAuthorView(authorMap.get(doc.authorId.toHexString())),
    linkedFeedbackIds: doc.linkedFeedbackIds.map((id) => id.toHexString()),
    linkedFeedback: doc.linkedFeedbackIds
      .map((id) => feedbackMap.get(id.toHexString()))
      .filter((comment): comment is NonNullable<typeof comment> => Boolean(comment))
      .map((comment) => ({
        id: comment._id.toHexString(),
        body: comment.body,
        author: toAuthorView(feedbackAuthorMap.get(comment.authorId.toHexString())),
      })),
    createdAt: iso(doc.createdAt) ?? new Date().toISOString(),
  }));
}

export async function getVersionForProject(
  projectId: ObjectId,
  versionId: ObjectId,
): Promise<VersionView | null> {
  const versions = await getVersionsForProject(projectId);
  return versions.find((version) => version.id === versionId.toHexString()) ?? null;
}

export async function getStudioProjects(
  ownerId: ObjectId,
): Promise<StudioProjectView[]> {
  const { projects } = await collections();
  const docs = await projects
    .find({ ownerId, status: { $ne: "deleted" } })
    .sort({ updatedAt: -1 })
    .toArray();
  const cards = await buildProjectCards(docs, ownerId);
  const statusMap = new Map(docs.map((doc) => [doc._id.toHexString(), doc]));
  return cards.map((card) => {
    const doc = statusMap.get(card.id)!;
    return {
      ...card,
      status: doc.status,
      visibility: doc.visibility,
      feedbackPrompt: doc.feedbackPrompt,
      moderationStatus: doc.moderationStatus,
    };
  });
}

export async function getStudioStats(ownerId: ObjectId): Promise<{
  published: number;
  drafts: number;
  archived: number;
  votes: number;
  comments: number;
  resolved: number;
  helpful: number;
}> {
  const { projects } = await collections();
  const result = await projects
    .aggregate<{
      _id: null;
      published: number;
      drafts: number;
      archived: number;
      votes: number;
      comments: number;
      resolved: number;
      helpful: number;
    }>([
      { $match: { ownerId, status: { $ne: "deleted" } } },
      {
        $group: {
          _id: null,
          published: {
            $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
          },
          drafts: { $sum: { $cond: [{ $eq: ["$status", "draft"] }, 1, 0] } },
          archived: {
            $sum: { $cond: [{ $eq: ["$status", "archived"] }, 1, 0] },
          },
          votes: { $sum: "$voteScore" },
          comments: { $sum: "$commentCount" },
          resolved: { $sum: "$resolvedCount" },
          helpful: { $sum: "$helpfulCount" },
        },
      },
    ])
    .toArray();
  return (
    result[0] ?? {
      published: 0,
      drafts: 0,
      archived: 0,
      votes: 0,
      comments: 0,
      resolved: 0,
      helpful: 0,
    }
  );
}

export async function getProjectForEdit(
  projectId: ObjectId,
  owner: SessionUser,
): Promise<ProjectEditView | null> {
  const { projects, assets, versions } = await collections();
  const ownerId = new ObjectId(owner.id);
  const project = await projects.findOne({
    _id: projectId,
    ownerId,
    status: { $ne: "deleted" },
  });
  if (!project) return null;
  const assetIds = [...project.assetIds];
  if (project.coverAssetId) assetIds.push(project.coverAssetId);
  const assetDocs = assetIds.length
    ? await assets.find({ _id: { $in: assetIds } }).toArray()
    : [];
  const assetMap = new Map(
    assetDocs.map((asset) => [asset._id.toHexString(), asset]),
  );
  const gallery = project.assetIds
    .map((id) => assetMap.get(id.toHexString()))
    .filter((asset): asset is ProjectAssetDoc => Boolean(asset))
    .map((asset) => toAssetView(asset)!);
  const coverDoc = project.coverAssetId
    ? assetMap.get(project.coverAssetId.toHexString())
    : undefined;
  const version = project.currentVersionId
    ? await versions.findOne({ _id: project.currentVersionId })
    : null;

  return {
    id: project._id.toHexString(),
    slug: project.slug,
    title: project.title,
    tagline: project.tagline,
    description: project.description,
    category: project.category,
    technologies: project.technologies,
    stage: project.stage,
    coverAssetId: project.coverAssetId?.toHexString() ?? null,
    assetIds: project.assetIds.map((id) => id.toHexString()),
    assets: gallery,
    cover: toAssetView(coverDoc ?? null),
    repositoryUrl: project.repositoryUrl ?? "",
    demoUrl: project.demoUrl ?? "",
    docsUrl: project.docsUrl ?? "",
    resources: project.resources ?? [],
    previewType: project.previewType,
    feedbackRequested: project.feedbackRequested,
    feedbackPrompt: project.feedbackPrompt ?? "",
    visibility: project.visibility,
    status: project.status,
    versionNumber: project.versionNumber,
    currentVersionLabel: version?.versionLabel ?? null,
    moderationStatus: project.moderationStatus,
    isSample: project.isSample,
    createdAt: iso(project.createdAt)!,
    updatedAt: iso(project.updatedAt)!,
  };
}

export async function getProjectsByOwner(
  ownerId: ObjectId,
  page = 1,
  viewerId?: ObjectId | null,
): Promise<{ projects: ProjectCardView[]; total: number; hasMore: boolean }> {
  const { projects } = await collections();
  const filter: Filter<ProjectDoc> = {
    ownerId,
    status: "published",
    visibility: "public",
    moderationStatus: "visible",
  };
  const total = await projects.countDocuments(filter);
  const docs = await projects
    .find(filter)
    .sort({ publishedAt: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .toArray();
  return {
    projects: await buildProjectCards(docs, viewerId ?? null),
    total,
    hasMore: page * PAGE_SIZE < total,
  };
}

export async function getRelatedProjects(
  project: { _id: ObjectId; category: Category; technologiesLower: string[] },
  viewerId?: ObjectId | null,
): Promise<ProjectCardView[]> {
  const { projects } = await collections();
  const docs = await projects
    .find({
      ...publicProjectFilter(),
      _id: { $ne: project._id },
      $or: [
        { category: project.category },
        { technologiesLower: { $in: project.technologiesLower.slice(0, 3) } },
      ],
    })
    .sort({ voteScore: -1, publishedAt: -1 })
    .limit(3)
    .toArray();
  return buildProjectCards(docs, viewerId ?? null);
}

export async function getTopicsWithCounts(): Promise<TopicView[]> {
  const { topics, projects } = await collections();
  const docs = await topics.find({}).sort({ order: 1 }).toArray();
  return Promise.all(
    docs.map(async (topic) => {
      const or: Filter<ProjectDoc>[] = [];
      if (topic.category) or.push({ category: topic.category });
      if (topic.technologies.length) {
        or.push({ technologiesLower: { $in: toLowerTags(topic.technologies) } });
      }
      const count = or.length
        ? await projects.countDocuments({ ...publicProjectFilter(), $or: or })
        : 0;
      return {
        slug: topic.slug,
        name: topic.name,
        description: topic.description,
        category: topic.category,
        technologies: topic.technologies,
        projectCount: count,
      };
    }),
  );
}

export async function getTopic(slug: string): Promise<TopicView | null> {
  const all = await getTopicsWithCounts();
  return all.find((topic) => topic.slug === slug) ?? null;
}

export async function getCategoryCounts(): Promise<
  { category: string; label: string; count: number }[]
> {
  const { projects } = await collections();
  const rows = await projects
    .aggregate<{ _id: string; count: number }>([
      { $match: publicProjectFilter() },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ])
    .toArray();
  const map = new Map(rows.map((row) => [row._id, row.count]));
  return CATEGORIES.map((category) => ({
    category: category.value,
    label: category.label,
    count: map.get(category.value) ?? 0,
  }));
}

// Re-exported for the seed/test helpers without importing storage internals.
export { toAssetView };
