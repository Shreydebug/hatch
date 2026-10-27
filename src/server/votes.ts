import { ObjectId, type ModifyResult } from "mongodb";
import { ApiError, forbidden, notFound } from "@/lib/api";
import { collections } from "@/lib/db";
import type { CommentDoc, ProjectDoc, SessionUser, VoteDoc } from "@/lib/types";
import { createNotification } from "./notifications";

export type VoteTarget = "project" | "comment";

type VoteResult = {
  score: number;
  viewerVote: 1 | -1 | 0;
  upvoteCount?: number;
  downvoteCount?: number;
};

async function loadTarget(
  targetType: VoteTarget,
  targetId: ObjectId,
): Promise<{ project: ProjectDoc; comment?: CommentDoc }> {
  const { projects, comments } = await collections();
  if (targetType === "project") {
    const project = await projects.findOne({ _id: targetId });
    if (!project || project.status === "deleted") notFound("Project not found.");
    if (project.status !== "published" || project.moderationStatus === "hidden") {
      throw new ApiError(409, "NOT_VOTABLE", "This project is not open for votes.");
    }
    return { project };
  }
  const comment = await comments.findOne({ _id: targetId, status: "active" });
  if (!comment) notFound("Comment not found.");
  const project = await projects.findOne({ _id: comment.targetId });
  if (!project || project.status === "deleted") notFound("Project not found.");
  if (project.status !== "published" || project.moderationStatus === "hidden") {
    throw new ApiError(409, "NOT_VOTABLE", "This discussion is not open for votes.");
  }
  return { project, comment };
}

async function updateProjectCounters(
  projectId: ObjectId,
  delta: number,
  previous: 1 | -1 | 0,
  next: 1 | -1 | 0,
) {
  const { projects } = await collections();
  const upDelta = (next === 1 ? 1 : 0) - (previous === 1 ? 1 : 0);
  const downDelta = (next === -1 ? 1 : 0) - (previous === -1 ? 1 : 0);
  if (!delta && !upDelta && !downDelta) return null;
  return projects.findOneAndUpdate(
    { _id: projectId },
    {
      $inc: {
        voteScore: delta,
        upvoteCount: upDelta,
        downvoteCount: downDelta,
      },
    },
    { returnDocument: "after" },
  );
}

async function maybeNotifyMilestone(project: ProjectDoc, ownerId: ObjectId, upvotes: number) {
  const thresholds = [10, 50, 100, 500];
  if (!thresholds.includes(upvotes)) return;
  await createNotification({
    recipientId: ownerId,
    actorId: null,
    type: "milestone",
    targetType: "project",
    targetId: project._id,
    projectId: project._id,
    href: `/project/${project.slug}`,
    message: `${project.title} reached ${upvotes} upvotes.`,
    dedupe: true,
    dedupeMessage: true,
  });
}

export async function setVote(
  user: SessionUser,
  targetType: VoteTarget,
  targetId: ObjectId,
  value: 1 | -1,
): Promise<VoteResult> {
  const userId = new ObjectId(user.id);
  const { project, comment } = await loadTarget(targetType, targetId);
  const targetOwner = targetType === "project" ? project.ownerId : comment!.authorId;
  if (targetOwner.equals(userId)) {
    forbidden("You cannot vote on your own work.");
  }

  const { votes } = await collections();
  let result: ModifyResult<VoteDoc> | null = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      result = await votes.findOneAndUpdate(
        { userId, targetType, targetId },
        {
          $set: { value, updatedAt: new Date() },
          $setOnInsert: { createdAt: new Date() },
        },
        {
          upsert: true,
          returnDocument: "before",
          includeResultMetadata: true,
        },
      );
      break;
    } catch (error) {
      const mongoError = error as { code?: number };
      if (mongoError.code !== 11000 || attempt === 2) throw error;
    }
  }
  if (!result) throw new ApiError(500, "VOTE_FAILED", "The vote could not be saved.");

  const previous = (result.value?.value ?? 0) as 1 | -1 | 0;
  const delta = value - previous;

  if (targetType === "project") {
    const updated = await updateProjectCounters(project._id, delta, previous, value);
    if (updated && value === 1) {
      await maybeNotifyMilestone(project, project.ownerId, updated.upvoteCount);
    }
    return {
      score: updated?.voteScore ?? project.voteScore,
      viewerVote: value,
      upvoteCount: updated?.upvoteCount ?? project.upvoteCount,
      downvoteCount: updated?.downvoteCount ?? project.downvoteCount,
    };
  }

  const { comments } = await collections();
  const updated = await comments.findOneAndUpdate(
    { _id: targetId, status: "active" },
    { $inc: { score: delta } },
    { returnDocument: "after" },
  );
  return {
    score: updated?.score ?? comment!.score,
    viewerVote: value,
  };
}

export async function removeVote(
  user: SessionUser,
  targetType: VoteTarget,
  targetId: ObjectId,
): Promise<VoteResult> {
  const userId = new ObjectId(user.id);
  const { project, comment } = await loadTarget(targetType, targetId);
  const { votes } = await collections();
  const existing = await votes.findOneAndDelete({ userId, targetType, targetId });
  const previous = (existing?.value ?? 0) as 1 | -1 | 0;
  if (targetType === "project") {
    const updated = await updateProjectCounters(project._id, -previous, previous, 0);
    return {
      score: updated?.voteScore ?? project.voteScore,
      viewerVote: 0,
      upvoteCount: updated?.upvoteCount ?? project.upvoteCount,
      downvoteCount: updated?.downvoteCount ?? project.downvoteCount,
    };
  }
  const { comments } = await collections();
  const updated = await comments.findOneAndUpdate(
    { _id: targetId, status: "active" },
    { $inc: { score: -previous } },
    { returnDocument: "after" },
  );
  return {
    score: updated?.score ?? comment!.score,
    viewerVote: 0,
  };
}

export async function getVoteStates(
  userId: ObjectId,
  targetType: VoteTarget,
  targetIds: ObjectId[],
): Promise<Map<string, 1 | -1>> {
  if (!targetIds.length) return new Map();
  const { votes } = await collections();
  const docs = await votes
    .find({ userId, targetType, targetId: { $in: targetIds } })
    .toArray();
  return new Map(docs.map((doc) => [doc.targetId.toHexString(), doc.value]));
}

/**
 * Rebuild denormalised vote counters from the source of truth. Used by the
 * seed script and available for operational repair.
 */
export async function reconcileProjectVoteCounters(projectId: ObjectId): Promise<void> {
  const { votes, projects } = await collections();
  const rows = await votes
    .aggregate<{ _id: number; count: number }>([
      { $match: { targetType: "project", targetId: projectId } },
      { $group: { _id: "$value", count: { $sum: 1 } } },
    ])
    .toArray();
  const up = rows.find((row) => row._id === 1)?.count ?? 0;
  const down = rows.find((row) => row._id === -1)?.count ?? 0;
  await projects.updateOne(
    { _id: projectId },
    {
      $set: {
        upvoteCount: up,
        downvoteCount: down,
        voteScore: up - down,
      },
    },
  );
}
