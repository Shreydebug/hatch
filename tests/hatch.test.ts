import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { ObjectId } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  authenticateUser,
  createSession,
  hashPassword,
  safeNextPath,
  toSessionUser,
  verifyPassword,
} from "@/lib/auth";
import { collections, closeDb, resetIndexCache } from "@/lib/db";
import {
  nullableHttpUrlSchema,
  projectCreateSchema,
  type ProjectCreateInput,
} from "@/lib/validation";
import { freshnessScore, scoreProject } from "@/lib/rank";
import type { ProjectDoc } from "@/lib/types";
import {
  createProject,
  getProjectDetail,
  getVersionsForProject,
  listFeed,
  publishIteration,
  updateProject,
} from "@/server/projects";
import {
  createComment,
  listComments,
  setCommentHelpful,
  setCommentResolved,
} from "@/server/comments";
import { setVote } from "@/server/votes";
import { setBookmark, getSavedProjects } from "@/server/bookmarks";
import { followUser } from "@/server/follows";
import { listNotifications } from "@/server/notifications";
import {
  adminReportAction,
  createReport,
  listReports,
} from "@/server/moderation";
import { changePassword } from "@/server/users";

let mongo: MongoMemoryServer | null = null;

const dbPath = path.join(process.cwd(), ".data", "test-mongo");

beforeAll(async () => {
  await rm(dbPath, { recursive: true, force: true });
  await mkdir(dbPath, { recursive: true });
  mongo = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || "8.2.6" },
    instance: {
      dbPath,
      storageEngine: "wiredTiger",
    },
  });
  process.env.MONGODB_URI = mongo.getUri();
  process.env.MONGODB_DB = "hatch_test";
});

afterAll(async () => {
  await closeDb();
  if (mongo) await mongo.stop({ doCleanup: false });
});

beforeEach(async () => {
  const { db } = await collections();
  await db.dropDatabase();
  await resetIndexCache();
});

async function registerTestUser(
  username: string,
  role: "user" | "admin" = "user",
) {
  const { registerUser } = await import("@/lib/auth");
  const user = await registerUser({
    username,
    displayName: `${username} tester`,
    email: `${username}@example.test`,
    password: "correct-horse-battery",
  });
  if (role === "admin") {
    const { users } = await collections();
    await users.updateOne({ _id: user._id }, { $set: { role } });
    user.role = role;
  }
  return { doc: user, session: toSessionUser(user) };
}

function projectPayload(overrides: Record<string, unknown> = {}) {
  return {
    title: "Test Project",
    tagline: "A test project with a real tagline.",
    description:
      "A description long enough to satisfy validation and explain what the project is for.",
    category: "frontend",
    technologies: ["TypeScript", "React"],
    stage: "prototype",
    previewType: "visual",
    feedbackRequested: true,
    feedbackPrompt: "What would you improve first?",
    visibility: "public",
    status: "published",
    versionLabel: "v1",
    changeSummary: "Initial publication.",
    ...overrides,
  };
}

function projectInput(overrides: Partial<ProjectCreateInput> = {}): ProjectCreateInput {
  return projectCreateSchema.parse(projectPayload(overrides));
}

