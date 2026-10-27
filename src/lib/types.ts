import type { ObjectId } from "mongodb";
import type {
  Category,
  FeedMode,
  PreviewType,
  ProjectStatus,
  ReportReason,
  Stage,
  Visibility,
} from "./constants";

export type UserRole = "user" | "admin";
export type UserStatus = "active" | "suspended";
export type ProfileVisibility = "public" | "private";

export interface UserDoc {
  _id: ObjectId;
  username: string;
  usernameLower: string;
  displayName: string;
  email: string;
  passwordHash: string;
  avatarAssetId?: ObjectId | null;
  avatarUrl?: string | null;
  bio: string;
  website?: string;
  location?: string;
  skills: string[];
  interests: string[];
  role: UserRole;
  status: UserStatus;
  profileVisibility: ProfileVisibility;
  projectCount: number;
  followerCount: number;
  followingCount: number;
  helpfulReceivedCount: number;
  resolvedFeedbackCount: number;
  isSample: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SessionDoc {
  _id: ObjectId;
  userId: ObjectId;
  tokenHash: string;
  userAgent?: string;
  ipHash?: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface ProjectDoc {
  _id: ObjectId;
  slug: string;
  ownerId: ObjectId;
  collaboratorIds: ObjectId[];
  title: string;
  tagline: string;
  description: string;
  category: Category;
  technologies: string[];
  technologiesLower: string[];
  stage: Stage;
  coverAssetId?: ObjectId | null;
  assetIds: ObjectId[];
  repositoryUrl?: string;
  demoUrl?: string;
  docsUrl?: string;
  resources: { label: string; url: string }[];
  previewType: PreviewType;
  feedbackRequested: boolean;
  feedbackPrompt?: string;
  visibility: Visibility;
  status: ProjectStatus;
  currentVersionId?: ObjectId | null;
  versionNumber: number;
  voteScore: number;
  upvoteCount: number;
  downvoteCount: number;
  commentCount: number;
  bookmarkCount: number;
  helpfulCount: number;
  resolvedCount: number;
  viewCount: number;
  moderationStatus: "visible" | "hidden";
  isSample: boolean;
  publishedAt?: Date | null;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectVersionDoc {
  _id: ObjectId;
  projectId: ObjectId;
  versionLabel: string;
  changeSummary: string;
  titleSnapshot: string;
  taglineSnapshot: string;
  descriptionSnapshot: string;
  stageSnapshot: Stage;
  categorySnapshot: Category;
  technologiesSnapshot: string[];
  assetSnapshot: {
    id: ObjectId;
    url: string;
    mimeType: string;
    width?: number;
    height?: number;
    assetType: string;
    alt?: string;
  }[];
  coverSnapshot?: {
    id: ObjectId;
    url: string;
    mimeType: string;
    width?: number;
    height?: number;
    assetType: string;
    alt?: string;
  } | null;
  demoUrlSnapshot?: string;
  repositoryUrlSnapshot?: string;
  docsUrlSnapshot?: string;
  previewTypeSnapshot: PreviewType;
  authorId: ObjectId;
  linkedFeedbackIds: ObjectId[];
  isSample: boolean;
  createdAt: Date;
}

export interface ProjectAssetDoc {
  _id: ObjectId;
  ownerId: ObjectId;
  projectId?: ObjectId | null;
  storageKey?: string;
  storageDriver?: "local" | "s3";
  url?: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  assetType: "cover" | "screenshot" | "video" | "avatar";
  alt?: string;
  isSample: boolean;
  createdAt: Date;
}

export interface VoteDoc {
  _id: ObjectId;
  userId: ObjectId;
  targetType: "project" | "comment";
  targetId: ObjectId;
  value: 1 | -1;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommentDoc {
  _id: ObjectId;
  targetType: "project";
  targetId: ObjectId;
  authorId: ObjectId;
  parentId?: ObjectId | null;
  rootId?: ObjectId | null;
  depth: number;
  replyToUserId?: ObjectId | null;
  body: string;
  score: number;
  helpfulCount: number;
  helpfulBy: ObjectId[];
  resolved: boolean;
  resolvedAt?: Date | null;
  addressedInVersionId?: ObjectId | null;
  status: "active" | "deleted" | "hidden";
  editedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface FollowDoc {
  _id: ObjectId;
  followerId: ObjectId;
  followingId: ObjectId;
  createdAt: Date;
}

export interface BookmarkDoc {
  _id: ObjectId;
  userId: ObjectId;
  targetType: "project";
  targetId: ObjectId;
  createdAt: Date;
}

export type NotificationType =
  | "comment"
  | "reply"
  | "mention"
  | "follow"
  | "helpful"
  | "resolved"
  | "moderation"
  | "milestone"
  | "iteration";

export interface NotificationDoc {
  _id: ObjectId;
  recipientId: ObjectId;
  actorId?: ObjectId | null;
  type: NotificationType;
  targetType: "project" | "comment" | "user" | "version";
  targetId?: ObjectId | null;
  projectId?: ObjectId | null;
  href: string;
  message: string;
  readAt?: Date | null;
  createdAt: Date;
}

export interface ReportDoc {
  _id: ObjectId;
  reporterId: ObjectId;
  targetType: "project" | "comment" | "user";
  targetId: ObjectId;
  reason: ReportReason;
  details?: string;
  status: "open" | "resolved" | "dismissed";
  moderatorId?: ObjectId | null;
  moderatorNote?: string;
  resolvedAt?: Date | null;
  createdAt: Date;
}

export interface ModerationActionDoc {
  _id: ObjectId;
  moderatorId: ObjectId;
  action: string;
  targetType: "project" | "comment" | "user" | "report";
  targetId: ObjectId;
  note?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export interface TopicDoc {
  _id: ObjectId;
  slug: string;
  name: string;
  description: string;
  category?: Category;
  technologies: string[];
  order: number;
  createdAt: Date;
}

export interface SessionUser {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  role: UserRole;
  status: UserStatus;
}

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  website?: string;
  location?: string;
  skills: string[];
  interests: string[];
  profileVisibility: ProfileVisibility;
  projectCount: number;
  followerCount: number;
  followingCount: number;
  helpfulReceivedCount: number;
  resolvedFeedbackCount: number;
  isSample: boolean;
  createdAt: string;
}

export interface AssetView {
  id: string;
  url: string;
  mimeType: string;
  width?: number;
  height?: number;
  assetType: string;
  alt?: string;
}

export interface AuthorView {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio?: string;
  isSample?: boolean;
}

export interface ProjectCardView {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  category: Category;
  technologies: string[];
  stage: Stage;
  cover: AssetView | null;
  author: AuthorView;
  voteScore: number;
  commentCount: number;
  bookmarkCount: number;
  versionLabel: string | null;
  versionNumber: number;
  feedbackRequested: boolean;
  previewType: PreviewType;
  isSample: boolean;
  publishedAt: string | null;
  updatedAt: string;
  viewerVote?: 1 | -1 | 0;
  viewerBookmarked?: boolean;
}

export interface ProjectDetailView extends ProjectCardView {
  description: string;
  assets: AssetView[];
  demoUrl?: string;
  repositoryUrl?: string;
  docsUrl?: string;
  resources: { label: string; url: string }[];
  feedbackPrompt?: string;
  status: ProjectStatus;
  visibility: Visibility;
  moderationStatus: "visible" | "hidden";
  currentVersionId: string | null;
  viewerIsOwner: boolean;
  viewerIsFollowingAuthor: boolean;
  author: AuthorView & {
    followerCount?: number;
    projectCount?: number;
    createdAt?: string;
  };
}

export interface StudioProjectView extends ProjectCardView {
  status: ProjectStatus;
  visibility: Visibility;
  feedbackPrompt?: string;
  moderationStatus: "visible" | "hidden";
}

export interface ProjectEditView {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: Category;
  technologies: string[];
  stage: Stage;
  coverAssetId: string | null;
  assetIds: string[];
  assets: AssetView[];
  cover: AssetView | null;
  repositoryUrl: string;
  demoUrl: string;
  docsUrl: string;
  resources: { label: string; url: string }[];
  previewType: PreviewType;
  feedbackRequested: boolean;
  feedbackPrompt: string;
  visibility: Visibility;
  status: ProjectStatus;
  versionNumber: number;
  currentVersionLabel: string | null;
  moderationStatus: "visible" | "hidden";
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VersionView {
  id: string;
  versionLabel: string;
  changeSummary: string;
  title: string;
  tagline: string;
  description: string;
  stage: Stage;
  category: Category;
  technologies: string[];
  assets: AssetView[];
  cover: AssetView | null;
  demoUrl?: string;
  repositoryUrl?: string;
  docsUrl?: string;
  previewType: PreviewType;
  author: AuthorView;
  linkedFeedbackIds: string[];
  linkedFeedback?: {
    id: string;
    body: string;
    author: AuthorView;
  }[];
  createdAt: string;
}

export interface CommentView {
  id: string;
  targetId: string;
  author: AuthorView;
  parentId: string | null;
  depth: number;
  replyToUsername?: string;
  body: string;
  score: number;
  helpfulCount: number;
  resolved: boolean;
  status: "active" | "deleted" | "hidden";
  editedAt: string | null;
  createdAt: string;
  viewerVote: 1 | -1 | 0;
  viewerFoundHelpful: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canMarkHelpful: boolean;
  canResolve: boolean;
  replies?: CommentView[];
}

export interface CommentPage {
  comments: CommentView[];
  totalTopLevel: number;
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface NotificationView {
  id: string;
  type: NotificationType;
  message: string;
  href: string;
  readAt: string | null;
  createdAt: string;
  actor: AuthorView | null;
}

export interface FeedQuery {
  mode: FeedMode;
  page: number;
  q?: string;
  category?: Category;
  technology?: string;
  stage?: Stage;
  feedbackOnly?: boolean;
  updatedWithinDays?: number;
  sort?: "relevance" | "fresh" | "trending" | "updated" | "top";
  view?: "grid" | "list";
  topic?: string;
  username?: string;
}

export interface FeedResult {
  projects: ProjectCardView[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  mode: FeedMode;
}

export interface ProfileStats {
  projects: number;
  votesReceived: number;
  helpfulReviews: number;
  resolvedFeedback: number;
  comments: number;
  followers: number;
  following: number;
}

export interface ProfileView {
  user: PublicUser;
  stats: ProfileStats;
  projects: ProjectCardView[];
  helpfulComments: {
    id: string;
    body: string;
    score: number;
    createdAt: string;
    project: { slug: string; title: string };
  }[];
  activity: {
    id: string;
    body: string;
    createdAt: string;
    project: { slug: string; title: string };
  }[];
  viewerIsSelf: boolean;
  viewerIsFollowing: boolean;
  isPrivate: boolean;
  projectsTotal: number;
  badges: { label: string; description: string }[];
}

export interface TopicView {
  slug: string;
  name: string;
  description: string;
  category?: Category;
  technologies: string[];
  projectCount: number;
}
