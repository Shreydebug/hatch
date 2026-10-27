import { ObjectId, type Filter, type Sort } from "mongodb";
import { ApiError, forbidden, notFound } from "@/lib/api";
import { collections } from "@/lib/db";
import { iso } from "@/lib/format";
import type {
  CommentDoc,
  CommentPage,
  CommentView,
  ProjectDoc,
  SessionUser,
} from "@/lib/types";
import { getVoteStates } from "./votes";
import { createNotification, notifyMentions } from "./notifications";
import { toAuthorView } from "./presenters";

function cleanBody(body: string): string {
  return body
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

async function loadProjectForComments(
  projectId: ObjectId,
  viewer?: SessionUser | null,
): Promise<ProjectDoc> {
  const { projects } = await collections();
  const project = await projects.findOne({ _id: projectId });
  if (!project || project.status === "deleted") notFound("Project not found.");
  const isOwner = viewer ? project.ownerId.equals(new ObjectId(viewer.id)) : false;
  const isAdmin = viewer?.role === "admin";
  if (project.status !== "published" && !isOwner && !isAdmin) {
    notFound("Project not found.");
  }
  if (project.moderationStatus === "hidden" && !isOwner && !isAdmin) {
    notFound("Project not found.");
  }
  return project;
}

type ViewContext = {
  project: ProjectDoc;
  viewer: SessionUser | null;
  votes: Map<string, 1 | -1>;
  authors: Map<string, ReturnType<typeof toAuthorView>>;
  replyTo: Map<string, string>;
};

function toCommentView(comment: CommentDoc, context: ViewContext): CommentView {
  const viewerId = context.viewer ? new ObjectId(context.viewer.id) : null;
  const isAuthor = viewerId ? comment.authorId.equals(viewerId) : false;
  const isProjectOwner = viewerId
    ? context.project.ownerId.equals(viewerId)
    : false;
  const isAdmin = context.viewer?.role === "admin";
  const active = comment.status === "active";
  return {
    id: comment._id.toHexString(),
    targetId: comment.targetId.toHexString(),
    author: context.authors.get(comment.authorId.toHexString()) ?? toAuthorView(null),
    parentId: comment.parentId?.toHexString() ?? null,
    depth: comment.depth,
    replyToUsername: comment.replyToUserId
      ? context.replyTo.get(comment.replyToUserId.toHexString())
      : undefined,
    body: comment.status === "active" ? comment.body : "",
    score: comment.score,
    helpfulCount: comment.helpfulCount,
    resolved: comment.resolved,
    status: comment.status,
    editedAt: iso(comment.editedAt ?? null),
    createdAt: iso(comment.createdAt)!,
    viewerVote: context.votes.get(comment._id.toHexString()) ?? 0,
    viewerFoundHelpful: viewerId
      ? comment.helpfulBy.some((id) => id.equals(viewerId))
      : false,
    canEdit: Boolean(isAuthor && active),
    canDelete: Boolean((isAuthor || isAdmin) && active),
    canMarkHelpful: Boolean(isProjectOwner && active && !isAuthor),
    canResolve: Boolean(isProjectOwner && active),
  };
}

async function buildContext(
  project: ProjectDoc,
  comments: CommentDoc[],
  viewer: SessionUser | null,
): Promise<ViewContext> {
  const { users } = await collections();
  const userIds = new Set<string>();
  for (const comment of comments) {
    userIds.add(comment.authorId.toHexString());
    if (comment.replyToUserId) userIds.add(comment.replyToUserId.toHexString());
  }
  const userDocs = userIds.size
    ? await users
        .find(
          { _id: { $in: [...userIds].map((id) => new ObjectId(id)) } },
          { projection: { username: 1, displayName: 1, avatarUrl: 1, bio: 1, isSample: 1 } },
        )
        .toArray()
    : [];
  const authorMap = new Map(
    userDocs.map((user) => [user._id.toHexString(), toAuthorView(user)]),
  );
  const replyToMap = new Map(
    userDocs.map((user) => [user._id.toHexString(), user.username]),
  );
  const votes = viewer
    ? await getVoteStates(
        new ObjectId(viewer.id),
        "comment",
        comments.map((comment) => comment._id),
      )
    : new Map<string, 1 | -1>();
  return {
    project,
    viewer,
    votes,
    authors: authorMap,
    replyTo: replyToMap,
  };
}

export async function listComments(
  projectId: ObjectId,
  options: {
    sort: "best" | "newest" | "oldest";
    page: number;
    pageSize: number;
  },
  viewer?: SessionUser | null,
): Promise<CommentPage> {
  const { comments } = await collections();
  const project = await loadProjectForComments(projectId, viewer);
  const topFilter: Filter<CommentDoc> = {
    targetType: "project",
    targetId: projectId,
    parentId: null,
    status: { $in: ["active", "deleted"] },
  };
  const sort: Sort =
    options.sort === "newest"
      ? { createdAt: -1, _id: -1 }
      : options.sort === "oldest"
        ? { createdAt: 1, _id: 1 }
        : { score: -1, helpfulCount: -1, createdAt: 1 };
  const [topLevel, totalTopLevel, total] = await Promise.all([
    comments
      .find(topFilter)
      .sort(sort)
      .skip((options.page - 1) * options.pageSize)
      .limit(options.pageSize)
      .toArray(),
    comments.countDocuments(topFilter),
    comments.countDocuments({
      targetType: "project",
      targetId: projectId,
      status: { $in: ["active", "deleted"] },
    }),
  ]);
  const topIds = topLevel.map((comment) => comment._id);
  const replies = topIds.length
    ? await comments
        .find({
          targetType: "project",
          targetId: projectId,
          parentId: { $in: topIds },
          status: { $in: ["active", "deleted"] },
        })
        .sort({ createdAt: 1 })
        .limit(500)
        .toArray()
    : [];
  const all = [...topLevel, ...replies];
  const context = await buildContext(project, all, viewer ?? null);
  const repliesByRoot = new Map<string, CommentView[]>();
  for (const reply of replies) {
    const root = reply.parentId?.toHexString();
    if (!root) continue;
    const view = toCommentView(reply, context);
    const list = repliesByRoot.get(root) ?? [];
    list.push(view);
    repliesByRoot.set(root, list);
  }
  return {
    comments: topLevel.map((comment) => ({
      ...toCommentView(comment, context),
      replies: repliesByRoot.get(comment._id.toHexString()) ?? [],
    })),
    totalTopLevel,
    total,
    page: options.page,
    pageSize: options.pageSize,
    hasMore: options.page * options.pageSize < totalTopLevel,
  };
}

export async function createComment(
  projectId: ObjectId,
  user: SessionUser,
  input: { body: string; parentId?: string | null },
): Promise<CommentView> {
  const { comments, projects, users } = await collections();
  const project = await loadProjectForComments(projectId, user);
  if (project.status !== "published" || project.moderationStatus === "hidden") {
    throw new ApiError(409, "NOT_OPEN", "This project is not open for discussion.");
  }
  const authorId = new ObjectId(user.id);
  const body = cleanBody(input.body);
  if (!body) throw new ApiError(422, "EMPTY_COMMENT", "Write something first.");

  let parentId: ObjectId | null = null;
  let rootId: ObjectId | null = null;
  let replyToUserId: ObjectId | null = null;
  let depth = 0;
  if (input.parentId) {
    const parent = await comments.findOne({
      _id: new ObjectId(input.parentId),
      targetType: "project",
      targetId: projectId,
      status: "active",
    });
    if (!parent) {
      throw new ApiError(422, "INVALID_PARENT", "That comment is no longer available.");
    }
    if (parent.depth >= 1) {
      rootId = parent.rootId ?? parent._id;
      parentId = rootId;
      depth = 1;
      replyToUserId = parent.authorId;
    } else {
      rootId = parent._id;
      parentId = parent._id;
      depth = 1;
      replyToUserId = parent.authorId;
    }
  }

  const now = new Date();
  const comment: CommentDoc = {
    _id: new ObjectId(),
    targetType: "project",
    targetId: projectId,
    authorId,
    parentId,
    rootId,
    depth,
    replyToUserId,
    body,
    score: 0,
    helpfulCount: 0,
    helpfulBy: [],
    resolved: false,
    resolvedAt: null,
    addressedInVersionId: null,
    status: "active",
    editedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await comments.insertOne(comment);
  await projects.updateOne({ _id: projectId }, { $inc: { commentCount: 1 } });

  const href = `/project/${project.slug}#comment-${comment._id.toHexString()}`;
  const recipientIds = new Set<string>();
  if (parentId && replyToUserId && !replyToUserId.equals(authorId)) {
    await createNotification({
      recipientId: replyToUserId,
      actorId: authorId,
      type: "reply",
      targetType: "comment",
      targetId: comment._id,
      projectId,
      href,
      message: `${user.username} replied to your comment on ${project.title}.`,
    });
    recipientIds.add(replyToUserId.toHexString());
  }
  if (!project.ownerId.equals(authorId)) {
    await createNotification({
      recipientId: project.ownerId,
      actorId: authorId,
      type: "comment",
      targetType: "comment",
      targetId: comment._id,
      projectId,
      href,
      message: `${user.username} commented on ${project.title}.`,
    });
    recipientIds.add(project.ownerId.toHexString());
  }
  await notifyMentions({
    body,
    actor: { id: user.id, username: user.username },
    project: { _id: project._id, slug: project.slug, title: project.title },
    commentId: comment._id,
    excludeIds: [...recipientIds].map((id) => new ObjectId(id)),
  });

  const authorDoc = await users.findOne({ _id: authorId });
  const viewContext: ViewContext = {
    project,
    viewer: user,
    votes: new Map(),
    authors: new Map([[authorId.toHexString(), toAuthorView(authorDoc)]]),
    replyTo: new Map(),
  };
  return toCommentView(comment, viewContext);
}

export async function updateComment(
  commentId: ObjectId,
  user: SessionUser,
  bodyInput: string,
): Promise<CommentView> {
  const { comments, projects, users } = await collections();
  const userId = new ObjectId(user.id);
  const comment = await comments.findOne({ _id: commentId, status: "active" });
  if (!comment) notFound("Comment not found.");
  if (!comment.authorId.equals(userId) && user.role !== "admin") {
    forbidden("You can only edit your own comments.");
  }
  const body = cleanBody(bodyInput);
  if (!body) throw new ApiError(422, "EMPTY_COMMENT", "Comments cannot be empty.");
  const updated = await comments.findOneAndUpdate(
    { _id: commentId, status: "active" },
    { $set: { body, editedAt: new Date(), updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated) notFound("Comment not found.");
  const project = await projects.findOne({ _id: comment.targetId });
  const authorDoc = await users.findOne({ _id: comment.authorId });
  if (!project) notFound("Project not found.");
  return toCommentView(updated, {
    project,
    viewer: user,
    votes: new Map(),
    authors: new Map([[comment.authorId.toHexString(), toAuthorView(authorDoc)]]),
    replyTo: new Map(),
  });
}

export async function deleteComment(
  commentId: ObjectId,
  user: SessionUser,
): Promise<void> {
  const { comments, projects, users } = await collections();
  const userId = new ObjectId(user.id);
  const comment = await comments.findOne({ _id: commentId, status: "active" });
  if (!comment) {
    const existing = await comments.findOne({ _id: commentId });
    if (existing) return;
    notFound("Comment not found.");
  }
  const isAdmin = user.role === "admin";
  if (!comment.authorId.equals(userId) && !isAdmin) {
    forbidden("You can only delete your own comments.");
  }
  const project = await projects.findOne({ _id: comment.targetId });
  if (!project) notFound("Project not found.");

  const inc: Record<string, number> = { commentCount: -1 };
  if (comment.helpfulBy.length) inc.helpfulCount = -comment.helpfulBy.length;
  if (comment.resolved) inc.resolvedCount = -1;
  await projects.updateOne({ _id: project._id }, { $inc: inc });
  if (comment.helpfulBy.length) {
    await users.updateMany(
      { _id: { $in: comment.helpfulBy } },
      { $inc: { helpfulReceivedCount: -1 } },
    );
  }
  if (comment.resolved) {
    await users.updateOne(
      { _id: comment.authorId, resolvedFeedbackCount: { $gt: 0 } },
      { $inc: { resolvedFeedbackCount: -1 } },
    );
  }
  await comments.updateOne(
    { _id: commentId },
    {
      $set: {
        body: "",
        status: "deleted",
        helpfulBy: [],
        helpfulCount: 0,
        resolved: false,
        resolvedAt: null,
        updatedAt: new Date(),
      },
    },
  );
  if (isAdmin && !comment.authorId.equals(userId)) {
    await createNotification({
      recipientId: comment.authorId,
      actorId: userId,
      type: "moderation",
      targetType: "comment",
      targetId: comment._id,
      projectId: project._id,
      href: `/project/${project.slug}`,
      message: `A moderator removed your comment on ${project.title}.`,
      dedupe: true,
    });
  }
}

export async function setCommentHelpful(
  commentId: ObjectId,
  user: SessionUser,
  helpful: boolean,
): Promise<{ helpful: boolean; helpfulCount: number }> {
  const { comments, projects, users } = await collections();
  const userId = new ObjectId(user.id);
  const comment = await comments.findOne({ _id: commentId, status: "active" });
  if (!comment) notFound("Comment not found.");
  const project = await projects.findOne({ _id: comment.targetId });
  if (!project) notFound("Project not found.");
  if (!project.ownerId.equals(userId) && user.role !== "admin") {
    forbidden("Only the project owner can mark feedback as helpful.");
  }
  if (comment.authorId.equals(userId)) {
    throw new ApiError(422, "OWN_COMMENT", "You cannot mark your own comment as helpful.");
  }
  const now = new Date();
  const updated = helpful
    ? await comments.findOneAndUpdate(
        {
          _id: commentId,
          status: "active",
          helpfulBy: { $ne: userId },
        },
        [
          {
            $set: {
              helpfulBy: {
                $setUnion: [{ $ifNull: ["$helpfulBy", []] }, [userId]],
              },
              updatedAt: now,
            },
          },
          { $set: { helpfulCount: { $size: "$helpfulBy" } } },
        ],
        { returnDocument: "after" },
      )
    : await comments.findOneAndUpdate(
        {
          _id: commentId,
          status: "active",
          helpfulBy: userId,
        },
        [
          {
            $set: {
              helpfulBy: {
                $setDifference: [{ $ifNull: ["$helpfulBy", []] }, [userId]],
              },
              updatedAt: now,
            },
          },
          { $set: { helpfulCount: { $size: "$helpfulBy" } } },
        ],
        { returnDocument: "after" },
      );

  if (updated) {
    const delta = helpful ? 1 : -1;
    await Promise.all([
      projects.updateOne({ _id: project._id }, { $inc: { helpfulCount: delta } }),
      users.updateOne(
        { _id: comment.authorId },
        { $inc: { helpfulReceivedCount: delta } },
      ),
    ]);
    if (helpful && !comment.authorId.equals(userId)) {
      await createNotification({
        recipientId: comment.authorId,
        actorId: userId,
        type: "helpful",
        targetType: "comment",
        targetId: comment._id,
        projectId: project._id,
        href: `/project/${project.slug}#comment-${comment._id.toHexString()}`,
        message: `${user.username} marked your feedback on ${project.title} as helpful.`,
        dedupe: true,
      });
    }
  }
  const latest = await comments.findOne({ _id: commentId });
  return {
    helpful: latest?.helpfulBy.some((id) => id.equals(userId)) ?? false,
    helpfulCount: latest?.helpfulCount ?? comment.helpfulCount,
  };
}

export async function setCommentResolved(
  commentId: ObjectId,
  user: SessionUser,
  resolved: boolean,
): Promise<{ resolved: boolean }> {
  const { comments, projects, users } = await collections();
  const userId = new ObjectId(user.id);
  const comment = await comments.findOne({ _id: commentId, status: "active" });
  if (!comment) notFound("Comment not found.");
  const project = await projects.findOne({ _id: comment.targetId });
  if (!project) notFound("Project not found.");
  if (!project.ownerId.equals(userId) && user.role !== "admin") {
    forbidden("Only the project owner can resolve feedback.");
  }
  const updated = await comments.findOneAndUpdate(
    {
      _id: commentId,
      status: "active",
      resolved: { $ne: resolved },
    },
    {
      $set: {
        resolved,
        resolvedAt: resolved ? new Date() : null,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
  if (updated) {
    const delta = resolved ? 1 : -1;
    await Promise.all([
      projects.updateOne({ _id: project._id }, { $inc: { resolvedCount: delta } }),
      users.updateOne(
        { _id: comment.authorId },
        { $inc: { resolvedFeedbackCount: delta } },
      ),
    ]);
    if (resolved && !comment.authorId.equals(userId)) {
      await createNotification({
        recipientId: comment.authorId,
        actorId: userId,
        type: "resolved",
        targetType: "comment",
        targetId: comment._id,
        projectId: project._id,
        href: `/project/${project.slug}#comment-${comment._id.toHexString()}`,
        message: `${user.username} marked your feedback on ${project.title} as resolved.`,
        dedupe: true,
      });
    }
  }
  const latest = await comments.findOne({ _id: commentId });
  return { resolved: latest?.resolved ?? comment.resolved };
}

export async function getResolvedFeedbackForProject(
  projectId: ObjectId,
  ownerId: ObjectId,
): Promise<{ id: string; body: string; author: string; createdAt: string }[]> {
  const { projects, comments, users } = await collections();
  const project = await projects.findOne({ _id: projectId, ownerId });
  if (!project) notFound("Project not found.");
  const docs = await comments
    .find({
      targetType: "project",
      targetId: projectId,
      resolved: true,
      status: "active",
      authorId: { $ne: ownerId },
    })
    .sort({ resolvedAt: -1 })
    .limit(50)
    .toArray();
  if (!docs.length) return [];
  const authors = await users
    .find(
      { _id: { $in: docs.map((doc) => doc.authorId) } },
      { projection: { username: 1, displayName: 1, avatarUrl: 1, bio: 1, isSample: 1 } },
    )
    .toArray();
  const authorMap = new Map(
    authors.map((author) => [author._id.toHexString(), author]),
  );
  return docs.map((doc) => ({
    id: doc._id.toHexString(),
    body: doc.body,
    author: authorMap.get(doc.authorId.toHexString())?.username ?? "unknown",
    createdAt: iso(doc.createdAt)!,
  }));
}

export async function getCommentForModeration(commentId: ObjectId): Promise<CommentDoc | null> {
  const { comments } = await collections();
  return comments.findOne({ _id: commentId });
}
