import { ObjectId, type Filter } from "mongodb";
import { ApiError, forbidden, notFound } from "@/lib/api";
import { revokeUserSessions } from "@/lib/auth";
import { collections } from "@/lib/db";
import { iso } from "@/lib/format";
import type {
  CommentDoc,
  ModerationActionDoc,
  ProjectDoc,
  ReportDoc,
  SessionUser,
  UserDoc,
} from "@/lib/types";
import type { z } from "zod";
import type {
  adminProjectActionSchema,
  adminReportActionSchema,
  adminUserActionSchema,
  reportSchema,
} from "@/lib/validation";
import { createNotification } from "./notifications";
import { toAuthorView } from "./presenters";

export type AdminReportRow = {
  id: string;
  reason: string;
  details: string;
  status: "open" | "resolved" | "dismissed";
  createdAt: string;
  resolvedAt: string | null;
  reporter: ReturnType<typeof toAuthorView> | null;
  targetType: "project" | "comment" | "user";
  targetId: string;
  targetLabel: string;
  targetExcerpt: string;
  targetHref: string | null;
  targetAuthor: ReturnType<typeof toAuthorView> | null;
  moderatorNote: string;
};

export type AdminUserRow = {
  id: string;
  username: string;
  displayName: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  projectCount: number;
  followerCount: number;
  isSample: boolean;
  createdAt: string;
};

export type AdminProjectRow = {
  id: string;
  slug: string;
  title: string;
  status: string;
  visibility: string;
  moderationStatus: string;
  stage: string;
  voteScore: number;
  commentCount: number;
  owner: ReturnType<typeof toAuthorView> | null;
  updatedAt: string;
  isSample: boolean;
};

async function audit(input: {
  moderatorId: ObjectId;
  action: string;
  targetType: "project" | "comment" | "user" | "report";
  targetId: ObjectId;
  note?: string;
  metadata?: Record<string, unknown>;
}) {
  const { moderationActions } = await collections();
  await moderationActions.insertOne({
    _id: new ObjectId(),
    moderatorId: input.moderatorId,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    note: input.note,
    metadata: input.metadata,
    createdAt: new Date(),
  });
}

export async function createReport(
  user: SessionUser,
  input: z.infer<typeof reportSchema>,
): Promise<{ id: string }> {
  const { projects, comments, users, reports } = await collections();
  const reporterId = new ObjectId(user.id);
  const targetId = new ObjectId(input.targetId);
  let targetOwnerId: ObjectId | null = null;
  if (input.targetType === "project") {
    const project = await projects.findOne({ _id: targetId, status: "published" });
    if (!project) notFound("Project not found.");
    targetOwnerId = project.ownerId;
  } else if (input.targetType === "comment") {
    const comment = await comments.findOne({ _id: targetId, status: "active" });
    if (!comment) notFound("Comment not found.");
    targetOwnerId = comment.authorId;
  } else {
    const target = await users.findOne({ _id: targetId });
    if (!target) notFound("User not found.");
    targetOwnerId = target._id;
  }
  if (targetOwnerId?.equals(reporterId)) {
    throw new ApiError(422, "SELF_REPORT", "You cannot report your own content.");
  }
  const existing = await reports.findOne({
    reporterId,
    targetType: input.targetType,
    targetId,
    status: "open",
  });
  if (existing) {
    throw new ApiError(409, "ALREADY_REPORTED", "You already have an open report for this.");
  }
  const doc: ReportDoc = {
    _id: new ObjectId(),
    reporterId,
    targetType: input.targetType,
    targetId,
    reason: input.reason,
    details: input.details,
    status: "open",
    moderatorId: null,
    moderatorNote: "",
    resolvedAt: null,
    createdAt: new Date(),
  };
  await reports.insertOne(doc);
  return { id: doc._id.toHexString() };
}