describe("security primitives", () => {
  it("hashes passwords with scrypt and verifies them without storing plaintext", async () => {
    const hash = await hashPassword("a long development password");
    expect(hash).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(hash).not.toContain("a long development password");
    await expect(verifyPassword("a long development password", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong password", hash)).resolves.toBe(false);
  });

  it("only permits local next paths", () => {
    expect(safeNextPath("/project/field-notes")).toBe("/project/field-notes");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("/\\evil")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
  });
});

describe("password changes", () => {
  it("rehashes the password and revokes every other session", async () => {
    const { doc, session } = await registerTestUser("password");
    const current = await createSession(doc._id);
    await createSession(doc._id);

    await changePassword(
      session,
      "correct-horse-battery",
      "a-new-long-password",
      current.token,
    );

    const { users, sessions } = await collections();
    const updated = await users.findOne({ _id: doc._id });
    expect(updated).not.toBeNull();
    await expect(
      verifyPassword("a-new-long-password", updated!.passwordHash),
    ).resolves.toBe(true);
    await expect(
      verifyPassword("correct-horse-battery", updated!.passwordHash),
    ).resolves.toBe(false);
    expect(await sessions.countDocuments({ userId: doc._id })).toBe(1);
    await expect(
      authenticateUser("password", "correct-horse-battery"),
    ).resolves.toBeNull();
    await expect(
      authenticateUser("password", "a-new-long-password"),
    ).resolves.toMatchObject({ username: "password" });
  });
});

describe("validation", () => {
  it("rejects runnable previews and hosted previews without a demo URL", () => {
    const runnable = projectCreateSchema.safeParse(
      projectPayload({ previewType: "runnable" }),
    );
    expect(runnable.success).toBe(false);

    const hosted = projectCreateSchema.safeParse(
      projectPayload({ previewType: "hosted", demoUrl: undefined }),
    );
    expect(hosted.success).toBe(false);

    const hostedWithDemo = projectCreateSchema.safeParse(
      projectPayload({
        previewType: "hosted",
        demoUrl: "https://example.com/demo",
      }),
    );
    expect(hostedWithDemo.success).toBe(true);
  });

  it("requires a prompt when feedback is requested and clears blank optional URLs", () => {
    const missingPrompt = projectCreateSchema.safeParse(
      projectPayload({ feedbackRequested: true, feedbackPrompt: undefined }),
    );
    expect(missingPrompt.success).toBe(false);
    expect(nullableHttpUrlSchema.parse("")).toBeNull();
    expect(nullableHttpUrlSchema.parse("https://example.com/repo")).toBe(
      "https://example.com/repo",
    );
  });
});

describe("ranking", () => {
  it("decays freshness and never rewards a negative score", () => {
    const now = new Date("2026-01-10T00:00:00Z");
    const fresh = new Date("2026-01-09T00:00:00Z");
    const old = new Date("2025-11-01T00:00:00Z");
    expect(freshnessScore(fresh, now)).toBeGreaterThan(freshnessScore(old, now));

    const project = {
      _id: new ObjectId(),
      publishedAt: fresh,
      voteScore: -10,
      commentCount: 0,
      bookmarkCount: 0,
      helpfulCount: 0,
      resolvedCount: 0,
      technologies: ["TypeScript"],
      ownerId: new ObjectId(),
    } as ProjectDoc;
    expect(scoreProject(project, { now })).toBeGreaterThanOrEqual(0);
  });
});

describe("project lifecycle", () => {
  it("supports publishing, feedback, immutable snapshots, search, and moderation", async () => {
    const owner = await registerTestUser("owner");
    const reviewer = await registerTestUser("reviewer");
    const admin = await registerTestUser("moderator", "admin");

    const { project, versionId } = await createProject(
      projectInput(),
      owner.session,
    );
    expect(versionId).toBeTruthy();
    expect(project.isSample).toBe(false);
    expect(project.currentVersionId?.equals(versionId!)).toBe(true);

    const detail = await getProjectDetail(project.slug, owner.session);
    expect(detail?.versionLabel).toBe("v1");
    expect(detail?.viewerIsOwner).toBe(true);
    expect(detail?.feedbackPrompt).toBe("What would you improve first?");

    const vote = await setVote(reviewer.session, "project", project._id, 1);
    expect(vote).toMatchObject({ score: 1, viewerVote: 1, upvoteCount: 1 });
    await expect(
      setVote(owner.session, "project", project._id, 1),
    ).rejects.toThrow(/own work/i);

    const bookmark = await setBookmark(reviewer.session, project._id);
    expect(bookmark).toEqual({ bookmarked: true, bookmarkCount: 1 });

    const follow = await followUser(reviewer.session, owner.doc._id);
    expect(follow).toEqual({ following: true, followerCount: 1 });

    const comment = await createComment(project._id, reviewer.session, {
      body: "The first-run state needs a clearer next step.",
    });
    expect(comment.canEdit).toBe(true);

    const ownerView = await listComments(
      project._id,
      { sort: "best", page: 1, pageSize: 20 },
      owner.session,
    );
    const reviewComment = ownerView.comments.find(
      (entry) => entry.id === comment.id,
    );
    expect(reviewComment?.canMarkHelpful).toBe(true);
    expect(reviewComment?.canResolve).toBe(true);

    const helpful = await setCommentHelpful(
      new ObjectId(comment.id),
      owner.session,
      true,
    );
    expect(helpful).toEqual({ helpful: true, helpfulCount: 1 });

    const resolved = await setCommentResolved(
      new ObjectId(comment.id),
      owner.session,
      true,
    );
    expect(resolved).toEqual({ resolved: true });

    const reviewerNotifications = await listNotifications(reviewer.doc._id, {
      page: 1,
    });
    expect(
      reviewerNotifications.notifications.some(
        (notification) => notification.type === "helpful",
      ),
    ).toBe(true);
    expect(
      reviewerNotifications.notifications.some(
        (notification) => notification.type === "resolved",
      ),
    ).toBe(true);

    const iteration = await publishIteration(project._id, owner.session, {
      versionLabel: "v2",
      changeSummary: "Made the first-run state more explicit after review.",
      linkedFeedbackIds: [comment.id],
    });
    expect(iteration.versionLabel).toBe("v2");

    const versions = await getVersionsForProject(project._id);
    expect(versions.map((version) => version.versionLabel)).toEqual(["v2", "v1"]);
    expect(versions[0]?.linkedFeedback?.[0]?.id).toBe(comment.id);
    expect(versions[0]?.linkedFeedback?.[0]?.author.username).toBe("reviewer");

    const updated = await updateProject(
      project._id,
      { title: "Renamed Project" },
      owner.session,
    );
    expect(updated.title).toBe("Renamed Project");
    const versionsAfterUpdate = await getVersionsForProject(project._id);
    expect(
      versionsAfterUpdate.find((version) => version.versionLabel === "v1")?.title,
    ).toBe("Test Project");
    expect(
      versionsAfterUpdate.find((version) => version.versionLabel === "v2")?.title,
    ).toBe("Test Project");

    const search = await listFeed(
      { mode: "fresh", page: 1, q: "Renamed", sort: "relevance" },
      owner.session,
    );
    expect(search.projects.some((entry) => entry.id === project._id.toHexString())).toBe(
      true,
    );

    const saved = await getSavedProjects(reviewer.doc._id, 1, 12);
    expect(saved.projects.some((entry) => entry.id === project._id.toHexString())).toBe(
      true,
    );

    const report = await createReport(reviewer.session, {
      targetType: "project",
      targetId: project._id.toHexString(),
      reason: "misleading",
      details: "Testing the moderation queue.",
    });
    const queue = await listReports({ status: "open", page: 1 });
    expect(queue.reports.some((entry) => entry.id === report.id)).toBe(true);

    await adminReportAction(new ObjectId(report.id), admin.session, {
      action: "hide_target",
      note: "Hidden during the test.",
    });
    const ownerStillSees = await getProjectDetail(project.slug, owner.session);
    expect(ownerStillSees?.moderationStatus).toBe("hidden");
    const publicView = await getProjectDetail(project.slug, null);
    expect(publicView).toBeNull();
  });
});
