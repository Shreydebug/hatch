import { MongoClient, type Db } from "mongodb";
import type {
  BookmarkDoc,
  CommentDoc,
  FollowDoc,
  ModerationActionDoc,
  NotificationDoc,
  ProjectAssetDoc,
  ProjectDoc,
  ProjectVersionDoc,
  ReportDoc,
  SessionDoc,
  TopicDoc,
  UserDoc,
  VoteDoc,
} from "./types";

export class DbNotConfiguredError extends Error {
  code = "DB_NOT_CONFIGURED";
  constructor() {
    super(
      "MongoDB is not configured. Set MONGODB_URI in your environment, or use `npm run dev` for the local development database.",
    );
  }
}

type GlobalMongo = {
  clientPromise?: Promise<MongoClient>;
  indexesPromise?: Promise<void>;
  uri?: string;
};

const globalForMongo = globalThis as typeof globalThis & {
  __hatchMongo?: GlobalMongo;
};

if (!globalForMongo.__hatchMongo) globalForMongo.__hatchMongo = {};

export function isDbConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI);
}

export function mongoUri(): string {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new DbNotConfiguredError();
  return uri;
}

export function dbName(): string {
  return process.env.MONGODB_DB || "hatch";
}

export async function getClient(): Promise<MongoClient> {
  const uri = mongoUri();
  const state = globalForMongo.__hatchMongo!;
  if (!state.clientPromise || state.uri !== uri) {
    state.uri = uri;
    const client = new MongoClient(uri, {
      maxPoolSize: 12,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
      retryWrites: true,
    });
    state.clientPromise = client.connect().catch((error) => {
      state.clientPromise = undefined;
      throw error;
    });
  }
  return state.clientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClient();
  const db = client.db(dbName());
  const state = globalForMongo.__hatchMongo!;
  if (!state.indexesPromise) {
    state.indexesPromise = ensureIndexes(db).catch((error) => {
      state.indexesPromise = undefined;
      throw error;
    });
  }
  await state.indexesPromise;
  return db;
}

