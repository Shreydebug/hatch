import { ObjectId } from "mongodb";
import { ApiError, forbidden, notFound } from "@/lib/api";
import {
  destroyAllSessions,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { collections } from "@/lib/db";
import { iso } from "@/lib/format";
import type {
  ProfileStats,
  ProfileView,
  PublicUser,
  SessionUser,
  UserDoc,
} from "@/lib/types";
import type { z } from "zod";
import type { settingsSchema } from "@/lib/validation";
import { getProjectsByOwner } from "./projects";
import { isFollowing } from "./follows";
import { toAssetView, toAuthorView } from "./presenters";

export function toPublicUser(user: UserDoc): PublicUser {
  return {
    id: user._id.toHexString(),
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl ?? null,
    bio: user.bio,
    website: user.website,
    location: user.location,
    skills: user.skills ?? [],
    interests: user.interests ?? [],
    profileVisibility: user.profileVisibility,
    projectCount: user.projectCount,
    followerCount: user.followerCount,
    followingCount: user.followingCount,
    helpfulReceivedCount: user.helpfulReceivedCount,
    resolvedFeedbackCount: user.resolvedFeedbackCount,
    isSample: user.isSample,
    createdAt: iso(user.createdAt)!,
  };
}

export async function getUserByUsername(username: string): Promise<UserDoc | null> {
  const { users } = await collections();
  return users.findOne({ usernameLower: username.toLowerCase() });
}

export async function getUserById(id: ObjectId): Promise<UserDoc | null> {
  const { users } = await collections();
  return users.findOne({ _id: id });
}

export async function getProfile(
  username: string,
  viewer?: SessionUser | null,
  page = 1,
): Promise<ProfileView | null> {
  const { users, projects, comments } = await collections();
  const user = await users.findOne({ usernameLower: username.toLowerCase() });
  if (!user) return null;

  const viewerId = viewer ? new ObjectId(viewer.id) : null;
  const isSelf = viewerId ? user._id.equals(viewerId) : false;
  const isAdmin = viewer?.role === "admin";
  const isPrivate = user.profileVisibility === "private" && !isSelf && !isAdmin;

  const [publishedTotal, votesAgg, commentTotal] = await Promise.all([
    projects.countDocuments({
      ownerId: user._id,
      status: "published",
      visibility: "public",
      moderationStatus: "visible",
    }),
    projects
      .aggregate<{ _id: null; votes: number }>([
        {
          $match: {
            ownerId: user._id,
            status: "published",
            moderationStatus: "visible",
          },
        },
        { $group: { _id: null, votes: { $sum: "$voteScore" } } },
      ])
      .toArray(),
    comments.countDocuments({ authorId: user._id, status: "active" }),
  ]);

  const stats: ProfileStats = {
    projects: publishedTotal,
    votesReceived: votesAgg[0]?.votes ?? 0,
    helpfulReviews: user.helpfulReceivedCount,
    resolvedFeedback: user.resolvedFeedbackCount,
    comments: commentTotal,
    followers: user.followerCount,
    following: user.followingCount,
  };

  const viewerFollowing =
    viewerId && !isSelf ? await isFollowing(viewerId, user._id) : false;

  const badges: ProfileView["badges"] = [];
  if (publishedTotal >= 1) {
    badges.push({
      label: "First hatch",
      description: "Published a first project to the community.",
    });
  }
  if (publishedTotal >= 3) {
    badges.push({
      label: "Serial builder",
      description: "Published three or more projects.",
    });
  }
  if (user.helpfulReceivedCount >= 5) {
    badges.push({
      label: "Signal",
      description: "Five or more pieces of feedback marked helpful by builders.",
    });
  }
  if (user.resolvedFeedbackCount >= 3) {
    badges.push({
      label: "Iterative",
      description: "Three or more suggestions resolved or linked to iterations.",
    });
  }

  if (isPrivate) {
    return {
      user: toPublicUser(user),
      stats,
      projects: [],
      projectsTotal: 0,
      helpfulComments: [],
      activity: [],
      viewerIsSelf: isSelf,
      viewerIsFollowing: viewerFollowing,
      isPrivate: true,
      badges: [],
    };
  }

  const projectPage = await getProjectsByOwner(user._id, page, viewerId);

  const helpfulDocs = await comments
    .find({
      authorId: user._id,
      status: "active",
      helpfulCount: { $gt: 0 },
    })
    .sort({ helpfulCount: -1, createdAt: -1 })
    .limit(10)
    .toArray();
  const activityDocs = await comments
    .find({ authorId: user._id, status: "active" })
    .sort({ createdAt: -1 })
    .limit(8)
    .toArray();

  const relatedProjectIds = [
    ...new Set(
      [...helpfulDocs, ...activityDocs].map((comment) =>
        comment.targetId.toHexString(),
      ),
    ),
  ].map((id) => new ObjectId(id));
  const relatedProjects = relatedProjectIds.length
    ? await projects
        .find(
          {
            _id: { $in: relatedProjectIds },
            status: "published",
            moderationStatus: "visible",
          },
          { projection: { slug: 1, title: 1 } },
        )
        .toArray()
    : [];
  const projectMap = new Map(
    relatedProjects.map((project) => [project._id.toHexString(), project]),
  );

  return {
    user: toPublicUser(user),
    stats,
    projects: projectPage.projects,
    projectsTotal: projectPage.total,
    helpfulComments: helpfulDocs
      .map((comment) => {
        const project = projectMap.get(comment.targetId.toHexString());
        if (!project) return null;
        return {
          id: comment._id.toHexString(),
          body: comment.body,
          score: comment.score,
          createdAt: iso(comment.createdAt)!,
          project: { slug: project.slug, title: project.title },
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)),
    activity: activityDocs
      .map((comment) => {
        const project = projectMap.get(comment.targetId.toHexString());
        if (!project) return null;
        return {
          id: comment._id.toHexString(),
          body: comment.body,
          createdAt: iso(comment.createdAt)!,
          project: { slug: project.slug, title: project.title },
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)),
    viewerIsSelf: isSelf,
    viewerIsFollowing: viewerFollowing,
    isPrivate: false,
    badges,
  };
}

export async function updateProfile(
  user: SessionUser,
  input: z.infer<typeof settingsSchema>,
): Promise<UserDoc> {
  const { users, assets } = await collections();
  const userId = new ObjectId(user.id);
  const existing = await users.findOne({ _id: userId });
  if (!existing) notFound("Account not found.");
  const set: Partial<UserDoc> = {
    displayName: input.displayName.trim(),
    bio: input.bio.trim(),
    website: input.website,
    location: input.location,
    skills: input.skills,
    interests: input.interests,
    profileVisibility: input.profileVisibility,
    updatedAt: new Date(),
  };
  if (input.avatarAssetId !== undefined) {
    if (input.avatarAssetId === null) {
      set.avatarAssetId = null;
      set.avatarUrl = null;
    } else {
      const asset = await assets.findOne({
        _id: new ObjectId(input.avatarAssetId),
        ownerId: userId,
      });
      if (!asset || asset.assetType !== "avatar") {
        throw new ApiError(
          422,
          "INVALID_AVATAR",
          "Upload an image in the avatar field before saving it.",
        );
      }
      set.avatarAssetId = asset._id;
      set.avatarUrl = `/api/media/${asset._id.toHexString()}`;
    }
  }
  const updated = await users.findOneAndUpdate(
    { _id: userId },
    { $set: set },
    { returnDocument: "after" },
  );
  if (!updated) notFound("Account not found.");
  return updated;
}

export async function changePassword(
  user: SessionUser,
  currentPassword: string,
  newPassword: string,
  currentToken: string | null,
): Promise<void> {
  const { users } = await collections();
  const userId = new ObjectId(user.id);
  const doc = await users.findOne({ _id: userId });
  if (!doc) notFound("Account not found.");
  const valid = await verifyPassword(currentPassword, doc.passwordHash);
  if (!valid) {
    throw new ApiError(422, "WRONG_PASSWORD", "Your current password is incorrect.", {
      currentPassword: "That password is incorrect.",
    });
  }
  if (await verifyPassword(newPassword, doc.passwordHash)) {
    throw new ApiError(422, "SAME_PASSWORD", "Choose a password you have not used here.");
  }
  await users.updateOne(
    { _id: userId },
    { $set: { passwordHash: await hashPassword(newPassword), updatedAt: new Date() } },
  );
  await destroyAllSessions(userId, currentToken ?? undefined);
}

export async function searchUsers(q: string, limit = 5) {
  const { users } = await collections();
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "i");
  const docs = await users
    .find(
      {
        status: "active",
        profileVisibility: "public",
        $or: [{ username: regex }, { displayName: regex }, { skills: regex }],
      },
      {
        projection: {
          username: 1,
          displayName: 1,
          avatarUrl: 1,
          bio: 1,
          isSample: 1,
        },
        limit,
      },
    )
    .toArray();
  return docs.map((doc) => ({
    ...toAuthorView(doc),
    bio: doc.bio,
  }));
}

export async function getSettingsUser(user: SessionUser) {
  const { users, assets } = await collections();
  const doc = await users.findOne({ _id: new ObjectId(user.id) });
  if (!doc) notFound("Account not found.");
  let avatar = null;
  if (doc.avatarAssetId) {
    const asset = await assets.findOne({ _id: doc.avatarAssetId });
    avatar = toAssetView(asset);
  }
  return {
    user: toPublicUser(doc),
    email: doc.email,
    avatar,
    skills: doc.skills ?? [],
    interests: doc.interests ?? [],
    profileVisibility: doc.profileVisibility,
  };
}

export async function assertCanEditUserProfile(
  actor: SessionUser,
  targetUserId: ObjectId,
): Promise<void> {
  if (new ObjectId(actor.id).equals(targetUserId)) return;
  if (actor.role === "admin") return;
  forbidden("You can only edit your own profile.");
}
