import { ObjectId } from "mongodb";
import { ApiError, notFound } from "@/lib/api";
import { collections } from "@/lib/db";
import type { SessionUser } from "@/lib/types";
import { createNotification } from "./notifications";

export async function followUser(
  follower: SessionUser,
  targetId: ObjectId,
): Promise<{ following: boolean; followerCount: number }> {
  const followerId = new ObjectId(follower.id);
  if (followerId.equals(targetId)) {
    throw new ApiError(422, "SELF_FOLLOW", "You cannot follow yourself.");
  }
  const { users, follows } = await collections();
  const target = await users.findOne({ _id: targetId, status: "active" });
  if (!target) notFound("That developer could not be found.");
  const result = await follows.updateOne(
    { followerId, followingId: targetId },
    {
      $setOnInsert: {
        followerId,
        followingId: targetId,
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );
  if (result.upsertedCount > 0) {
    await Promise.all([
      users.updateOne({ _id: followerId }, { $inc: { followingCount: 1 } }),
      users.updateOne({ _id: targetId }, { $inc: { followerCount: 1 } }),
      createNotification({
        recipientId: targetId,
        actorId: followerId,
        type: "follow",
        targetType: "user",
        targetId: followerId,
        href: `/u/${follower.username}`,
        message: `${follower.username} started following you.`,
        dedupe: true,
      }),
    ]);
  }
  const updated = await users.findOne(
    { _id: targetId },
    { projection: { followerCount: 1 } },
  );
  return { following: true, followerCount: updated?.followerCount ?? target.followerCount + 1 };
}

export async function unfollowUser(
  follower: SessionUser,
  targetId: ObjectId,
): Promise<{ following: boolean; followerCount: number }> {
  const followerId = new ObjectId(follower.id);
  const { users, follows } = await collections();
  const deleted = await follows.deleteOne({
    followerId,
    followingId: targetId,
  });
  if (deleted.deletedCount > 0) {
    await Promise.all([
      users.updateOne(
        { _id: followerId, followingCount: { $gt: 0 } },
        { $inc: { followingCount: -1 } },
      ),
      users.updateOne(
        { _id: targetId, followerCount: { $gt: 0 } },
        { $inc: { followerCount: -1 } },
      ),
    ]);
  }
  const target = await users.findOne(
    { _id: targetId },
    { projection: { followerCount: 1 } },
  );
  return { following: false, followerCount: target?.followerCount ?? 0 };
}

export async function isFollowing(
  followerId: ObjectId,
  targetId: ObjectId,
): Promise<boolean> {
  const { follows } = await collections();
  return Boolean(
    await follows.findOne(
      { followerId, followingId: targetId },
      { projection: { _id: 1 } },
    ),
  );
}

export async function getFollowingIds(followerId: ObjectId): Promise<ObjectId[]> {
  const { follows } = await collections();
  const rows = await follows
    .find({ followerId }, { projection: { followingId: 1 } })
    .toArray();
  return rows.map((row) => row.followingId);
}