export async function listReports(options: {
  status?: "open" | "resolved" | "dismissed" | "all";
  page?: number;
  pageSize?: number;
}): Promise<{ reports: AdminReportRow[]; total: number; hasMore: boolean }> {
  const { reports, users, projects, comments } = await collections();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(50, options.pageSize ?? 20);
  const filter: Filter<ReportDoc> =
    options.status && options.status !== "all" ? { status: options.status } : {};
  const [docs, total] = await Promise.all([
    reports
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray(),
    reports.countDocuments(filter),
  ]);

  const reporterIds = docs.map((doc) => doc.reporterId);
  const reporterDocs = reporterIds.length
    ? await users
        .find(
          { _id: { $in: reporterIds } },
          { projection: { username: 1, displayName: 1, avatarUrl: 1, bio: 1, isSample: 1 } },
        )
        .toArray()
    : [];
  const reporterMap = new Map(
    reporterDocs.map((user) => [user._id.toHexString(), user]),
  );

  const projectIds = docs
    .filter((doc) => doc.targetType === "project")
    .map((doc) => doc.targetId);
  const commentIds = docs
    .filter((doc) => doc.targetType === "comment")
    .map((doc) => doc.targetId);
  const userIds = docs
    .filter((doc) => doc.targetType === "user")
    .map((doc) => doc.targetId);

  const [targetProjects, targetComments, targetUsers] = await Promise.all([
    projectIds.length ? projects.find({ _id: { $in: projectIds } }).toArray() : [],
    commentIds.length ? comments.find({ _id: { $in: commentIds } }).toArray() : [],
    userIds.length ? users.find({ _id: { $in: userIds } }).toArray() : [],
  ]);
  const projectMap = new Map(
    targetProjects.map((project) => [project._id.toHexString(), project]),
  );
  const commentMap = new Map(
    targetComments.map((comment) => [comment._id.toHexString(), comment]),
  );
  const userMap = new Map(targetUsers.map((user) => [user._id.toHexString(), user]));

  const commentProjectIds = targetComments.map((comment) => comment.targetId);
  const commentProjects = commentProjectIds.length
    ? await projects.find({ _id: { $in: commentProjectIds } }).toArray()
    : [];
  const commentProjectMap = new Map(
    commentProjects.map((project) => [project._id.toHexString(), project]),
  );

  const authorIds: ObjectId[] = [];
  for (const project of targetProjects) authorIds.push(project.ownerId);
  for (const comment of targetComments) authorIds.push(comment.authorId);
  for (const user of targetUsers) authorIds.push(user._id);
  const authorDocs = authorIds.length
    ? await users
        .find(
          { _id: { $in: authorIds } },
          { projection: { username: 1, displayName: 1, avatarUrl: 1, bio: 1, isSample: 1 } },
        )
        .toArray()
    : [];
  const authorMap = new Map(
    authorDocs.map((author) => [author._id.toHexString(), author]),
  );

  return {
    reports: docs.map((doc) => {
      let targetLabel = "Unknown target";
      let targetExcerpt = "";
      let targetHref: string | null = null;
      let targetAuthor: ReturnType<typeof toAuthorView> | null = null;
      if (doc.targetType === "project") {
        const project = projectMap.get(doc.targetId.toHexString());
        if (project) {
          targetLabel = project.title;
          targetExcerpt = project.tagline;
          targetHref = `/project/${project.slug}`;
          targetAuthor = toAuthorView(authorMap.get(project.ownerId.toHexString()));
        }
      } else if (doc.targetType === "comment") {
        const comment = commentMap.get(doc.targetId.toHexString());
        if (comment) {
          targetLabel = "Comment";
          targetExcerpt = comment.body.slice(0, 240);
          const project = commentProjectMap.get(comment.targetId.toHexString());
          targetHref = project ? `/project/${project.slug}#comment-${comment._id.toHexString()}` : null;
          targetAuthor = toAuthorView(authorMap.get(comment.authorId.toHexString()));
        }
      } else {
        const target = userMap.get(doc.targetId.toHexString());
        if (target) {
          targetLabel = `@${target.username}`;
          targetExcerpt = target.bio || "Developer profile";
          targetHref = `/u/${target.username}`;
          targetAuthor = toAuthorView(target);
        }
      }
      return {
        id: doc._id.toHexString(),
        reason: doc.reason,
        details: doc.details ?? "",
        status: doc.status,
        createdAt: iso(doc.createdAt)!,
        resolvedAt: iso(doc.resolvedAt ?? null),
        reporter: toAuthorView(reporterMap.get(doc.reporterId.toHexString())),
        targetType: doc.targetType,
        targetId: doc.targetId.toHexString(),
        targetLabel,
        targetExcerpt,
        targetHref,
        targetAuthor,
        moderatorNote: doc.moderatorNote ?? "",
      };
    }),
    total,
    hasMore: page * pageSize < total,
  };
}

