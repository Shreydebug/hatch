import { ObjectId } from "mongodb";
import { collections } from "@/lib/db";
import { iso } from "@/lib/format";
import type {
  AuthorView,
  NotificationDoc,
  NotificationType,
  NotificationView,
} from "@/lib/types";
import { toAuthorView } from "./presenters";

export async function createNotification(input: {
  recipientId: ObjectId;
  actorId?: ObjectId | null;
  type: NotificationType;
  targetType: NotificationDoc["targetType"];
  targetId?: ObjectId | null;
  projectId?: ObjectId | null;
  href: string;
  message: string;
  dedupe?: boolean;
  dedupeMessage?: boolean;
}): Promise<void> {
  if (input.actorId && input.recipientId.equals(input.actorId)) return;
  const { notifications } = await collections();
  if (input.dedupe) {
    const existing = await notifications.findOne({
      recipientId: input.recipientId,
      type: input.type,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      ...(input.actorId ? { actorId: input.actorId } : {}),
      ...(input.dedupeMessage ? { message: input.message } : {}),
    });
    if (existing) return;
  }
  try {
    await notifications.insertOne({
      _id: new ObjectId(),
      recipientId: input.recipientId,
      actorId: input.actorId ?? null,
      type: input.type,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      projectId: input.projectId ?? null,
      href: input.href,
      message: input.message,
      readAt: null,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("[hatch] notification insert failed", error);
  }
}

export async function notifyMentions(input: {
  body: string;
  actor: { id: string; username: string };
  project: { _id: ObjectId; slug: string; title: string };
  commentId: ObjectId;
  excludeIds?: ObjectId[];
}): Promise<void> {
  const { users } = await collections();
  const matches = input.body.matchAll(/(^|[^\w@])@([a-zA-Z0-9_]{3,30})\b/g);
  const usernames: string[] = [];
  for (const match of matches) {
    const name = match[2]!.toLowerCase();
    if (!usernames.includes(name)) usernames.push(name);
    if (usernames.length >= 5) break;
  }
  if (!usernames.length) return;
  const mentioned = await users
    .find(
      { usernameLower: { $in: usernames }, status: "active" },
      { projection: { _id: 1 } },
    )
    .toArray();
  const actorId = new ObjectId(input.actor.id);
  const excluded = new Set(
    [actorId, ...(input.excludeIds ?? [])].map((id) => id.toHexString()),
  );
  for (const user of mentioned) {
    if (excluded.has(user._id.toHexString())) continue;
    await createNotification({
      recipientId: user._id,
      actorId,
      type: "mention",
      targetType: "comment",
      targetId: input.commentId,
      projectId: input.project._id,
      href: `/project/${input.project.slug}#comment-${input.commentId.toHexString()}`,
      message: `${input.actor.username} mentioned you in ${input.project.title}.`,
      dedupe: true,
    });
  }
}

export async function listNotifications(
  recipientId: ObjectId,
  options: { page: number; unreadOnly?: boolean; pageSize?: number },
): Promise<{
  notifications: NotificationView[];
  total: number;
  hasMore: boolean;
  unread: number;
}> {
  const { notifications, users } = await collections();
  const page = Math.max(1, options.page || 1);
  const pageSize = Math.min(50, Math.max(1, options.pageSize ?? 20));
  const filter = {
    recipientId,
    ...(options.unreadOnly ? { readAt: null } : {}),
  };
  const [docs, total, unread] = await Promise.all([
    notifications
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray(),
    notifications.countDocuments(filter),
    notifications.countDocuments({ recipientId, readAt: null }),
  ]);
  const actorIds = docs
    .map((doc) => doc.actorId)
    .filter((id): id is ObjectId => Boolean(id));
  const actors = actorIds.length
    ? await users
        .find(
          { _id: { $in: [...new Set(actorIds.map((id) => id.toHexString()))].map((id) => new ObjectId(id)) } },
          { projection: { username: 1, displayName: 1, avatarUrl: 1, bio: 1, isSample: 1 } },
        )
        .toArray()
    : [];
  const actorMap = new Map(actors.map((actor) => [actor._id.toHexString(), actor]));

  return {
    notifications: docs.map((doc) => ({
      id: doc._id.toHexString(),
      type: doc.type,
      message: doc.message,
      href: doc.href,
      readAt: iso(doc.readAt ?? null),
      createdAt: iso(doc.createdAt)!,
      actor: doc.actorId
        ? toAuthorView(actorMap.get(doc.actorId.toHexString()))
        : null,
    })),
    total,
    hasMore: page * pageSize < total,
    unread,
  };
}

export async function unreadNotificationCount(recipientId: ObjectId): Promise<number> {
  const { notifications } = await collections();
  return notifications.countDocuments({ recipientId, readAt: null });
}

export async function markNotificationRead(
  notificationId: ObjectId,
  recipientId: ObjectId,
): Promise<boolean> {
  const { notifications } = await collections();
  const result = await notifications.updateOne(
    { _id: notificationId, recipientId },
    { $set: { readAt: new Date() } },
  );
  return result.matchedCount > 0;
}

export async function markAllNotificationsRead(recipientId: ObjectId): Promise<number> {
  const { notifications } = await collections();
  const result = await notifications.updateMany(
    { recipientId, readAt: null },
    { $set: { readAt: new Date() } },
  );
  return result.modifiedCount;
}

export type Actor = AuthorView;
