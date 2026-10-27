import { z } from "zod";
import {
  CATEGORY_VALUES,
  FEED_MODES,
  LIMITS,
  PREVIEW_TYPES,
  REPORT_REASON_VALUES,
  STAGE_VALUES,
  VISIBILITIES,
} from "./constants";

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const objectIdSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, "Invalid identifier.");

export const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "api",
  "about",
  "explore",
  "hatch",
  "help",
  "login",
  "logout",
  "moderator",
  "notifications",
  "project",
  "saved",
  "settings",
  "signup",
  "studio",
  "submit",
  "support",
  "system",
  "topics",
  "u",
]);

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Use at least 3 characters.")
  .max(30, "Use 30 characters or fewer.")
  .transform((value) => value.toLowerCase())
  .pipe(
    z
      .string()
      .regex(
        /^[a-z0-9_]+$/,
        "Use lowercase letters, numbers, and underscores only.",
      )
      .refine((value) => !RESERVED_USERNAMES.has(value), "That username is reserved."),
  );

export const emailSchema = z
  .string()
  .trim()
  .min(5, "Enter your email.")
  .max(254, "That email is too long.")
  .email("Enter a valid email address.")
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(200, "Use 200 characters or fewer.")
  .refine((value) => value.trim().length > 0, "Enter a password.");

export const signupSchema = z.object({
  username: usernameSchema,
  displayName: z.string().trim().min(2, "Enter your name.").max(60),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email or username.").max(254),
  password: z.string().min(1, "Enter your password.").max(200),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(200),
  newPassword: passwordSchema,
});

function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.username || url.password) return false;
    return true;
  } catch {
    return false;
  }
}

export const httpUrlSchema = z
  .string()
  .trim()
  .max(2048, "That URL is too long.")
  .refine(isSafeHttpUrl, "Use a valid http:// or https:// URL.");

export const optionalHttpUrlSchema = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed;
  },
  httpUrlSchema.optional(),
) as z.ZodType<string | undefined, z.ZodTypeDef, unknown>;

export const nullableHttpUrlSchema = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  },
  z.union([httpUrlSchema, z.null()]),
).optional() as z.ZodType<string | null | undefined, z.ZodTypeDef, unknown>;

export const tagSchema = z
  .string()
  .trim()
  .min(1, "Tags cannot be empty.")
  .max(30, "Keep tags under 30 characters.")
  .refine((value) => !/[<>\u0000-\u001f]/.test(value), "That tag is not valid.");

const tagsSchema = z
  .array(tagSchema)
  .max(10, "Use 10 technologies or fewer.")
  .transform((tags) => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const tag of tags) {
      const clean = tag.replace(/\s+/g, " ");
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(clean);
      }
    }
    return out;
  });

const assetIdsSchema = z
  .array(objectIdSchema)
  .max(LIMITS.screenshotsPerProject, "Too many images.")
  .transform((ids) => [...new Set(ids)]);

export const resourceSchema = z.object({
  label: z.string().trim().min(1, "Add a label.").max(60),
  url: httpUrlSchema,
});

const projectBase = {
  title: z
    .string()
    .trim()
    .min(3, "Give your project a name (3+ characters).")
    .max(LIMITS.title, `Keep the name under ${LIMITS.title} characters.`),
  tagline: z
    .string()
    .trim()
    .min(10, "Write a one-line tagline (10+ characters).")
    .max(LIMITS.tagline, `Keep the tagline under ${LIMITS.tagline} characters.`),
  description: z
    .string()
    .trim()
    .min(30, "Tell us a little more (30+ characters).")
    .max(LIMITS.description, "That description is too long."),
  category: z.enum(CATEGORY_VALUES),
  technologies: tagsSchema,
  stage: z.enum(STAGE_VALUES),
  coverAssetId: objectIdSchema.nullable().optional(),
  assetIds: assetIdsSchema.default([]),
  repositoryUrl: optionalHttpUrlSchema,
  demoUrl: optionalHttpUrlSchema,
  docsUrl: optionalHttpUrlSchema,
  resources: z.array(resourceSchema).max(5).default([]),
  previewType: z.enum(PREVIEW_TYPES.map((p) => p.value) as [string, ...string[]]),
  feedbackRequested: z.boolean().default(false),
  feedbackPrompt: z
    .string()
    .trim()
    .max(500, "Keep the feedback request under 500 characters.")
    .optional()
    .transform((value) => value || undefined),
  visibility: z.enum(VISIBILITIES).default("public"),
  status: z.enum(["draft", "published"]).default("published"),
  versionLabel: z
    .string()
    .trim()
    .max(20, "Keep version labels short.")
    .optional(),
  changeSummary: z.string().trim().max(1000).optional(),
};

export const projectCreateSchema = z.object(projectBase).superRefine((data, ctx) => {
  if (data.previewType === "runnable") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["previewType"],
      message:
        "Runnable code environments are not enabled on this deployment. Use a visual or hosted preview.",
    });
  }
  if (data.previewType === "hosted" && !data.demoUrl) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["demoUrl"],
      message: "Add the deployed demo URL for a hosted preview.",
    });
  }
  if (data.technologies.length < 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["technologies"],
      message: "Add at least one technology.",
    });
  }
  if (data.feedbackRequested && !data.feedbackPrompt) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["feedbackPrompt"],
      message: "Tell people what kind of feedback would be useful.",
    });
  }
});