export async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection<UserDoc>("users").createIndexes([
      { key: { email: 1 }, name: "email_unique", unique: true },
      { key: { usernameLower: 1 }, name: "username_unique", unique: true },
      { key: { role: 1, status: 1 }, name: "role_status" },
      { key: { createdAt: -1 }, name: "created_desc" },
      { key: { isSample: 1 }, name: "sample" },
    ]),
    db.collection<SessionDoc>("sessions").createIndexes([
      { key: { tokenHash: 1 }, name: "token_unique", unique: true },
      { key: { userId: 1, createdAt: -1 }, name: "user_sessions" },
      { key: { expiresAt: 1 }, name: "expires_ttl", expireAfterSeconds: 0 },
    ]),
    db.collection<ProjectDoc>("projects").createIndexes([
      { key: { slug: 1 }, name: "slug_unique", unique: true },
      {
        key: { status: 1, visibility: 1, publishedAt: -1 },
        name: "public_feed",
      },
      { key: { ownerId: 1, createdAt: -1 }, name: "owner_projects" },
      { key: { category: 1, publishedAt: -1 }, name: "category_feed" },
      { key: { technologies: 1, publishedAt: -1 }, name: "technology_feed" },
      {
        key: { technologiesLower: 1, publishedAt: -1 },
        name: "technology_lower_feed",
      },
      { key: { stage: 1, publishedAt: -1 }, name: "stage_feed" },
      {
        key: { feedbackRequested: 1, publishedAt: -1 },
        name: "feedback_feed",
      },
      { key: { voteScore: -1, publishedAt: -1 }, name: "top_feed" },
      { key: { updatedAt: -1 }, name: "updated_feed" },
      {
        key: {
          title: "text",
          tagline: "text",
          description: "text",
          technologies: "text",
          category: "text",
        },
        name: "project_search",
        weights: {
          title: 10,
          tagline: 6,
          technologies: 5,
          description: 2,
          category: 2,
        },
        default_language: "english",
      },
    ]),
    db.collection<ProjectVersionDoc>("project_versions").createIndexes([
      { key: { projectId: 1, createdAt: -1 }, name: "project_versions" },
      {
        key: { projectId: 1, versionLabel: 1 },
        name: "version_label_unique",
        unique: true,
      },
      { key: { authorId: 1 }, name: "version_author" },
      { key: { "assetSnapshot.id": 1 }, name: "snapshot_assets" },
      { key: { "coverSnapshot.id": 1 }, name: "snapshot_cover" },
    ]),
    db.collection<ProjectAssetDoc>("project_assets").createIndexes([
      { key: { ownerId: 1, createdAt: -1 }, name: "owner_assets" },
      { key: { projectId: 1 }, name: "project_assets" },
      { key: { createdAt: 1 }, name: "asset_age" },
    ]),
    db.collection<VoteDoc>("votes").createIndexes([
      {
        key: { userId: 1, targetType: 1, targetId: 1 },
        name: "vote_unique",
        unique: true,
      },
      { key: { targetType: 1, targetId: 1 }, name: "target_votes" },
    ]),
    db.collection<CommentDoc>("comments").createIndexes([
      {
        key: { targetType: 1, targetId: 1, parentId: 1, createdAt: -1 },
        name: "thread",
      },
      {
        key: { targetType: 1, targetId: 1, score: -1, createdAt: -1 },
        name: "best",
      },
      { key: { authorId: 1, createdAt: -1 }, name: "author_comments" },
      { key: { targetType: 1, targetId: 1, status: 1 }, name: "status" },
      { key: { resolved: 1, targetId: 1 }, name: "resolved" },
    ]),
    db.collection<FollowDoc>("follows").createIndexes([
      {
        key: { followerId: 1, followingId: 1 },
        name: "follow_unique",
        unique: true,
      },
      { key: { followingId: 1, createdAt: -1 }, name: "followers" },
      { key: { followerId: 1, createdAt: -1 }, name: "following" },
    ]),
    db.collection<BookmarkDoc>("bookmarks").createIndexes([
      {
        key: { userId: 1, targetType: 1, targetId: 1 },
        name: "bookmark_unique",
        unique: true,
      },
      { key: { targetType: 1, targetId: 1 }, name: "target_bookmarks" },
      { key: { userId: 1, createdAt: -1 }, name: "user_bookmarks" },
    ]),
    db.collection<NotificationDoc>("notifications").createIndexes([
      { key: { recipientId: 1, createdAt: -1 }, name: "recipient_feed" },
      { key: { recipientId: 1, readAt: 1 }, name: "recipient_unread" },
      {
        key: { recipientId: 1, type: 1, targetId: 1 },
        name: "dedupe_lookup",
      },
    ]),
    db.collection<ReportDoc>("reports").createIndexes([
      { key: { reporterId: 1, createdAt: -1 }, name: "reporter_reports" },
      { key: { status: 1, createdAt: -1 }, name: "report_queue" },
      { key: { targetType: 1, targetId: 1 }, name: "target_reports" },
      {
        key: { reporterId: 1, targetType: 1, targetId: 1, status: 1 },
        name: "open_report_unique",
        unique: true,
        partialFilterExpression: { status: "open" },
      },
    ]),
    db.collection<ModerationActionDoc>("moderation_actions").createIndexes([
      { key: { createdAt: -1 }, name: "audit_recent" },
      { key: { targetType: 1, targetId: 1 }, name: "audit_target" },
    ]),
    db.collection<TopicDoc>("topics").createIndexes([
      { key: { slug: 1 }, name: "topic_slug_unique", unique: true },
      { key: { order: 1 }, name: "topic_order" },
    ]),
  ]);
}

export async function collections() {
  const db = await getDb();
  return {
    db,
    users: db.collection<UserDoc>("users"),
    sessions: db.collection<SessionDoc>("sessions"),
    projects: db.collection<ProjectDoc>("projects"),
    versions: db.collection<ProjectVersionDoc>("project_versions"),
    assets: db.collection<ProjectAssetDoc>("project_assets"),
    votes: db.collection<VoteDoc>("votes"),
    comments: db.collection<CommentDoc>("comments"),
    follows: db.collection<FollowDoc>("follows"),
    bookmarks: db.collection<BookmarkDoc>("bookmarks"),
    notifications: db.collection<NotificationDoc>("notifications"),
    reports: db.collection<ReportDoc>("reports"),
    moderationActions:
      db.collection<ModerationActionDoc>("moderation_actions"),
    topics: db.collection<TopicDoc>("topics"),
  };
}

export type Collections = Awaited<ReturnType<typeof collections>>;

export async function closeDb(): Promise<void> {
  const state = globalForMongo.__hatchMongo;
  if (!state) return;
  if (state.clientPromise) {
    try {
      const client = await state.clientPromise;
      await client.close();
    } catch {
      // Connection may already be closed.
    }
  }
  state.clientPromise = undefined;
  state.indexesPromise = undefined;
  state.uri = undefined;
}

export async function resetIndexCache(): Promise<void> {
  const state = globalForMongo.__hatchMongo;
  if (state) state.indexesPromise = undefined;
}