export async function adminReportAction(
  reportId: ObjectId,
  admin: SessionUser,
  input: z.infer<typeof adminReportActionSchema>,
): Promise<void> {
  const { reports, projects, comments, users } = await collections();
  const report = await reports.findOne({ _id: reportId });
  if (!report) notFound("Report not found.");
  const adminId = new ObjectId(admin.id);
  let resolvedStatus: ReportDoc["status"] = "resolved";

  if (input.action === "dismiss") resolvedStatus = "dismissed";

  if (input.action === "hide_target") {
    if (report.targetType === "project") {
      await projects.updateOne(
        { _id: report.targetId },
        { $set: { moderationStatus: "hidden", updatedAt: new Date() } },
      );
      const project = await projects.findOne({ _id: report.targetId });
      if (project) {
        await createNotification({
          recipientId: project.ownerId,
          actorId: adminId,
          type: "moderation",
          targetType: "project",
          targetId: project._id,
          projectId: project._id,
          href: `/project/${project.slug}`,
          message: `A moderator hid your project "${project.title}" pending review.`,
          dedupe: true,
        });
      }
    } else if (report.targetType === "comment") {
      const comment = await comments.findOne({ _id: report.targetId, status: "active" });
      if (comment) {
        const project = await projects.findOne({ _id: comment.targetId });
        const inc: Record<string, number> = { commentCount: -1 };
        if (comment.helpfulBy.length) inc.helpfulCount = -comment.helpfulBy.length;
        if (comment.resolved) inc.resolvedCount = -1;
        if (project) {
          if (Object.keys(inc).length) {
            await projects.updateOne({ _id: project._id }, { $inc: inc });
          }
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
            { _id: comment._id },
            { $set: { status: "hidden", updatedAt: new Date() } },
          );
          await createNotification({
            recipientId: comment.authorId,
            actorId: adminId,
            type: "moderation",
            targetType: "comment",
            targetId: comment._id,
            projectId: project._id,
            href: `/project/${project.slug}`,
            message: `A moderator hid your comment on ${project.title}.`,
            dedupe: true,
          });
        }
      }
    } else if (report.targetType === "user") {
      await suspendUser(report.targetId, adminId, "Reported content");
    }
  }

  if (input.action === "suspend_author") {
    let authorId: ObjectId | null = null;
    if (report.targetType === "project") {
      const project = await projects.findOne({ _id: report.targetId });
      authorId = project?.ownerId ?? null;
    } else if (report.targetType === "comment") {
      const comment = await comments.findOne({ _id: report.targetId });
      authorId = comment?.authorId ?? null;
    } else {
      authorId = report.targetId;
    }
    if (authorId) {
      if (authorId.equals(adminId)) {
        throw new ApiError(422, "SELF_MODERATION", "You cannot suspend yourself.");
      }
      await suspendUser(authorId, adminId, "Reported content");
    }
  }

  await reports.updateOne(
    { _id: reportId },
    {
      $set: {
        status: resolvedStatus,
        moderatorId: adminId,
        moderatorNote: input.note ?? "",
        resolvedAt: new Date(),
      },
    },
  );
  await audit({
    moderatorId: adminId,
    action: `report.${input.action}`,
    targetType: "report",
    targetId: reportId,
    note: input.note,
    metadata: {
      reportedTargetType: report.targetType,
      reportedTargetId: report.targetId.toHexString(),
    },
  });
}

