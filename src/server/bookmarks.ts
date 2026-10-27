import { ObjectId } from "mongodb";
import { notFound } from "@/lib/api";
import { collections } from "@/lib/db";
import type { ProjectCardView, SessionUser } from "@/lib/types";
import { buildProjectCards } from "./presenters";

export async function setBookmark(
  user: SessionUser,
  projectId: ObjectId,
): Promise<{ bookmarked: boolean; bookmarkCount: number }> {
  const { projects, bookmarks } = await collections();
  const project = await projects.findOne({
    _id: projectId,
    status: "published",
    moderationStatus: "visible",
  });
  if (!project) notFound("Project not found.");
  const userId = new ObjectId(user.id);
  const result = await bookmarks.updateOne(
    { userId, targetType: "project", targetId: projectId },
    {
      $setOnInsert: {
        userId,
        targetType: "project",
        targetId: projectId,
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );
  if (result.upsertedCount > 0) {
    await projects.updateOne({ _id: projectId }, { $inc: { bookmarkCount: 1 } });
  }
  const updated = await projects.findOne(
    { _id: projectId },
    { projection: { bookmarkCount: 1 } },
  );
  return { bookmarked: true, bookmarkCount: updated?.bookmarkCount ?? project.bookmarkCount + 1 };
}

export async function removeBookmark(
  user: SessionUser,
  projectId: ObjectId,
): Promise<{ bookmarked: boolean; bookmarkCount: number }> {
  const { projects, bookmarks } = await collections();
  const userId = new ObjectId(user.id);
  const deleted = await bookmarks.deleteOne({
    userId,
    targetType: "project",
    targetId: projectId,
  });
  if (deleted.deletedCount > 0) {
    await projects.updateOne(
      { _id: projectId, bookmarkCount: { $gt: 0 } },
      { $inc: { bookmarkCount: -1 } },
    );
  }
  const project = await projects.findOne(
    { _id: projectId },
    { projection: { bookmarkCount: 1 } },
  );
  if (!project) notFound("Project not found.");
  return { bookmarked: false, bookmarkCount: project.bookmarkCount };
}

export async function isBookmarked(
  userId: ObjectId,
  projectId: ObjectId,
): Promise<boolean> {
  const { bookmarks } = await collections();
  return Boolean(
    await bookmarks.findOne(
      { userId, targetType: "project", targetId: projectId },
      { projection: { _id: 1 } },
    ),
  );
}

export async function getSavedProjects(
  userId: ObjectId,
  page = 1,
  pageSize = 12,
): Promise<{ projects: ProjectCardView[]; total: number; hasMore: boolean }> {
  const { bookmarks, projects } = await collections();
  const filter = { userId, targetType: "project" as const };
  const total = await bookmarks.countDocuments(filter);
  const rows = await bookmarks
    .find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .toArray();
  if (!rows.length) return { projects: [], total, hasMore: false };
  const projectDocs = await projects
    .find({
      _id: { $in: rows.map((row) => row.targetId) },
      status: "published",
      moderationStatus: "visible",
    })
    .toArray();
  const byId = new Map(
    projectDocs.map((project) => [project._id.toHexString(), project]),
  );
  const ordered = rows
    .map((row) => byId.get(row.targetId.toHexString()))
    .filter((project): project is NonNullable<typeof project> => Boolean(project));
  const cards = await buildProjectCards(ordered, userId);
  const bookmarked = new Set(rows.map((row) => row.targetId.toHexString()));
  return {
    projects: cards.map((card) => ({
      ...card,
      viewerBookmarked: bookmarked.has(card.id),
    })),
    total,
    hasMore: page * pageSize < total,
  };
}