export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;

export const projectUpdateSchema = z
  .object({
    title: projectBase.title.optional(),
    tagline: projectBase.tagline.optional(),
    description: projectBase.description.optional(),
    category: projectBase.category.optional(),
    technologies: tagsSchema.optional(),
    stage: projectBase.stage.optional(),
    coverAssetId: objectIdSchema.nullable().optional(),
    assetIds: assetIdsSchema.optional(),
    repositoryUrl: nullableHttpUrlSchema,
    demoUrl: nullableHttpUrlSchema,
    docsUrl: nullableHttpUrlSchema,
    resources: z.array(resourceSchema).max(5).optional(),
    previewType: projectBase.previewType.optional(),
    feedbackRequested: z.boolean().optional(),
    feedbackPrompt: z.string().trim().max(500).optional(),
    visibility: z.enum(VISIBILITIES).optional(),
    status: z.enum(["draft", "published", "archived"]).optional(),
    changeSummary: z.string().trim().max(1000).optional(),
  })
  .strict();

export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;

export const iterationSchema = z.object({
  versionLabel: z
    .string()
    .trim()
    .min(1, "Add a version label.")
    .max(20, "Keep the version label short.")
    .regex(/^[a-zA-Z0-9._-]+$/, "Use letters, numbers, dots, or dashes."),
  changeSummary: z
    .string()
    .trim()
    .min(10, "Explain what changed (10+ characters).")
    .max(1000, "Keep the summary under 1000 characters."),
  linkedFeedbackIds: z.array(objectIdSchema).max(20).default([]),
});

export const voteSchema = z.object({
  targetType: z.enum(["project", "comment"]),
  targetId: objectIdSchema,
  value: z.union([z.literal(1), z.literal(-1)]),
});

export const voteDeleteSchema = z.object({
  targetType: z.enum(["project", "comment"]),
  targetId: objectIdSchema,
});

export const commentCreateSchema = z.object({
  targetType: z.literal("project"),
  targetId: objectIdSchema,
  parentId: objectIdSchema.nullable().optional(),
  body: z
    .string()
    .trim()
    .min(1, "Write something first.")
    .max(LIMITS.comment, "Keep comments under 4,000 characters."),
});

export const commentUpdateSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Comments cannot be empty.")
    .max(LIMITS.comment, "Keep comments under 4,000 characters."),
});

export const bookmarkSchema = z.object({
  targetType: z.literal("project"),
  targetId: objectIdSchema,
});

export const followSchema = z.object({
  userId: objectIdSchema,
});

export const reportSchema = z.object({
  targetType: z.enum(["project", "comment", "user"]),
  targetId: objectIdSchema,
  reason: z.enum(REPORT_REASON_VALUES),
  details: z.string().trim().max(2000, "Keep details under 2,000 characters.").optional(),
});

export const settingsSchema = z.object({
  displayName: z.string().trim().min(2, "Enter your name.").max(60),
  bio: z.string().trim().max(LIMITS.bio, "Keep your bio under 600 characters."),
  website: optionalHttpUrlSchema,
  location: z.string().trim().max(80).optional(),
  skills: tagsSchema,
  interests: tagsSchema,
  profileVisibility: z.enum(["public", "private"]),
  avatarAssetId: objectIdSchema.nullable().optional(),
});

export const adminReportActionSchema = z.object({
  action: z.enum(["resolve", "dismiss", "hide_target", "suspend_author"]),
  note: z.string().trim().max(1000).optional(),
});

export const adminUserActionSchema = z.object({
  action: z.enum(["suspend", "restore", "make_admin", "make_user"]),
  note: z.string().trim().max(1000).optional(),
});

export const adminProjectActionSchema = z.object({
  action: z.enum(["hide", "restore", "archive"]),
  note: z.string().trim().max(1000).optional(),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
});

export const commentQuerySchema = z.object({
  targetType: z.literal("project").default("project"),
  targetId: objectIdSchema,
  sort: z.enum(["best", "newest", "oldest"]).default("best"),
  page: z.coerce.number().int().min(1).max(100).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const feedQuerySchema = z.object({
  mode: z
    .enum(FEED_MODES.map((mode) => mode.value) as [string, ...string[]])
    .default("for-you"),
  page: z.coerce.number().int().min(1).max(100).default(1),
  q: z.string().trim().max(100).optional(),
  category: z.enum(CATEGORY_VALUES).optional(),
  technology: z.string().trim().max(30).optional(),
  stage: z.enum(STAGE_VALUES).optional(),
  feedback: z.enum(["1"]).optional(),
  sort: z.enum(["relevance", "fresh", "trending", "updated", "top"]).optional(),
  topic: z.string().trim().max(80).optional(),
  username: z.string().trim().max(30).optional(),
  updatedWithinDays: z.coerce.number().int().min(1).max(3650).optional(),
  view: z.enum(["grid", "list"]).default("grid"),
});

export type FeedQueryInput = z.infer<typeof feedQuerySchema>;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

export const notificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  unread: z.enum(["1"]).optional(),
});

export const adminListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.string().trim().max(30).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