async function suspendUser(
  userId: ObjectId,
  moderatorId: ObjectId,
  reason: string,
): Promise<void> {
  const { users } = await collections();
  const target = await users.findOne({ _id: userId });
  if (!target) notFound("User not found.");
  await users.updateOne(
    { _id: userId },
    { $set: { status: "suspended", updatedAt: new Date() } },
  );
  await revokeUserSessions(userId);
  await createNotification({
    recipientId: userId,
    actorId: moderatorId,
    type: "moderation",
    targetType: "user",
    targetId: userId,
    href: "/about",
    message: `Your account was suspended: ${reason}.`,
    dedupe: true,
  });
}

export async function listAdminUsers(options: {
  q?: string;
  status?: "all" | "active" | "suspended";
  page?: number;
}): Promise<{ users: AdminUserRow[]; total: number; hasMore: boolean }> {
  const { users } = await collections();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = 25;
  const filter: Filter<UserDoc> = {};
  if (options.status && options.status !== "all") filter.status = options.status;
  if (options.q) {
    const escaped = options.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ username: regex }, { displayName: regex }, { email: regex }];
  }
  const [docs, total] = await Promise.all([
    users
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray(),
    users.countDocuments(filter),
  ]);
  return {
    users: docs.map((user) => ({
      id: user._id.toHexString(),
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      role: user.role,
      status: user.status,
      projectCount: user.projectCount,
      followerCount: user.followerCount,
      isSample: user.isSample,
      createdAt: iso(user.createdAt)!,
    })),
    total,
    hasMore: page * pageSize < total,
  };
}

export async function adminUserAction(
  targetId: ObjectId,
  admin: SessionUser,
  input: z.infer<typeof adminUserActionSchema>,
): Promise<void> {
  const { users } = await collections();
  const adminId = new ObjectId(admin.id);
  if (targetId.equals(adminId) && (input.action === "suspend" || input.action.startsWith("make_"))) {
    throw new ApiError(422, "SELF_MODERATION", "You cannot change your own role or status.");
  }
  const target = await users.findOne({ _id: targetId });
  if (!target) notFound("User not found.");
  const set: Partial<UserDoc> = { updatedAt: new Date() };
  if (input.action === "suspend") set.status = "suspended";
  if (input.action === "restore") set.status = "active";
  if (input.action === "make_admin") set.role = "admin";
  if (input.action === "make_user") {
    if (target.role === "admin") {
      const adminCount = await users.countDocuments({ role: "admin", status: "active" });
      if (adminCount <= 1) {
        throw new ApiError(409, "LAST_ADMIN", "There must be at least one active administrator.");
      }
    }
    set.role = "user";
  }
  await users.updateOne({ _id: targetId }, { $set: set });
  if (input.action === "suspend") await revokeUserSessions(targetId);
  if (input.action === "suspend" || input.action === "restore") {
    await createNotification({
      recipientId: targetId,
      actorId: adminId,
      type: "moderation",
      targetType: "user",
      targetId,
      href: "/about",
      message:
        input.action === "suspend"
          ? `Your account was suspended${input.note ? `: ${input.note}` : "."}`
          : "Your account was restored.",
      dedupe: true,
    });
  }
  await audit({
    moderatorId: adminId,
    action: `user.${input.action}`,
    targetType: "user",
    targetId,
    note: input.note,
    metadata: { previousStatus: target.status, previousRole: target.role },
  });
}

export async function listAdminProjects(options: {
  q?: string;
  status?: "all" | "published" | "draft" | "archived" | "deleted" | "hidden";
  page?: number;
}): Promise<{ projects: AdminProjectRow[]; total: number; hasMore: boolean }> {
  const { projects, users } = await collections();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = 25;
  const filter: Filter<ProjectDoc> = {};
  if (options.status === "hidden") {
    filter.moderationStatus = "hidden";
  } else if (options.status && options.status !== "all") {
    filter.status = options.status;
  }
  if (options.q) {
    const escaped = options.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.title = new RegExp(escaped, "i");
  }
  const [docs, total] = await Promise.all([
    projects
      .find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray(),
    projects.countDocuments(filter),
  ]);
  const owners = docs.length
    ? await users
        .find(
          { _id: { $in: docs.map((project) => project.ownerId) } },
          { projection: { username: 1, displayName: 1, avatarUrl: 1, bio: 1, isSample: 1 } },
        )
        .toArray()
    : [];
  const ownerMap = new Map(owners.map((owner) => [owner._id.toHexString(), owner]));
  return {
    projects: docs.map((project) => ({
      id: project._id.toHexString(),
      slug: project.slug,
      title: project.title,
      status: project.status,
      visibility: project.visibility,
      moderationStatus: project.moderationStatus,
      stage: project.stage,
      voteScore: project.voteScore,
      commentCount: project.commentCount,
      owner: toAuthorView(ownerMap.get(project.ownerId.toHexString())),
      updatedAt: iso(project.updatedAt)!,
      isSample: project.isSample,
    })),
    total,
    hasMore: page * pageSize < total,
  };
}

export async function adminProjectAction(
  targetId: ObjectId,
  admin: SessionUser,
  input: z.infer<typeof adminProjectActionSchema>,
): Promise<void> {
  const { projects } = await collections();
  const adminId = new ObjectId(admin.id);
  const project = await projects.findOne({ _id: targetId });
  if (!project) notFound("Project not found.");
  const set: Partial<ProjectDoc> = { updatedAt: new Date() };
  if (input.action === "hide") set.moderationStatus = "hidden";
  if (input.action === "restore") {
    set.moderationStatus = "visible";
    if (project.status === "deleted") set.status = "archived";
  }
  if (input.action === "archive") set.status = "archived";
  await projects.updateOne({ _id: targetId }, { $set: set });
  await createNotification({
    recipientId: project.ownerId,
    actorId: adminId,
    type: "moderation",
    targetType: "project",
    targetId,
    projectId: targetId,
    href: `/project/${project.slug}`,
    message:
      input.action === "hide"
        ? `A moderator hid your project "${project.title}".`
        : input.action === "restore"
          ? `Your project "${project.title}" was restored.`
          : `A moderator archived your project "${project.title}".`,
    dedupe: true,
  });
  await audit({
    moderatorId: adminId,
    action: `project.${input.action}`,
    targetType: "project",
    targetId,
    note: input.note,
    metadata: { previousModerationStatus: project.moderationStatus, previousStatus: project.status },
  });
}

export async function getAdminOverview() {
  const { reports, users, projects, comments, moderationActions } = await collections();
  const [openReports, totalUsers, publishedProjects, hiddenProjects, hiddenComments, recentReports, recentActions] =
    await Promise.all([
      reports.countDocuments({ status: "open" }),
      users.countDocuments(),
      projects.countDocuments({ status: "published" }),
      projects.countDocuments({ moderationStatus: "hidden" }),
      comments.countDocuments({ status: "hidden" }),
      listReports({ status: "open", page: 1, pageSize: 5 }),
      moderationActions
        .find({})
        .sort({ createdAt: -1 })
        .limit(8)
        .toArray(),
    ]);
  const moderatorIds = recentActions.map((action) => action.moderatorId);
  const moderators = moderatorIds.length
    ? await users
        .find(
          { _id: { $in: moderatorIds } },
          { projection: { username: 1, displayName: 1, avatarUrl: 1, bio: 1, isSample: 1 } },
        )
        .toArray()
    : [];
  const moderatorMap = new Map(
    moderators.map((user) => [user._id.toHexString(), user]),
  );
  return {
    openReports,
    totalUsers,
    publishedProjects,
    hiddenProjects,
    hiddenComments,
    recentReports: recentReports.reports,
    recentActions: recentActions.map((action: ModerationActionDoc) => ({
      id: action._id.toHexString(),
      action: action.action,
      targetType: action.targetType,
      targetId: action.targetId.toHexString(),
      note: action.note ?? "",
      createdAt: iso(action.createdAt)!,
      moderator: toAuthorView(moderatorMap.get(action.moderatorId.toHexString())),
    })),
    storageMode: process.env.S3_BUCKET ? "s3" : "local",
  };
}

export async function requireAdminAction(actor: SessionUser): Promise<void> {
  if (actor.role !== "admin") forbidden("Administrator access is required.");
}

export type AdminTarget =
  | { type: "project"; doc: ProjectDoc }
  | { type: "comment"; doc: CommentDoc }
  | { type: "user"; doc: UserDoc };
